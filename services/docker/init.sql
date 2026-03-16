-- Create auth_user and auth database
CREATE USER auth_user WITH PASSWORD 'auth_pass';
CREATE DATABASE auth_db OWNER auth_user;
GRANT ALL PRIVILEGES ON DATABASE auth_db TO auth_user;

-- Create user_user and user database
CREATE USER user_user WITH PASSWORD 'user_pass';
CREATE DATABASE user_db OWNER user_user;
GRANT ALL PRIVILEGES ON DATABASE user_db TO user_user;

-- Connect to each database and grant schema privileges
\c auth_db
GRANT ALL ON SCHEMA public TO auth_user;
GRANT ALL ON ALL TABLES IN SCHEMA public TO auth_user;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO auth_user;

\c user_db
GRANT ALL ON SCHEMA public TO user_user;
GRANT ALL ON ALL TABLES IN SCHEMA public TO user_user;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO user_user;
