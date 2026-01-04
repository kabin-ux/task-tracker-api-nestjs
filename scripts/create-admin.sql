-- Script to create an admin user or update existing user to admin
-- Usage: psql -U postgres -d task-tracker -f scripts/create-admin.sql

-- Option 1: Update existing user to ADMIN (replace 'user@example.com' with your email)
UPDATE users 
SET role = 'ADMIN' 
WHERE email = 'user@example.com';

-- Option 2: Create a new admin user directly (you'll need to hash the password first)
-- To hash password, use: node -e "const bcrypt=require('bcrypt');bcrypt.hash('yourpassword',10).then(h=>console.log(h))"
-- Then replace the hashed_password below
-- INSERT INTO users (id, email, password, name, role, "createdAt", "updatedAt")
-- VALUES (
--   gen_random_uuid(),
--   'admin@example.com',
--   '$2b$10$hashed_password_here',
--   'Admin User',
--   'ADMIN',
--   NOW(),
--   NOW()
-- );

