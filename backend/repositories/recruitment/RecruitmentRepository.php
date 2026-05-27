<?php

class RecruitmentRepository extends BaseRepository
{
    private const ALLOWED_UPDATE_FIELDS = [
        'full_name', 'email', 'phone', 'current_location', 'position',
        'department_id', 'years_of_experience', 'current_ctc', 'expected_ctc',
        'notice_period', 'source',
        'screening_status', 'screening_date', 'screening_by', 'screening_remarks', 'comments',
        'l1_status', 'l1_date', 'l1_interviewer', 'l1_remarks',
        'l2_status', 'l2_date', 'l2_interviewer', 'l2_remarks',
        'l3_status', 'l3_date', 'l3_interviewer', 'l3_remarks',
        'overall_status', 'offered_ctc', 'joining_date', 'joined',
    ];

    // -------------------------------------------------------------------------
    // Candidates
    // -------------------------------------------------------------------------

    public function countCandidates(array $where, array $params): int
    {
        $whereSQL = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM candidates c $whereSQL");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function listCandidates(array $where, array $params, int $limit, int $offset): array
    {
        $whereSQL = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $stmt = $this->pdo->prepare("
            SELECT c.*, d.name AS department_name, u.first_name AS added_by_first, u.last_name AS added_by_last
            FROM candidates c
            LEFT JOIN departments d ON d.id = c.department_id
            LEFT JOIN users u ON u.id = c.added_by
            $whereSQL ORDER BY c.created_at DESC LIMIT ? OFFSET ?
        ");
        $stmt->execute(array_merge($params, [$limit, $offset]));
        return $stmt->fetchAll();
    }

    public function findCandidate(int $id): array|false
    {
        $stmt = $this->pdo->prepare("
            SELECT c.*, d.name AS department_name FROM candidates c
            LEFT JOIN departments d ON d.id = c.department_id WHERE c.id = ?
        ");
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function getCandidateDocuments(int $candidateId): array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM candidate_documents WHERE candidate_id = ? ORDER BY created_at DESC');
        $stmt->execute([$candidateId]);
        return $stmt->fetchAll();
    }

    public function findDuplicate(string $email, string $phone): array|false
    {
        $stmt = $this->pdo->prepare('SELECT id, full_name FROM candidates WHERE email = ? OR phone = ? LIMIT 1');
        $stmt->execute([$email, $phone]);
        return $stmt->fetch();
    }

    public function createCandidate(array $data, int $addedBy): int
    {
        $this->pdo->prepare("
            INSERT INTO candidates
            (full_name, email, phone, current_location, position, department_id,
             years_of_experience, current_ctc, expected_ctc, notice_period, source,
             screening_status, screening_date, screening_by, screening_remarks, comments,
             l1_status, l2_status, l3_status, overall_status, joining_date, added_by)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ")->execute([
            $data['full_name'], $data['email'], $data['phone'],
            $data['current_location'] ?? null, $data['position'],
            $data['department_id'] ?? null, $data['years_of_experience'] ?? 0,
            $data['current_ctc'] ?? null, $data['expected_ctc'] ?? null,
            $data['notice_period'] ?? null, $data['source'] ?? null,
            $data['screening_status'] ?? 'pending', $data['screening_date'] ?? null,
            $data['screening_by'] ?? null, $data['screening_remarks'] ?? null,
            $data['comments'] ?? null, $data['l1_status'] ?? 'pending',
            $data['l2_status'] ?? 'pending', $data['l3_status'] ?? 'pending',
            $data['overall_status'] ?? 'new', $data['joining_date'] ?? null, $addedBy,
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    public function updateCandidate(int $id, array $data): bool
    {
        $sets   = [];
        $params = [];

        foreach (self::ALLOWED_UPDATE_FIELDS as $field) {
            if (array_key_exists($field, $data)) {
                $sets[]   = "$field = ?";
                $params[] = $data[$field];
            }
        }

        if (empty($sets)) return false;

        $params[] = $id;
        $this->pdo->prepare('UPDATE candidates SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($params);
        return true;
    }

    public function deleteCandidate(int $id): void
    {
        $this->pdo->prepare('DELETE FROM candidates WHERE id = ?')->execute([$id]);
    }

    // -------------------------------------------------------------------------
    // Candidate Documents
    // -------------------------------------------------------------------------

    public function findDocument(int $docId): array|false
    {
        $stmt = $this->pdo->prepare('SELECT file_path FROM candidate_documents WHERE id = ?');
        $stmt->execute([$docId]);
        return $stmt->fetch();
    }

    public function insertDocument(int $candidateId, string $docType, string $docName, string $relPath, int $userId): int
    {
        $this->pdo->prepare('INSERT INTO candidate_documents (candidate_id, doc_type, doc_name, file_path, uploaded_by) VALUES (?,?,?,?,?)')
                  ->execute([$candidateId, $docType, $docName, $relPath, $userId]);
        return (int) $this->pdo->lastInsertId();
    }

    public function deleteDocument(int $docId): void
    {
        $this->pdo->prepare('DELETE FROM candidate_documents WHERE id = ?')->execute([$docId]);
    }

    // -------------------------------------------------------------------------
    // Stats
    // -------------------------------------------------------------------------

    public function getStatusCounts(): array
    {
        $stmt = $this->pdo->query("
            SELECT overall_status, COUNT(*) AS cnt FROM candidates GROUP BY overall_status
        ");
        $rows = $stmt->fetchAll();
        $map  = [];
        foreach ($rows as $r) $map[$r['overall_status']] = (int) $r['cnt'];
        return $map;
    }

    public function countThisMonth(): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM candidates WHERE created_at >= ?');
        $stmt->execute([date('Y-m-01')]);
        return (int) $stmt->fetchColumn();
    }

    public function countUpcomingJoinings(): int
    {
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM candidates WHERE joining_date >= CURDATE() AND overall_status IN ('selected','offer_sent')");
        $stmt->execute();
        return (int) $stmt->fetchColumn();
    }

    public function getRecentCandidates(int $limit = 5): array
    {
        $stmt = $this->pdo->prepare('SELECT id, full_name, position, overall_status, created_at FROM candidates ORDER BY created_at DESC LIMIT ?');
        $stmt->execute([$limit]);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Employees / Documents
    // -------------------------------------------------------------------------

    public function getEmployees(array $where, array $params): array
    {
        $whereSQL = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $stmt = $this->pdo->prepare("
            SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.phone,
                   u.date_of_birth, u.gender, u.address, u.role, u.designation,
                   u.joining_date, u.status, u.profile_photo, u.blood_group,
                   u.emergency_contact, u.emergency_contact_name, d.name AS department_name
            FROM users u
            LEFT JOIN departments d ON d.id = u.department_id
            $whereSQL ORDER BY u.first_name ASC
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getEmployeeDocuments(int $userId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT d.*, u.first_name, u.last_name FROM documents d
            LEFT JOIN users u ON u.id = d.uploaded_by
            WHERE d.uploaded_by = ? OR d.id IN (SELECT document_id FROM document_reads WHERE user_id = ?)
            ORDER BY d.created_at DESC
        ');
        $stmt->execute([$userId, $userId]);
        return $stmt->fetchAll();
    }
}
