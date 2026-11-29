package com.shelfshare.backend.user;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.ResourceNotFoundException;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<User> findAll() {
        return userRepository.findAll();
    }

    @Transactional(readOnly = true)
    public User getById(String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public User getByIdForUpdate(String id) {
        return userRepository.findUserById_ForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void setFeaturedAddressId(String id, String addressId){
        User user=getById(id);
        user.setFeaturedAddressId(addressId);
    }

    @Transactional
    public User update(String id, UserRequest request) {
        User user = getByIdForUpdate(id);
        user.setUsername(request.username().trim());
        return user;
    }

    @Transactional
    public void delete(String id) {
        User user = getByIdForUpdate(id);
        userRepository.delete(user);
    }
}
