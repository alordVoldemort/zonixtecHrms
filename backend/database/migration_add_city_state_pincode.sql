-- Migration: Add city, state, and pincode columns to users table
ALTER TABLE users
ADD COLUMN city VARCHAR(100) DEFAULT NULL AFTER address,
ADD COLUMN state VARCHAR(100) DEFAULT NULL AFTER city,
ADD COLUMN pincode VARCHAR(20) DEFAULT NULL AFTER state;
