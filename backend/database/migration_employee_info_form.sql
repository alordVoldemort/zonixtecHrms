-- Employee Information Form Table
CREATE TABLE IF NOT EXISTS employee_info_forms (
    id                      INT AUTO_INCREMENT PRIMARY KEY,
    user_id                 INT NOT NULL UNIQUE,

    -- Personal Information
    full_name               VARCHAR(150),
    blood_group             VARCHAR(5),
    gender                  ENUM('male','female','other'),
    marital_status          ENUM('single','married','divorced','widowed'),
    mother_tongue           VARCHAR(80),
    date_of_birth           DATE,
    personal_phone          VARCHAR(15),
    personal_email          VARCHAR(150),
    aadhaar_number          VARCHAR(12),
    pan_number              VARCHAR(10),

    -- Emergency Contact
    emergency_name          VARCHAR(120),
    emergency_relation      VARCHAR(60),
    emergency_phone         VARCHAR(15),

    -- Addresses
    current_address         TEXT,
    permanent_address       TEXT,

    -- Bank Details
    bank_name               VARCHAR(120),
    branch_name             VARCHAR(120),
    account_number          VARCHAR(30),
    ifsc_code               VARCHAR(11),
    uan_number              VARCHAR(12),

    -- Timestamps
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
