-- Markify Database Schema
-- Run this file once to create all required tables: mysql -u root -p < init.sql

CREATE DATABASE IF NOT EXISTS markify_db;
USE markify_db;

-- Users (teachers and students)
CREATE TABLE IF NOT EXISTS Users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  image_url TEXT,
  role ENUM('teacher', 'student') DEFAULT 'student',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Question Bank (teacher's reusable questions)
CREATE TABLE IF NOT EXISTS Questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  teacher_id INT NOT NULL,
  question_text TEXT NOT NULL,
  question_type ENUM('mcq', 'true_false', 'paragraph') NOT NULL,
  options JSON,
  correct_answer VARCHAR(500),
  marks INT DEFAULT 1,
  category VARCHAR(100) DEFAULT 'General',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Exams
CREATE TABLE IF NOT EXISTS Exams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exam_code VARCHAR(20) UNIQUE NOT NULL,
  teacher_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  passcode VARCHAR(100),
  duration INT NOT NULL DEFAULT 60,
  pass_mark INT DEFAULT 50,
  proctoring_policy ENUM('strict', 'moderate', 'lenient') DEFAULT 'moderate',
  allow_copy_paste BOOLEAN DEFAULT FALSE,
  randomize_questions BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  show_result_to_student BOOLEAN DEFAULT TRUE,
  show_correct_answers BOOLEAN DEFAULT TRUE,
  allowed_emails JSON NULL,
  allowed_ips JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES Users(id) ON DELETE CASCADE
);
-- For existing databases run:
--   ALTER TABLE Exams ADD COLUMN show_result_to_student BOOLEAN DEFAULT TRUE;
--   ALTER TABLE Exams ADD COLUMN show_correct_answers BOOLEAN DEFAULT TRUE;
--   ALTER TABLE Exams ADD COLUMN allowed_emails JSON NULL;
--   ALTER TABLE Exams ADD COLUMN allowed_ips JSON NULL;

-- Exam Questions (questions attached to a specific exam)
CREATE TABLE IF NOT EXISTS ExamQuestions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exam_id INT NOT NULL,
  question_id INT DEFAULT NULL,
  question_text TEXT NOT NULL,
  question_type ENUM('mcq', 'true_false', 'paragraph') NOT NULL,
  options JSON,
  correct_answer VARCHAR(500),
  marks INT DEFAULT 1,
  category VARCHAR(100) DEFAULT 'General',
  order_index INT DEFAULT 0,
  FOREIGN KEY (exam_id) REFERENCES Exams(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES Questions(id) ON DELETE SET NULL
);

-- Exam Submissions
CREATE TABLE IF NOT EXISTS Submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exam_id INT NOT NULL,
  student_id INT NOT NULL,
  student_roll VARCHAR(50),
  score DECIMAL(5,2) DEFAULT 0,
  total_marks INT DEFAULT 0,
  percentage DECIMAL(5,2) DEFAULT 0,
  passed BOOLEAN DEFAULT FALSE,
  violations_count INT DEFAULT 0,
  submission_type ENUM('manual', 'auto') DEFAULT 'manual',
  time_taken INT DEFAULT 0,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES Exams(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Student Answers per Submission
CREATE TABLE IF NOT EXISTS SubmissionAnswers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  exam_question_id INT NOT NULL,
  answer_text TEXT,
  is_correct BOOLEAN DEFAULT FALSE,
  marks_obtained DECIMAL(5,2) DEFAULT 0,
  needs_manual_grading BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (submission_id) REFERENCES Submissions(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_question_id) REFERENCES ExamQuestions(id) ON DELETE CASCADE
);

-- Security Violation Logs
CREATE TABLE IF NOT EXISTS ViolationLogs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  violation_type VARCHAR(100) NOT NULL,
  details TEXT,
  occurred_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES Submissions(id) ON DELETE CASCADE
);
