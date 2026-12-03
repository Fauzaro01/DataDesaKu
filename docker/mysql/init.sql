-- DataDesaKu MySQL Init Script
-- Runs automatically on first container start

-- Set character set
ALTER DATABASE datadesaku CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Grant privileges
GRANT ALL PRIVILEGES ON datadesaku.* TO 'datadesaku'@'%';
FLUSH PRIVILEGES;
