-- Run this as a PostgreSQL admin user, for example postgres.
-- It gives the application user enough permission to create tables, enums,
-- indexes, and constraints inside the existing digital_job_card_system database.

GRANT CONNECT ON DATABASE digital_job_card_system TO test_user;
GRANT USAGE, CREATE ON SCHEMA public TO test_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO test_user;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO test_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO test_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO test_user;