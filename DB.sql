
-- ==========================================
-- STUDENT MANAGEMENT SYSTEM
-- DATABASE TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS students (

    id VARCHAR(20) PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    age INTEGER NOT NULL CHECK (age > 0 AND age <= 100),

    course VARCHAR(100) NOT NULL,

    marks INTEGER NOT NULL CHECK (marks >= 0 AND marks <= 100),

    email VARCHAR(150) UNIQUE NOT NULL

);
