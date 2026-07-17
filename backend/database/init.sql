-- Create database
CREATE DATABASE IF NOT EXISTS crm_hcp_db;
USE crm_hcp_db;

-- Drop existing tables if they exist (for clean setup)
DROP TABLE IF EXISTS chat_sessions;
DROP TABLE IF EXISTS interactions;
DROP TABLE IF EXISTS hcps;

-- Create HCP table
CREATE TABLE hcps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    specialty VARCHAR(100),
    hospital VARCHAR(255),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create Interactions table with UPPERCASE enums
CREATE TABLE interactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    hcp_id INT NOT NULL,
    interaction_type ENUM('PHONE', 'EMAIL', 'MEETING', 'OTHER') NOT NULL,
    notes TEXT,
    sentiment_score FLOAT,
    key_topics JSON,
    action_items JSON,
    follow_up_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (hcp_id) REFERENCES hcps(id) ON DELETE CASCADE
);

-- Create Chat History table
CREATE TABLE chat_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    hcp_id INT,
    session_id VARCHAR(255) UNIQUE NOT NULL,
    messages JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (hcp_id) REFERENCES hcps(id) ON DELETE CASCADE
);

-- Insert sample HCPs
INSERT INTO hcps (first_name, last_name, email, phone, specialty, hospital, address) VALUES
('John', 'Smith', 'john.smith@hospital.com', '555-0101', 'Cardiology', 'General Hospital', '123 Main St, Boston, MA'),
('Sarah', 'Johnson', 'sarah.j@clinic.com', '555-0102', 'Pediatrics', 'Children\'s Hospital', '456 Oak Ave, New York, NY'),
('Michael', 'Chen', 'm.chen@medical.org', '555-0103', 'Neurology', 'University Medical Center', '789 Pine St, San Francisco, CA');