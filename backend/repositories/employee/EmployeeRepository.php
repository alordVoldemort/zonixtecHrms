<?php

/**
 * Employee Repository
 *
 * All SQL queries for the users table and related employee data.
 */
class EmployeeRepository extends BaseRepository
{

    // -------------------------------------------------------------------------
    // List / count
    // -------------------------------------------------------------------------

    public function countEmployees(array $conditions, array $params): int
    {
        $whereClause = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM users u $whereClause");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function listEmployees(array $conditions, array $params, int $page, int $perPage): array
    {
        $whereClause = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $offset = ($page - 1) * $perPage;
        $stmt = $this->pdo->prepare("
            SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.phone,
                u.designation, u.role, u.status, u.department_id, u.joining_date, u.profile_photo,
                d.name as department_name,
                m.first_name as manager_first_name, m.last_name as manager_last_name
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN users m ON u.reporting_to = m.id
            $whereClause
            ORDER BY u.first_name, u.last_name
            LIMIT $perPage OFFSET $offset
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Find
    // -------------------------------------------------------------------------

    /**
     * Fetch employee with department and manager joins.
     */
    public function findById(int $id): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT u.*,
                d.name as department_name,
                m.first_name as manager_first_name, m.last_name as manager_last_name, m.email as manager_email
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN users m ON u.reporting_to = m.id
            WHERE u.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    /**
     * Fetch raw user row (no joins, includes all columns).
     */
    public function findRaw(int $id): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM users WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Create / update / delete
    // -------------------------------------------------------------------------

    public function generateEmployeeId(string $role): string
    {
        $prefix = ($role === 'intern') ? 'INT' : 'EMP';
        $stmt = $this->pdo->prepare("SELECT employee_id FROM users WHERE employee_id LIKE ? ORDER BY id DESC LIMIT 1");
        $stmt->execute([$prefix . '%']);
        $lastId = $stmt->fetchColumn();

        $nextNum = 1;
        if ($lastId && preg_match('/(\d+)$/', $lastId, $m)) {
            $nextNum = (int)$m[1] + 1;
        }

        $candidate = $prefix . str_pad($nextNum, 3, '0', STR_PAD_LEFT);
        $check = $this->pdo->prepare("SELECT COUNT(*) FROM users WHERE employee_id = ?");
        while (true) {
            $check->execute([$candidate]);
            if ($check->fetchColumn() == 0) break;
            $nextNum++;
            $candidate = $prefix . str_pad($nextNum, 3, '0', STR_PAD_LEFT);
        }

        return $candidate;
    }

    public function createEmployee(array $data): int
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO users
            (employee_id, email, first_name, last_name, phone, password, role,
             department_id, designation, reporting_to, joining_date, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "active", NOW(), NOW())
        ');
        $stmt->execute([
            $data['employee_id'],
            $data['email'],
            $data['first_name'],
            $data['last_name'],
            $data['phone'],
            $data['password'],
            $data['role'],
            $data['department_id'],
            $data['designation'],
            $data['reporting_to'],
            $data['joining_date'],
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    public function createLeaveBalance(int $userId, int $year, int $casualTotal, int $sickTotal): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO leave_balance
            (user_id, year, casual_total, sick_total, casual_used, sick_used, unpaid_used)
            VALUES (?, ?, ?, ?, 0, 0, 0)
        ');
        $stmt->execute([$userId, $year, $casualTotal, $sickTotal]);
    }

    public function updateEmployee(int $id, array $data): void
    {
        $updates = [];
        $params  = [];
        foreach ($data as $field => $value) {
            $updates[] = "$field = ?";
            $params[]  = $value;
        }
        $updates[] = 'updated_at = NOW()';
        $params[]  = $id;

        $stmt = $this->pdo->prepare('UPDATE users SET ' . implode(', ', $updates) . ' WHERE id = ?');
        $stmt->execute($params);
    }

    public function softDelete(int $id): void
    {
        $stmt = $this->pdo->prepare('UPDATE users SET status = "inactive", updated_at = NOW() WHERE id = ?');
        $stmt->execute([$id]);
    }

    public function updateStatus(int $id, string $status): void
    {
        $stmt = $this->pdo->prepare('UPDATE users SET status = ?, updated_at = NOW() WHERE id = ?');
        $stmt->execute([$status, $id]);
    }

    public function updateRole(int $id, string $role): void
    {
        $stmt = $this->pdo->prepare('UPDATE users SET role = ?, updated_at = NOW() WHERE id = ?');
        $stmt->execute([$role, $id]);
    }

    // -------------------------------------------------------------------------
    // Team / hierarchy
    // -------------------------------------------------------------------------

    public function getTeamMembers(array $conditions, array $params): array
    {
        $whereClause = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt = $this->pdo->prepare("
            SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email,
                u.designation, u.role, u.status, u.profile_photo,
                (SELECT punch_in  FROM attendance WHERE user_id = u.id AND date = CURDATE()) as today_punch_in,
                (SELECT punch_out FROM attendance WHERE user_id = u.id AND date = CURDATE()) as today_punch_out
            FROM users u
            $whereClause
            ORDER BY u.first_name, u.last_name
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getAllActiveUsers(): array
    {
        $stmt = $this->pdo->query('
            SELECT u.id, u.first_name, u.last_name, u.designation, u.role, u.profile_photo,
                u.reporting_to, u.department_id, d.name as department_name
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.status = "active"
            ORDER BY u.role DESC, u.first_name
        ');
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Salary
    // -------------------------------------------------------------------------

    public function getSalaryHistory(int $userId): array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM user_salary WHERE user_id = ? ORDER BY effective_from DESC');
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    public function getLatestSalary(int $userId): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM user_salary WHERE user_id = ? ORDER BY effective_from DESC LIMIT 1');
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    public function createSalary(int $userId, array $data, int $createdBy): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO user_salary
            (user_id, basic_salary, hra, special_allowance, other_allowance, annual_ctc, effective_from, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $userId,
            $data['basic_salary'],
            $data['hra'],
            $data['special_allowance'],
            $data['other_allowance'],
            $data['annual_ctc'],
            $data['effective_from'],
            $createdBy,
        ]);
    }

    public function updateSalary(int $salaryId, array $data): void
    {
        $stmt = $this->pdo->prepare('
            UPDATE user_salary
            SET basic_salary = ?, hra = ?, special_allowance = ?, other_allowance = ?, annual_ctc = ?, effective_from = ?
            WHERE id = ?
        ');
        $stmt->execute([
            $data['basic_salary'],
            $data['hra'],
            $data['special_allowance'],
            $data['other_allowance'],
            $data['annual_ctc'],
            $data['effective_from'],
            $salaryId,
        ]);
    }

    // -------------------------------------------------------------------------
    // Stats
    // -------------------------------------------------------------------------

    public function getTaskStats(int $userId): array|false
    {
        $stmt = $this->pdo->prepare("
            SELECT
                COUNT(*) as total,
                SUM(status = 'completed')   as completed,
                SUM(status = 'in_progress') as in_progress,
                SUM(status = 'pending')     as pending,
                SUM(status = 'overdue')     as overdue
            FROM tasks
            WHERE assigned_to = ?
        ");
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    public function getAttendanceStats(int $userId): array|false
    {
        $stmt = $this->pdo->prepare("
            SELECT
                COUNT(*) as total_days,
                SUM(status = 'present')   as present_days,
                SUM(status = 'half_day')  as half_day_days,
                SUM(status = 'absent')    as absent_days,
                SUM(status = 'on_leave')  as leave_days,
                SUM(status = 'holiday')   as holiday_days
            FROM attendance
            WHERE user_id = ?
            AND MONTH(date) = MONTH(CURDATE())
            AND YEAR(date)  = YEAR(CURDATE())
        ");
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Audit
    // -------------------------------------------------------------------------

    public function logAudit(string $action, int $targetId, $oldData, $newData, int $performedBy): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO audit_logs
            (action, target_type, target_id, old_data, new_data, performed_by, created_at)
            VALUES (?, "user", ?, ?, ?, ?, NOW())
        ');
        $stmt->execute([
            $action,
            $targetId,
            $oldData ? json_encode($oldData) : null,
            $newData ? json_encode($newData) : null,
            $performedBy,
        ]);
    }
}
