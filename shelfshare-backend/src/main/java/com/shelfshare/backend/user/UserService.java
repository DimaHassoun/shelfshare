package com.shelfshare.backend.user;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ResourceNotFoundException;

@Service
public class UserService {
    static final String MSG_USER_NOT_FOUND = "User was not found";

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
        user.updatePrivacy(request.openLibrary(), request.preferredHandoff(), request.whatsAppNumber(),
                request.sharesWhatsApp());
        return MyUserResponse.from(user);
    }

    /*
     * @Transactional
     * public void delete(String id) {
     * User user = getByIdForUpdate();
     * userRepository.delete(user);
     * }
     */

    @Transactional(propagation = Propagation.MANDATORY)
    public void setFeaturedAddressId(String addressId) {
        User user = getByIdForUpdate();
        user.setFeaturedAddressId(addressId);
    }

}
