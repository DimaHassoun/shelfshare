-- Test-only reference cities. Never loaded outside tests.
-- INSERT IGNORE keeps it idempotent: a callback runs after every migrate.
INSERT IGNORE INTO cities (code, name_en, name_he) VALUES
    (3000, 'Jerusalem', 'ירושלים'),
    (4000, 'Haifa', 'חיפה'),
    (5000, 'Tel Aviv - Yafo', 'תל אביב - יפו'),
    (44, 'Zohar', 'זוהר'),
    (1136, 'Zohar', 'צוחר');
