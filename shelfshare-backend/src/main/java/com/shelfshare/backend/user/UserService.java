package com.shelfshare.backend.user;

import java.sql.SQLException;
import java.time.Instant;
import java.util.Optional;
import java.time.Clock;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.config.AppProperties;

@Service
public class UserService {
    static final String MSG_USER_NOT_FOUND = "User was not found";
    static final String MSG_USERNAME_TAKEN = "This username is already taken";
    static final String MSG_EMAIL_TAKEN = "An account with this email already exists. Log in or use Forgot Password.";
    static final String MSG_DELETION_DUE = "The grace period is over, this account can no longer be restored";

    private static final int MYSQL_DUPLICATE_ENTRY = 1062;
    /*
     * The server writes these endings from the violated key; the submitted value
     * sits before them.
     */
    private static final String USERNAME_KEY_SUFFIX = "for key 'users.username'";
    private static final String EMAIL_KEY_SUFFIX = "for key 'users.uk_users_email'";

    private final UserRepository userRepository;
    private final CurrentUser currentUser;
    private final ApplicationEventPublisher events;
    private final AppProperties props;
    private final Clock clock;

    public UserService(UserRepository userRepository, CurrentUser currentUser, ApplicationEventPublisher events,
            AppProperties props, Clock clock) {
        this.userRepository = userRepository;
        this.currentUser = currentUser;
        this.events = events;
        this.props = props;
        this.clock = clock;
    }

