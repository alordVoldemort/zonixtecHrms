<?php

class RecruitmentService
{
    private RecruitmentRepository $repo;

    public function __construct()
    {
        $this->repo = new RecruitmentRepository();
    }

    public function list(int $page, int $limit, string $search, string $status, string $position): array
    {
        $where  = [];
        $params = [];

        if ($search !== '') {
            $where[]  = "(c.full_name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)";
            $s        = "%$search%";
            $params   = array_merge($params, [$s, $s, $s]);
        }
        if ($status !== '') {
            $where[]  = 'c.overall_status = ?';
            $params[] = $status;
        }
        if ($position !== '') {
            $where[]  = 'c.position LIKE ?';
            $params[] = "%$position%";
        }

        $offset = ($page - 1) * $limit;
        $total  = $this->repo->countCandidates($where, $params);
        $rows   = $this->repo->listCandidates($where, $params, $limit, $offset);

        return [
            'candidates' => $rows,
            'total'      => $total,
            'page'       => $page,
            'limit'      => $limit,
            'pages'      => (int) ceil($total / $limit),
        ];
    }

    public function get(int $id): array
    {
        $candidate = $this->repo->findCandidate($id);
        if (!$candidate) return ['error' => 'Candidate not found', 'status' => 404];

        $candidate['documents'] = $this->repo->getCandidateDocuments($id);
        return ['candidate' => $candidate];
    }

    public function create(array $data, int $userId): array
    {
        foreach (['full_name', 'email', 'phone', 'position'] as $f) {
            if (empty($data[$f])) return ['error' => "Field '$f' is required", 'status' => 400];
        }

        $existing = $this->repo->findDuplicate($data['email'], $data['phone']);
        if ($existing) {
            return ['error' => "Candidate already exists: {$existing['full_name']} (ID #{$existing['id']}). Duplicate email or phone number.", 'status' => 409];
        }

        $id = $this->repo->createCandidate($data, $userId);
        return ['id' => $id];
    }

    public function update(int $id, array $data): array
    {
        if (!$this->repo->updateCandidate($id, $data)) {
            return ['error' => 'No fields to update', 'status' => 400];
        }
        return ['updated' => true];
    }

    public function delete(int $id): void
    {
        $this->repo->deleteCandidate($id);
    }

    public function uploadDocument(int $candidateId, array $file, string $docType, string $docName, int $userId): array
    {
        $allowedMimes = [
            'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ];

        if (!in_array($file['type'], $allowedMimes)) {
            return ['error' => 'File type not allowed', 'status' => 400];
        }

        $uploadDir = __DIR__ . '/../../uploads/candidates/';
        if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);

        $ext      = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = 'cand_' . $candidateId . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        $dest     = $uploadDir . $filename;

        if (!move_uploaded_file($file['tmp_name'], $dest)) {
            return ['error' => 'File upload failed', 'status' => 500];
        }

        $relPath = 'uploads/candidates/' . $filename;
        $docId   = $this->repo->insertDocument($candidateId, $docType, $docName, $relPath, $userId);

        return ['id' => $docId, 'path' => $relPath];
    }

    public function deleteDocument(int $docId): array
    {
        $doc = $this->repo->findDocument($docId);
        if (!$doc) return ['error' => 'Document not found', 'status' => 404];

        $fullPath = __DIR__ . '/../../' . $doc['file_path'];
        if (file_exists($fullPath)) unlink($fullPath);

        $this->repo->deleteDocument($docId);
        return ['deleted' => true];
    }

    public function getStats(): array
    {
        $counts = $this->repo->getStatusCounts();

        $statusKeys = ['new', 'in_progress', 'selected', 'rejected', 'offer_sent', 'joined', 'withdrawn'];
        $stats      = ['total' => array_sum($counts)];
        foreach ($statusKeys as $k) $stats[$k] = $counts[$k] ?? 0;

        $stats['this_month']        = $this->repo->countThisMonth();
        $stats['upcoming_joinings'] = $this->repo->countUpcomingJoinings();
        $stats['recent']            = $this->repo->getRecentCandidates();

        return $stats;
    }

    public function getEmployees(string $search, string $deptId, string $status): array
    {
        $where  = [];
        $params = [];

        if ($status !== 'all') {
            $where[]  = 'u.status = ?';
            $params[] = $status;
        }
        if ($search !== '') {
            $where[]  = "(u.first_name LIKE ? OR u.last_name LIKE ? OR u.employee_id LIKE ? OR u.email LIKE ?)";
            $s        = "%$search%";
            $params   = array_merge($params, [$s, $s, $s, $s]);
        }
        if ($deptId !== '') {
            $where[]  = 'u.department_id = ?';
            $params[] = $deptId;
        }

        return $this->repo->getEmployees($where, $params);
    }

    public function getEmployeeDocuments(int $userId): array
    {
        return $this->repo->getEmployeeDocuments($userId);
    }
}
