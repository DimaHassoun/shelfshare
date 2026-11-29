package com.shelfshare.backend.common;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.sql.SQLException;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ProblemDetail;

public class GlobalExceptionHandlerTest {
        private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

        @Test
        void handleConflictReturns409ForDuplicateEntry() {
                SQLException sqlException = new SQLException(
                                "Duplicate entry",
                                "23000",
                                1062);

                DataIntegrityViolationException exception = new DataIntegrityViolationException(
                                "Database integrity violation",
                                sqlException);

                ProblemDetail problem = handler.handleDataIntegrityViolationConflict(exception);

                assertEquals(409, problem.getStatus());
                assertEquals("Conflict", problem.getTitle());
        }

        @Test
        void handleConflictReturns500ForMissingForeignKey_1452() {
                SQLException sqlException = new SQLException(
                                "Cannot add or update a child row",
                                "23000",
                                1452);

                DataIntegrityViolationException exception = new DataIntegrityViolationException(
                                "Database integrity violation",
                                sqlException);

                ProblemDetail problem = handler.handleDataIntegrityViolationConflict(exception);

                assertEquals(500, problem.getStatus());
                assertEquals("Internal Server Error", problem.getTitle());
                assertEquals(
                                "Something went wrong on the server",
                                problem.getDetail());
        }

        @Test
        void handleConflictReturns409ForReferencedParent_1451() {
                SQLException sqlException = new SQLException(
                                "Cannot delete or update a parent row",
                                "23000",
                                1451);

                DataIntegrityViolationException exception = new DataIntegrityViolationException(
                                "Database integrity violation",
                                sqlException);

                ProblemDetail problem = handler.handleDataIntegrityViolationConflict(exception);

                assertEquals(409, problem.getStatus());
                assertEquals("Conflict", problem.getTitle());
                assertEquals(
                                "The request conflicts with existing data",
                                problem.getDetail());
        }

        @Test
        void handleConflictReturns500WhenNoSQLExceptionCause() {
                DataIntegrityViolationException exception = new DataIntegrityViolationException(
                                "Database integrity violation");

                ProblemDetail problem = handler.handleDataIntegrityViolationConflict(exception);

                assertEquals(500, problem.getStatus());
                assertEquals("Internal Server Error", problem.getTitle());
                assertEquals(
                                "Something went wrong on the server",
                                problem.getDetail());
        }
}