    /* Loads a user by id or rejects the request with a not-found response. */
    @Transactional(readOnly = true)
    public User getById(String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(MSG_USER_NOT_FOUND));
    }

    /* Resolves a username to the canonical, visible user or returns not found. */
    @Transactional(readOnly = true)
    public User getByUsername(String username) {
        return userRepository.findByUsername(username, Instant.now(clock))
                .orElseThrow(() -> new ResourceNotFoundException(MSG_USER_NOT_FOUND));
    }

    /*
     * Builds the signed-in user's private profile from the id in the security
     * context.
     */
    @Transactional(readOnly = true)
    public MyUserResponse getMyProfile() {
        return MyUserResponse.from(getById(currentUser.id()));
    }

    /*
     * Accounts without credentials, or expired, are not found: login gives the same
     * 401.
     */
    @Transactional(readOnly = true)
    public Optional<LoginAccount> findLoginAccountByEmail(String email) {
        Instant now = Instant.now(clock);
        return userRepository.findByEmail(email)
                .filter(user -> user.getPasswordHash() != null && !user.isExpired(now))
                .map(user -> new LoginAccount(user.getId(), user.getEmail(), user.getPasswordHash(),
                        user.getCredentialsVersion()));
    }

    /*
     * Same credential data by id, for a password confirmation of the signed-in
     * user.
     */
    @Transactional(readOnly = true)
    public Optional<LoginAccount> findLoginAccountById(String id) {
        return userRepository.findById(id)
                .filter(user -> user.getPasswordHash() != null)
                .map(user -> new LoginAccount(user.getId(), user.getEmail(), user.getPasswordHash(),
                        user.getCredentialsVersion()));
    }

    /*
     * Locks a user row by id. Only for flows where the identity was proven by
     * something other than
     * the session (a reset token); every session-based flow uses getByIdForUpdate()
     * without arguments.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public User getByIdForUpdate(String id) {
        return userRepository.findUserById_ForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException(MSG_USER_NOT_FOUND));
    }

    /*
     * The caller must hold the row lock. Bumps credentials_version, so every older
     * session ends.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void replacePasswordHash(User lockedUser, String newPasswordHash) {
        lockedUser.replacePasswordHash(newPasswordHash);
    }

    /*
     * Empty when the account no longer exists or has expired. Read on every
     * request.
     */
    @Transactional(readOnly = true)
    public Optional<AccountState> findAccountState(String userId) {
        return userRepository.findAccountStateById(userId, Instant.now(clock));
    }

    /*
     * Acquires the mandatory transaction and locks the current user's row for
     * mutation.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public User getByIdForUpdate() {
        return userRepository.findUserById_ForUpdate(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException(MSG_USER_NOT_FOUND));
    }

    @Transactional
    public MyUserResponse updateProfileFirstnmaeandlLastname(ProfileFirstnameLastnameUpdateRequest request) {
        User user = getByIdForUpdate();
        user.updateProfileFirstnmaeLastname(request.firstName(), request.lastName());
        return MyUserResponse.from(user);
    }

    /* Updates privacy and handoff preferences for the signed-in user. */
    @Transactional
    public MyUserResponse updatePrivacy(PrivacyUpdateRequest request) {
        User user = getByIdForUpdate();
        user.updatePrivacy(request.openLibrary(), request.preferredHandoff(), request.instagramHandle(),
                request.sharesInstagram());
        return MyUserResponse.from(user);
    }

    /*
     * Links or unlinks the current user's featured address after a guarded row
     * lookup.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void setFeaturedAddressId(String addressId) {
        User user = getByIdForUpdate();
        user.setFeaturedAddressId(addressId);
    }

    /*
     * Starts the grace period. The user row is locked first. A second request keeps
     * the
     * first timestamp, so repeating it can never extend the period.
     */
    @Transactional
    public MyUserResponse requestDeletion(Instant now) {
        User user = getByIdForUpdate();
        if (user.getAccountStatus() == AccountStatus.ACTIVE) {
            user.requestDeletion(now);
            events.publishEvent(new AccountDeletionRequested(
                    user.getId(), now.plus(props.deletion().gracePeriod())));
        }
        return MyUserResponse.from(user);
    }

    /* Email Notifications. */
    @Transactional(readOnly = true)
    public Optional<String> findEmailById(String id) {
        return userRepository.findById(id).map(User::getEmail);
    }

    /*
     * Cancels a deletion request. The user row is locked first, then the status is
     * checked.
     * After the grace period the purge may already have started deleting data, so a
     * cancel
     * would leave a half-deleted account: it is refused with 409.
     * Cancelling an ACTIVE account changes nothing.
     */
    @Transactional
    public MyUserResponse cancelDeletion(Instant dueCutoff) {
        User user = getByIdForUpdate();
        if (user.getAccountStatus() == AccountStatus.PENDING_DELETION) {
            if (user.isDeletionDue(dueCutoff)) {
                throw new ConflictException(MSG_DELETION_DUE, ErrorCodes.DELETION_ALREADY_DUE);
            }
            user.cancelDeletion();
        }
        return MyUserResponse.from(user);
    }

    /*
     * Friendly pre-check for signup (read-only, cheap, runs before the expensive
     * hash).
     * Callers pass normalized values. It is not a guarantee: the unique indexes
     * decide in a race.
     */
    @Transactional(readOnly = true)
    public void assertCredentialsAvailable(String username, String email) {
        if (userRepository.existsByUsername(username)) {
            throw usernameTaken();
        }
        if (userRepository.existsByEmail(email)) {
            throw emailTaken();
        }
    }

    /*
     * Creates a new account. The password arrives already hashed.
     * The library starts public (decision 11a): passed explicitly here, while the
     * entity
     * default stays closed so tests that use "new User(name)" keep their
     * closed-by-default behavior.
     * Flushing inside the method lets a duplicate fail here, where it can be
     * translated.
     */
    @Transactional
    public User createAccount(String username, String email, String passwordHash, String firstName,
            String lastName) {
        return saveNewAccount(username, email, passwordHash, firstName, lastName, true);
    }

    /* "Try the demo" accounts start closed, so no public read shows them. */
    @Transactional
    public User createDemoAccount(String username, String email, String passwordHash) {
        return saveNewAccount(username, email, passwordHash, "Demo", "Visitor", false);
    }

    @Transactional(readOnly = true)
    public long countLiveExpiringAccounts() {
        return userRepository.countByDemoExpiresAtAfter(Instant.now(clock));
    }

    private User saveNewAccount(String username, String email, String passwordHash, String firstName,
            String lastName, boolean openLibrary) {
        User user = new User(username);
        user.updateProfileFirstnmaeLastname(firstName, lastName);
        user.setBio(null);
        user.setCredentials(email, passwordHash);
        user.updatePrivacy(openLibrary, HandoffMethod.NO_PREFERENCE, null, false);
        user.setDemoExpiresAt(demoExpiryForNewAccount());
        try {
            return userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw translateDuplicate(e);
        }
    }

    /* The server decides the deadline, never the request. */
    private Instant demoExpiryForNewAccount() {
        return props.demo().enabled()
                ? Instant.now(clock).plus(props.demo().accountLifetime())
                : null;
    }

    private static ConflictException usernameTaken() {
        return new ConflictException(MSG_USERNAME_TAKEN, ErrorCodes.USERNAME_TAKEN);
    }

    private static ConflictException emailTaken() {
        return new ConflictException(MSG_EMAIL_TAKEN, ErrorCodes.EMAIL_TAKEN);
    }

    /*
     * The driver message contains the submitted value, so only its fixed ending is
     * compared.
     * Nothing from the message is returned or logged by us.
     */
    private static RuntimeException translateDuplicate(DataIntegrityViolationException e) {
        if (e.getMostSpecificCause() instanceof SQLException sql
                && sql.getErrorCode() == MYSQL_DUPLICATE_ENTRY
                && sql.getMessage() != null) {
            if (sql.getMessage().endsWith(USERNAME_KEY_SUFFIX)) {
                return usernameTaken();
            }
            if (sql.getMessage().endsWith(EMAIL_KEY_SUFFIX)) {
                return emailTaken();
            }
        }
        return e;
    }
}