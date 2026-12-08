package com.shelfshare.backend.common;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import org.springframework.security.core.AuthenticationException;

/*
 * Converts application and framework exceptions into safe, consistent RFC 7807
 * responses. It avoids exposing passwords, account lookup details, SQL messages,
 * stack traces, and caller-specific rate-limit information.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    static final String MSG_BUSY = "The server is busy. Please retry your request.";
    static final String MSG_TOO_MANY_REQUESTS = "Too many requests. Please try again later.";
    static final String MSG_WRONG_PASSWORD = "The password is not correct";

    /*
     * Maps missing resources to 404 without changing or exposing the original
     * not-found detail.
     */
    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());
        return createProblem(HttpStatus.NOT_FOUND, ex.getMessage(), "Resource not found");
    }

    /*
     * Unknown email, wrong password, locked or disabled account: one identical
     * answer, no input echoed.
     */
    @ExceptionHandler(AuthenticationException.class)
    public ProblemDetail handleAuthenticationFailure(AuthenticationException ex) {
        log.warn("Authentication failed");
        ProblemDetail problem = createProblem(HttpStatus.UNAUTHORIZED, "Invalid email or password", "Unauthorized");
        problem.setProperty("code", ErrorCodes.INVALID_CREDENTIALS);
        return problem;
    }

    /*
     * Failed password confirmation of a logged-in user. 403, not 401: a 401 would
     * log the user out in the client.
     */
    @ExceptionHandler(WrongPasswordException.class)
    public ProblemDetail handleWrongPassword(WrongPasswordException ex) {
        log.warn("Password confirmation failed");
        ProblemDetail problem = createProblem(HttpStatus.FORBIDDEN, MSG_WRONG_PASSWORD, "Forbidden");
        problem.setProperty("code", ErrorCodes.WRONG_PASSWORD);
        return problem;
    }

    /*
     * Rate limit exceeded. Nothing about the caller (email, IP) is logged or
     * returned.
     */
    @ExceptionHandler(TooManyRequestsException.class)
    public ResponseEntity<ProblemDetail> handleTooManyRequests(TooManyRequestsException ex) {
        log.warn("Rate limit exceeded");
        ProblemDetail problem = createProblem(HttpStatus.TOO_MANY_REQUESTS, MSG_TOO_MANY_REQUESTS,
                "Too Many Requests");
        problem.setProperty("code", ErrorCodes.RATE_LIMITED);
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(ex.getRetryAfterSeconds()))
                .body(problem);
    }

    /* The hashing gate is full: same 503 answer as a database lock timeout. */
    @ExceptionHandler(ServerBusyException.class)
    public ResponseEntity<ProblemDetail> handleServerBusy(ServerBusyException ex) {
        log.warn("Server busy (hashing gate full)");
        return busyResponse();
    }

    /*
     * Hides unexpected server failures behind a generic 500 response and logs the
     * full exception.
     */
    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpected(Exception ex) {
        log.error("Unexpected error", ex);
        return createProblem(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong on the server",
                "Internal Server Error");
    }

    /*
     * Converts bean-validation field errors into one 400 Problem Detail with a
     * field-name to public-message map. Internal exception values are not returned.
     */
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {

        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(error -> errors.put(error.getField(), error.getDefaultMessage()));

        log.warn("Request validation failed: {}", errors);
        ProblemDetail problem = createProblem(status, "Validation failed", "Bad Request");
        problem.setProperty("errors", errors);
        return new ResponseEntity<>(problem, headers, status);
    }

    /*
     * Translates known MySQL integrity conflicts to 409 and keeps unexpected
     * database failures as generic 500 responses.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleDataIntegrityViolationConflict(DataIntegrityViolationException ex) {
        Throwable cause = ex.getMostSpecificCause();

        if (cause instanceof java.sql.SQLException sqlException) {
            int errorCode = sqlException.getErrorCode();

            if (errorCode == 1062 ||
                    errorCode == 1451) {
                log.warn("Database constraint conflict (MySQL error code: {})", errorCode);
                ProblemDetail problem = createProblem(
                        HttpStatus.CONFLICT,
                        "The request conflicts with existing data",
                        "Conflict");
                problem.setProperty("code", ErrorCodes.DATA_CONFLICT);
                return problem;
            }
            log.error("Unexpected database integrity violation (MySQL error code: {})",
                    errorCode);
        } else {
            log.error("Unexpected database integrity violation");
        }

        return createProblem(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong on the server",
                "Internal Server Error");
    }

    /*
     * Returns explicit business-rule conflicts with their stable application error
     * code.
     */
    @ExceptionHandler(ConflictException.class)
    public ProblemDetail handleConflict(ConflictException ex) {
        log.warn("Business rule conflict: {}", ex.getCode());

        ProblemDetail problem = createProblem(
                HttpStatus.CONFLICT,
                ex.getMessage(),
                "Conflict");
        problem.setProperty("code", ex.getCode());
        return problem;
    }

    /* Converts invalid application requests into a public 400 response. */
    @ExceptionHandler(InvalidRequestException.class)
    public ProblemDetail handleInvalidRequest(InvalidRequestException ex) {
        log.warn("Invalid request: {}", ex.getMessage());
        return createProblem(HttpStatus.BAD_REQUEST, ex.getMessage(), "Bad Request");
    }

    /*
     * Database lock failures use the same retryable 503 response as server
     * saturation.
     */
    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<ProblemDetail> handleLockFailure(PessimisticLockingFailureException ex) {
        log.warn("Locking failure ({}): {}", ex.getClass().getSimpleName(), ex.getMessage());
        return busyResponse();
    }

    /*
     * Reports malformed path, query, or request parameter types as a generic 400
     * response.
     */
    @Override
    protected ResponseEntity<Object> handleTypeMismatch(TypeMismatchException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {

        log.warn("Type conversion failed");
        ProblemDetail problem = createProblem(status, "Invalid parameter format", "Bad Request");
        return new ResponseEntity<>(problem, headers, status);
    }

    /*
     * One 503 answer for every "busy" cause: database lock timeout and full hashing
     * gate.
     */
    private ResponseEntity<ProblemDetail> busyResponse() {
        ProblemDetail problem = createProblem(
                HttpStatus.SERVICE_UNAVAILABLE,
                MSG_BUSY,
                "Service Unavailable");
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .header(HttpHeaders.RETRY_AFTER, "1")
                .body(problem);
    }

    /*
     * Builds an RFC 7807 Problem Detail with a title, status, public detail, and
     * neutral instance.
     */
    private ProblemDetail createProblem(HttpStatusCode status, String detail, String title) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setInstance(URI.create("about:blank"));
        return problem;
    }

}