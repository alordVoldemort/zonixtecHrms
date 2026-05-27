-- Call Logs Table
CREATE TABLE IF NOT EXISTS calls (
    id INT AUTO_INCREMENT PRIMARY KEY,
    caller_id INT NOT NULL,
    receiver_id INT NOT NULL,
    call_type ENUM('voice', 'video') DEFAULT 'voice',
    status ENUM('initiated', 'ringing', 'ongoing', 'ended', 'missed', 'rejected', 'busy') DEFAULT 'initiated',
    started_at TIMESTAMP NULL,
    ended_at TIMESTAMP NULL,
    duration INT DEFAULT 0 COMMENT 'Duration in seconds',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (caller_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_caller (caller_id),
    INDEX idx_receiver (receiver_id),
    INDEX idx_status (status),
    INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- Active Calls View (for checking if user is busy)
CREATE OR REPLACE VIEW active_calls AS
SELECT * FROM calls 
WHERE status IN ('initiated', 'ringing', 'ongoing')
AND created_at > DATE_SUB(NOW(), INTERVAL 5 MINUTE);
