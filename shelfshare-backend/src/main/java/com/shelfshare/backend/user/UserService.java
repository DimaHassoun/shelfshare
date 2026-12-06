package com.shelfshare.backend.user;

import java.sql.SQLException;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.common.ResourceNotFoundException;

@Service
public class UserService {
    static final String MSG_USER_NOT_FOUND = "User was not found";
    static final String MSG_USERNAME_TAKEN = "This username is already taken";
    static final String MSG_EMAIL_TAKEN = "An account with this email already exists. Log in or use Forgot Password.";

    private static final int MYSQL_DUPLICATE_ENTRY = 1062;
    /* The server writes these endings from the violated key; the submitted value sits before them. */
    private static final String USERNAME_KEY_SUFFIX = "for key 'users.username'";
    private static final String EMAIL_KEY_SUFFIX = "for key 'users.uk_users_email'";

    private final UserRepository userRepository;
    private final CurrentUser currentUser;

    public UserService(UserRepository userRepository, CurrentUser currentUser) {
        this.userRepository = userRepository;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<User> findAll() {
        return userRepository.findAll();
    }

    @Transactional(readOnly = true)
    public User getById(String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(MSG_USER_NOT_FOUND));
    }

    @Transactional(readOnly = true)
    public User getByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException(MSG_USER_NOT_FOUND));
    }

    @Transactional(readOnly = true)
    public MyUserResponse getMyProfile() {
        return MyUserResponse.from(getById(currentUser.id()));
    }

    @Transactional(readOnly = true)
    public PublicUserResponse getPublicProfile(String username) {
        return PublicUserResponse.from(getByUsername(username), null);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public User getByIdForUpdate() {
        return userRepository.findUserById_ForUpdate(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException(MSG_USER_NOT_FOUND));
    }

    @Transactional
    public MyUserResponse updateProfile(ProfileUpdateRequest request) {
        User user = getByIdForUpdate();
        user.updateProfile(request.firstName(), request.lastName(), request.bio());
        return MyUserResponse.from(user);
    }

    @Transactional
    public MyUserResponse updatePrivacy(PrivacyUpdateRequest request) {
        User user = getByIdForUpdate();
        user.updatePrivacy(request.openLibrary(), request.preferredHandoff(), request.instagramHandle(),
                request.sharesInstagram());
        return MyUserResponse.from(user);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void setFeaturedAddressId(String addressId) {
        User user = getByIdForUpdate();
        user.setFeaturedAddressId(addressId);
    }

    /*
     * Friendly pre-check for signup (read-only, cheap, runs before the expensive hash).
     * Callers pass normalized values. It is not a guarantee: the unique indexes decide in a race.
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
     * The library starts public (decision 11a): passed explicitly here, while the entity
     * default stays closed so tests that use "new User(name)" keep their closed-by-default behavior.
     * Flushing inside the method lets a duplicate fail here, where it can be translated.
     */
    @Transactional
    public User createAccount(String username, String email, String passwordHash, String firstName,
            String lastName) {
        User user = new User(username);
        user.updateProfile(firstName, lastName, null);
        user.setCredentials(email, passwordHash);
        user.updatePrivacy(true, HandoffMethod.NO_PREFERENCE, null, false);
        try {
            return userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw translateDuplicate(e);
        }
    }

    private static ConflictException usernameTaken() {
        return new ConflictException(MSG_USERNAME_TAKEN, ErrorCodes.USERNAME_TAKEN);
    }

    private static ConflictException emailTaken() {
        return new ConflictException(MSG_EMAIL_TAKEN, ErrorCodes.EMAIL_TAKEN);
    }

    /*
     * The driver message contains the submitted value, so only its fixed ending is compared.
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