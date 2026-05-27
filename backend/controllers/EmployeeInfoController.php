<?php

class EmployeeInfoController extends BaseController
{
    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = getDbConnection();
    }

    // -------------------------------------------------------------------
    // GET /api/employee-info  — employee fetches their own record
    // -------------------------------------------------------------------
    public function show(): void
    {
        $user = requireAuth();
        $row  = $this->find((int) $user['id']);
        successResponse($row);
    }

    // -------------------------------------------------------------------
    // PUT /api/employee-info  — employee saves / updates their own record
    // -------------------------------------------------------------------
    public function save(): void
    {
        $user = requireAuth();
        $data = $this->parseInput();
        $this->upsert((int) $user['id'], $data);
        successResponse(null, 'Information saved successfully');
    }

    // -------------------------------------------------------------------
    // GET /api/employee-info/all  — HR / HR-Exec sees all employees
    // -------------------------------------------------------------------
    public function all(): void
    {
        $user = requireRole(['hr_admin', 'hr_executive', 'super_admin']);

        $stmt = $this->pdo->query(
            "SELECT eif.*,
                    CONCAT(u.first_name, ' ', u.last_name) AS user_name,
                    u.email AS user_email,
                    u.employee_id, u.role,
                    COALESCE(d.name, '') AS department
             FROM   employee_info_forms eif
             JOIN   users u ON u.id = eif.user_id
             LEFT JOIN departments d ON d.id = u.department_id
             ORDER  BY u.first_name ASC"
        );
        successResponse($stmt->fetchAll());
    }

    // -------------------------------------------------------------------
    // GET /api/employee-info/{id}  — HR / HR-Exec sees one employee
    // -------------------------------------------------------------------
    public function showById(int $id): void
    {
        $user = requireRole(['hr_admin', 'hr_executive', 'super_admin']);
        $row  = $this->find($id);
        if (!$row) {
            errorResponse('Record not found', 404);
        }

        // Attach basic user info
        $stmt = $this->pdo->prepare(
            "SELECT CONCAT(u.first_name, ' ', u.last_name) AS name,
                    u.email, u.employee_id, u.role,
                    COALESCE(d.name, '') AS department
             FROM users u
             LEFT JOIN departments d ON d.id = u.department_id
             WHERE u.id = ?"
        );
        $stmt->execute([$id]);
        $row['user'] = $stmt->fetch() ?: null;

        successResponse($row);
    }

    // -------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------
    private function find(int $userId): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM employee_info_forms WHERE user_id = ?');
        $stmt->execute([$userId]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    private function upsert(int $userId, array $d): void
    {
        $this->pdo->prepare("
            INSERT INTO employee_info_forms
                (user_id, full_name, blood_group, gender, marital_status, mother_tongue,
                 date_of_birth, personal_phone, personal_email, aadhaar_number, pan_number,
                 emergency_name, emergency_relation, emergency_phone,
                 current_address, permanent_address,
                 bank_name, branch_name, account_number, ifsc_code, uan_number)
            VALUES
                (:user_id, :full_name, :blood_group, :gender, :marital_status, :mother_tongue,
                 :date_of_birth, :personal_phone, :personal_email, :aadhaar_number, :pan_number,
                 :emergency_name, :emergency_relation, :emergency_phone,
                 :current_address, :permanent_address,
                 :bank_name, :branch_name, :account_number, :ifsc_code, :uan_number)
            ON DUPLICATE KEY UPDATE
                full_name          = VALUES(full_name),
                blood_group        = VALUES(blood_group),
                gender             = VALUES(gender),
                marital_status     = VALUES(marital_status),
                mother_tongue      = VALUES(mother_tongue),
                date_of_birth      = VALUES(date_of_birth),
                personal_phone     = VALUES(personal_phone),
                personal_email     = VALUES(personal_email),
                aadhaar_number     = VALUES(aadhaar_number),
                pan_number         = VALUES(pan_number),
                emergency_name     = VALUES(emergency_name),
                emergency_relation = VALUES(emergency_relation),
                emergency_phone    = VALUES(emergency_phone),
                current_address    = VALUES(current_address),
                permanent_address  = VALUES(permanent_address),
                bank_name          = VALUES(bank_name),
                branch_name        = VALUES(branch_name),
                account_number     = VALUES(account_number),
                ifsc_code          = VALUES(ifsc_code),
                uan_number         = VALUES(uan_number)
        ")->execute([
            ':user_id'             => $userId,
            ':full_name'           => $this->str($d, 'full_name', 150),
            ':blood_group'         => $this->enum($d, 'blood_group', ['A+','A-','B+','B-','AB+','AB-','O+','O-']),
            ':gender'              => $this->enum($d, 'gender', ['male','female','other']),
            ':marital_status'      => $this->enum($d, 'marital_status', ['single','married','divorced','widowed']),
            ':mother_tongue'       => $this->str($d, 'mother_tongue', 80),
            ':date_of_birth'       => $this->date($d, 'date_of_birth'),
            ':personal_phone'      => $this->str($d, 'personal_phone', 15),
            ':personal_email'      => $this->email($d, 'personal_email'),
            ':aadhaar_number'      => $this->digits($d, 'aadhaar_number', 12),
            ':pan_number'          => $this->pan($d, 'pan_number'),
            ':emergency_name'      => $this->str($d, 'emergency_name', 120),
            ':emergency_relation'  => $this->str($d, 'emergency_relation', 60),
            ':emergency_phone'     => $this->str($d, 'emergency_phone', 15),
            ':current_address'     => $this->str($d, 'current_address', 500),
            ':permanent_address'   => $this->str($d, 'permanent_address', 500),
            ':bank_name'           => $this->str($d, 'bank_name', 120),
            ':branch_name'         => $this->str($d, 'branch_name', 120),
            ':account_number'      => $this->str($d, 'account_number', 30),
            ':ifsc_code'           => $this->str($d, 'ifsc_code', 11),
            ':uan_number'          => $this->str($d, 'uan_number', 12),
        ]);
    }

    private function parseInput(): array
    {
        $raw = input();
        return is_array($raw) ? $raw : [];
    }

    private function str(array $d, string $k, int $max): ?string
    {
        $v = isset($d[$k]) ? trim((string) $d[$k]) : null;
        if ($v === '' || $v === null) return null;
        return mb_substr($v, 0, $max);
    }

    private function enum(array $d, string $k, array $allowed): ?string
    {
        $v = isset($d[$k]) ? trim((string) $d[$k]) : null;
        if (!$v) return null;
        // Case-insensitive match; return the canonical stored value
        foreach ($allowed as $a) {
            if (strcasecmp($v, $a) === 0) return $a;
        }
        return null;
    }

    private function date(array $d, string $k): ?string
    {
        $v = isset($d[$k]) ? trim((string) $d[$k]) : null;
        if (!$v) return null;
        $ts = strtotime($v);
        return ($ts !== false) ? date('Y-m-d', $ts) : null;
    }

    private function email(array $d, string $k): ?string
    {
        $v = isset($d[$k]) ? trim((string) $d[$k]) : null;
        if (!$v) return null;
        return filter_var($v, FILTER_VALIDATE_EMAIL) ? mb_substr($v, 0, 150) : null;
    }

    private function digits(array $d, string $k, int $len): ?string
    {
        $v = isset($d[$k]) ? preg_replace('/\D/', '', (string) $d[$k]) : null;
        if (!$v) return null;
        return (strlen($v) === $len) ? $v : null;
    }

    private function pan(array $d, string $k): ?string
    {
        $v = isset($d[$k]) ? strtoupper(trim((string) $d[$k])) : null;
        if (!$v) return null;
        // Store as-is (uppercase); accept valid format or partial input
        return mb_substr($v, 0, 10);
    }
}
