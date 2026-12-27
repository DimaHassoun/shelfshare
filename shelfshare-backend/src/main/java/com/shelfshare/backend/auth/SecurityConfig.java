package com.shelfshare.backend.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.savedrequest.NullRequestCache;

import com.shelfshare.backend.user.UserService;

import jakarta.servlet.DispatcherType;

/*
 * Closed by default: every endpoint needs a session unless it is listed here on purpose.
 * Cookie session + CSRF cookie for the single-page app. CORS comes from CorsConfig (Spring MVC).
 * The request cache is disabled: an API has no "return to the page I wanted" feature, and the
 * default cache would create a session for every anonymous request to a protected URL.
 * ActiveAccountFilter checks the account status of the logged-in user on every request.
 */
@Configuration
public class SecurityConfig {

        /*
         * Creates a Spring bean that stores and retrieves the user's authentication
         * information through the HTTP session
         */
        @Bean
        SecurityContextRepository securityContextRepository() {
                return new HttpSessionSecurityContextRepository();
        }

        /*
         * Gets the AuthenticationManager configured by Spring Security and makes it
         * available to our services.
         */
        @Bean
        AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
                return configuration.getAuthenticationManager();
        }

        /*
         * Defines the security rules applied to incoming HTTP requests. Spring injects
         * HttpSecurity, our repository and the user service (for the status filter).
         */
        @Bean
        SecurityFilterChain securityFilterChain(HttpSecurity http, SecurityContextRepository contextRepository,
                        UserService userService) throws Exception {
                http
                                // communication between React and Spring Boot.
                                .cors(Customizer.withDefaults())
                                .authorizeHttpRequests(authorize -> authorize
                                                // Allows internal error dispatches without authentication.
                                                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                                                // Public auth endpoints. Must stay above the /api/** rule.
                                                .requestMatchers(HttpMethod.POST, "/api/auth/signup", "/api/auth/login",
                                                                "/api/auth/forgot-password", "/api/auth/reset-password",
                                                                "/api/demo/accounts")
                                                .permitAll()
                                                .requestMatchers(HttpMethod.GET, "/api/config").permitAll()
                                                // Every other API request requires an authenticated user.
                                                .requestMatchers("/api/**").authenticated()
                                                // Only the health check is public; all other actuator endpoints are
                                                // blocked.
                                                .requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()
                                                .requestMatchers("/actuator/**").denyAll()
                                                // SPA routes and static files.
                                                .requestMatchers(HttpMethod.GET, "/**").permitAll()
                                                .anyRequest().authenticated())
                                // Stores the CSRF token in a cookie that JavaScript can read
                                .csrf(csrf -> csrf
                                                .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                                                .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))
                                // helps ensure the CSRF cookie is generated and sent
                                .addFilterAfter(new CsrfCookieFilter(), BasicAuthenticationFilter.class)
                                // Rejects pending-deletion accounts (except the filter's allowlist) and ends
                                // sessions of purged accounts.
                                .addFilterAfter(new ActiveAccountFilter(userService), SecurityContextHolderFilter.class)
                                // Tells Spring Security to use our session-based repository to save and load
                                // authentication information.
                                .securityContext(context -> context.securityContextRepository(contextRepository))
                                // Disables saving previous requests. No required in shelfshare API.
                                .requestCache(cache -> cache.requestCache(new NullRequestCache()))
                                /*
                                 * Returns HTTP 401 when an unauthenticated user tries to access a protected
                                 * endpoint, instead of redirecting to a login page.
                                 */
                                .exceptionHandling(handling -> handling
                                                .authenticationEntryPoint(
                                                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                                                .accessDeniedHandler(new ApiAccessDeniedHandler()))

                                // Disables Spring's default HTML login form.
                                .formLogin(AbstractHttpConfigurer::disable)
                                // Disables HTTP Basic authentication.
                                .httpBasic(AbstractHttpConfigurer::disable)
                                // Disables Spring's default logout mechanism.
                                .logout(AbstractHttpConfigurer::disable);
                return http.build();
        }
}