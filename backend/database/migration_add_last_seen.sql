
ALTER TABLE users 
  ADD COLUMN last_seen DATETIME NULL DEFAULT NULL AFTER is_online;

-- Seed last_seen from existing last_login_at values
UPDATE users SET last_seen = last_login_at WHERE last_login_at IS NOT NULL;
