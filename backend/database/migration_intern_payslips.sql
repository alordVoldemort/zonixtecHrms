-- Migration: Create intern_payslips table
-- Interns receive a fixed monthly stipend (no PF, no PT, no allowance components)

CREATE TABLE IF NOT EXISTS intern_payslips (
    id              INT             AUTO_INCREMENT PRIMARY KEY,
    user_id         INT             NOT NULL,
    generated_by    INT             NOT NULL,
    month           TINYINT UNSIGNED NOT NULL,
    year            SMALLINT UNSIGNED NOT NULL,
    stipend_amount  DECIMAL(10,2)   NOT NULL DEFAULT 0,
    working_days    TINYINT UNSIGNED NOT NULL DEFAULT 26,
    present_days    TINYINT UNSIGNED NOT NULL DEFAULT 0,
    lop_days        TINYINT UNSIGNED NOT NULL DEFAULT 0,
    deductions      DECIMAL(10,2)   NOT NULL DEFAULT 0,
    net_stipend     DECIMAL(10,2)   NOT NULL DEFAULT 0,
    notes           TEXT            NULL,
    status          ENUM('generated','paid') NOT NULL DEFAULT 'generated',
    generated_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at         DATETIME        NULL,

    UNIQUE KEY uq_intern_payslip (user_id, month, year),
    KEY idx_month_year (month, year),
    KEY idx_status    (status),

    CONSTRAINT fk_intern_payslip_user      FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_intern_payslip_generated FOREIGN KEY (generated_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
