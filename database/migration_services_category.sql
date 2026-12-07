-- Run this once only if the existing services table does not yet have a category column.
USE salon_management;
ALTER TABLE services ADD COLUMN category VARCHAR(80) NOT NULL DEFAULT 'General';
