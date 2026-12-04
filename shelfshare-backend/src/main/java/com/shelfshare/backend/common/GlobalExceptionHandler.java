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

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());
        return createProblem(HttpStatus.NOT_FOUND, ex.getMessage(), "Resource not found");
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpected(Exception ex) {
        log.error("Unexpected error", ex);
        return createProblem(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong on the server",
                "Internal Server Error");
    }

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

    @ExceptionHandler(InvalidRequestException.class)
    public ProblemDetail handleInvalidRequest(InvalidRequestException ex) {
        log.warn("Invalid request: {}", ex.getMessage());
        return createProblem(HttpStatus.BAD_REQUEST, ex.getMessage(), "Bad Request");
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<ProblemDetail> handleLockFailure(PessimisticLockingFailureException ex) {
        log.warn("Locking failure ({}): {}", ex.getClass().getSimpleName(), ex.getMessage());
        ProblemDetail problem = createProblem(
                HttpStatus.SERVICE_UNAVAILABLE,
                "The server is busy. Please retry your request.",
                "Service Unavailable");
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .header(HttpHeaders.RETRY_AFTER, "1")
                .body(problem);
    }

    @Override
    protected ResponseEntity<Object> handleTypeMismatch(TypeMismatchException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {

        log.warn("Type conversion failed");
        ProblemDetail problem = createProblem(status, "Invalid parameter format", "Bad Request");
        return new ResponseEntity<>(problem, headers, status);
    }

    private ProblemDetail createProblem(HttpStatusCode status, String detail, String title) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setInstance(URI.create("about:blank"));
        return problem;
    }

}
