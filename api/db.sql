CREATE DATABASE IF NOT EXISTS edutrack_pro;
USE edutrack_pro;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('college', 'student', 'parent', 'mentor') NOT NULL,
    parent_student_id INT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS leaves (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    attachment LONGTEXT,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    content TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_read TINYINT DEFAULT 0,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mentors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT DEFAULT NULL,
    name VARCHAR(255) NOT NULL,
    department VARCHAR(255) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    roll_no VARCHAR(50) NOT NULL,
    department VARCHAR(100) NOT NULL,
    mentor_id INT DEFAULT NULL,
    address TEXT,
    dob DATE,
    gender VARCHAR(20),
    religion VARCHAR(50),
    mobile_no VARCHAR(20),
    father_name VARCHAR(255),
    father_occupation VARCHAR(255),
    father_income VARCHAR(50),
    father_mobile VARCHAR(20),
    father_email VARCHAR(255),
    mother_name VARCHAR(255),
    mother_occupation VARCHAR(255),
    mother_income VARCHAR(50),
    mother_mobile VARCHAR(20),
    mother_email VARCHAR(255),
    profile_image LONGTEXT,
    admission_year VARCHAR(10),
    batch VARCHAR(50),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (mentor_id) REFERENCES mentors(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS timetable (
    id INT AUTO_INCREMENT PRIMARY KEY,
    day VARCHAR(20) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    department VARCHAR(255) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    timetable_id INT NOT NULL,
    date DATE NOT NULL,
    status TINYINT NOT NULL COMMENT '1 for present, 0 for absent',
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (timetable_id) REFERENCES timetable(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    date DATE NOT NULL,
    type ENUM('academic', 'event', 'urgent') NOT NULL
);

CREATE TABLE IF NOT EXISTS marks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    subject VARCHAR(255) NOT NULL,
    marks_obtained INT NOT NULL,
    total_marks INT NOT NULL DEFAULT 100,
    exam_type VARCHAR(50) DEFAULT 'Regular',
    semester INT DEFAULT 1,
    date_recorded TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- Seed Data --
INSERT INTO mentors (name, department) VALUES 
('Dr. Sarah Smith', 'Computer Science'),
('Prof. Michael Ross', 'Electrical Engineering');

INSERT INTO announcements (title, content, date, type) VALUES 
('Mid-Term Exams Schedule', 'The mid-term exams will start from next Monday. Please check the portal for your specific slots.', CURDATE(), 'academic'),
('Annual Tech Fest 2024', 'Join us for the biggest tech event of the year! Registrations open now.', DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'event');

-- Helper to insert timetable for all days
INSERT INTO timetable (day, subject, department, start_time, end_time) VALUES 
('Monday', 'Artificial Intelligence (AI-101)', 'Computer Science', '09:00:00', '10:00:00'),
('Monday', 'Web Development (WD-201)', 'Computer Science', '10:00:00', '11:00:00'),
('Tuesday', 'Java Programming (JP-301)', 'Computer Science', '09:00:00', '11:00:00'),
('Wednesday', 'Cloud Computing (CC-401)', 'Computer Science', '11:00:00', '13:00:00'),
('Thursday', 'Mobile App Development (MAD-501)', 'Computer Science', '13:00:00', '15:00:00'),
('Friday', 'Python Programming (PY-101)', 'Computer Science', '09:00:00', '11:00:00');
