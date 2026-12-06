package com.shelfshare.backend.migration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.SQLException;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessException;

import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class SchemaMigrationTest extends AbstractIntegrationTest {

    private static final String MYSQL_TAG = "8.0"; // keep equal to TestInfrastructure and production

    @Test
    void allMigrationsWereAppliedSuccessfully() {
        Integer total = jdbc.queryForObject(
                "SELECT COUNT(*) FROM flyway_schema_history", Integer.class);
        Integer failed = jdbc.queryForObject(
                "SELECT COUNT(*) FROM flyway_schema_history WHERE success = 0", Integer.class);

        assertThat(failed).isZero();
        assertThat(total).isGreaterThanOrEqualTo(10); // V1..V10; grows with new migrations
    }

    @Test
    void testsRunAgainstTheExpectedMysqlVersion() {
        String version = jdbc.queryForObject("SELECT @@version", String.class);

        assertThat(version).startsWith(MYSQL_TAG);
    }

    @Test
    void enumCheckIsCaseSensitive() {
        User owner = createUser("schema"); // own owner: no dependency on the V2 seed

        assertThatThrownBy(() -> jdbc.update(
                """
                INSERT INTO books
                    (id, owner_id, title, author, description, book_condition, status, price)
                VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
                """,
                newId(), owner.getId(), "Title", "Author", "Description", "Good", "DISPLAY"))
                .isInstanceOf(DataAccessException.class)
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(3819));
    }

        @Test
    void emailWithoutPasswordHashIsRejected() {
        User owner = createUser("cred");

        assertThatThrownBy(() -> jdbc.update(
                "UPDATE users SET email = ? WHERE id = ?", "only.email@example.com", owner.getId()))
                .isInstanceOf(DataAccessException.class)
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(3819));
    }
}