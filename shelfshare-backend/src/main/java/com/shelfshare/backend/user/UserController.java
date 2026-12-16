package com.shelfshare.backend.user;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    /*
     * Literal "me" wins over {username} in Spring, so a user named "me" would be
     * unreachable.
     */
    @GetMapping("/me")
    public MyUserResponse me() {
        return userService.getMyProfile();
    }

    @PutMapping("/me/profile/firstlastname")
    public MyUserResponse updateMyProfileFirstnameLasname(@Valid @RequestBody ProfileFirstnameLastnameUpdateRequest request) {
        return userService.updateProfileFirstnmaeandlLastname(request);
    }

    @PutMapping("/me/privacy")
    public MyUserResponse updateMyPrivacy(@Valid @RequestBody PrivacyUpdateRequest request) {
        return userService.updatePrivacy(request);
    }

}