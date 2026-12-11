CREATE TABLE IF NOT EXISTS Members (
    member_uuid VARCHAR(50) PRIMARY KEY,
    student_id VARCHAR(15) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    phone_number VARCHAR(12) NOT NULL,
    class_department VARCHAR(80) NOT NULL,
    target_division ENUM('TRUYEN_THONG', 'SU_KIEN', 'TAI_CHINH', 'NHAN_SU') NOT NULL,
    bio_note TEXT,
    role ENUM('ADMIN', 'HEAD', 'MEMBER') DEFAULT 'MEMBER',
    membership_status ENUM('PENDING', 'ACTIVE', 'INACTIVE') DEFAULT 'PENDING',
    activity_points INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Events (
    event_id VARCHAR(30) PRIMARY KEY,
    event_title VARCHAR(200) NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    location VARCHAR(150) NOT NULL,
    max_participants INT NOT NULL,
    estimated_budget DECIMAL(12,2) NOT NULL,
    qr_secret_token VARCHAR(100) NOT NULL,
    status ENUM('OPEN', 'CLOSED') DEFAULT 'OPEN'
);

CREATE TABLE IF NOT EXISTS Attendance (
    attendance_id VARCHAR(30) PRIMARY KEY,
    event_id VARCHAR(30) NOT NULL,
    student_id VARCHAR(15) NOT NULL,
    qr_signature VARCHAR(150) NOT NULL,
    scanned_by VARCHAR(15),
    checkin_status VARCHAR(20) DEFAULT 'ATTENDED',
    checkin_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_attendance (event_id, student_id),
    FOREIGN KEY (event_id) REFERENCES Events(event_id),
    FOREIGN KEY (student_id) REFERENCES Members(student_id)
);

CREATE TABLE IF NOT EXISTS Finance_Transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_type ENUM('INCOME', 'EXPENSE') NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    event_id VARCHAR(30) NULL,
    description TEXT NOT NULL,
    receipt_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_email VARCHAR(120) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
