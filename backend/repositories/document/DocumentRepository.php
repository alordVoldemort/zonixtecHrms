<?php

class DocumentRepository extends BaseRepository
{

    // ─────────────────────────────────────────────────────────
    //  Listings
    // ─────────────────────────────────────────────────────────

    public function getUserDocuments(int $userId, ?string $type): array
    {
        $sql    = 'SELECT d.id,
                          d.user_id       AS employeeId,
                          d.document_type AS type,
                          d.name,
                          d.file_path     AS filePath,
                          d.file_size     AS fileSize,
                          d.mime_type     AS mimeType,
                          d.uploaded_by   AS uploadedBy,
                          d.created_at    AS uploadedAt,
                          CONCAT(u.first_name, " ", u.last_name) AS uploadedByName
                   FROM documents d
                   LEFT JOIN users u ON d.uploaded_by = u.id
                   WHERE d.user_id = ?';
        $params = [$userId];

        if ($type) {
            $sql    .= ' AND d.document_type = ?';
            $params[] = $type;
        }
        $sql .= ' ORDER BY d.created_at DESC';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getMyDocuments(int $userId, ?string $category): array
    {
        $sql    = 'SELECT d.id,
                          d.user_id       AS employeeId,
                          d.document_type AS type,
                          d.name,
                          d.file_path     AS filePath,
                          d.file_size     AS fileSize,
                          d.mime_type     AS mimeType,
                          d.uploaded_by   AS uploadedBy,
                          d.created_at    AS uploadedAt,
                          CONCAT(u.first_name, " ", u.last_name) AS uploadedByName
                   FROM documents d
                   LEFT JOIN users u ON d.uploaded_by = u.id
                   WHERE d.user_id = ? AND d.uploaded_by = ?';
        $params = [$userId, $userId];

        if ($category) {
            $sql    .= ' AND d.document_type = ?';
            $params[] = $category;
        }
        $sql .= ' ORDER BY d.created_at DESC';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getCompanyDocuments(): array
    {
        $stmt = $this->pdo->prepare('
            SELECT d.id,
                   d.user_id       AS employeeId,
                   d.document_type AS type,
                   d.name,
                   d.file_path     AS filePath,
                   d.file_size     AS fileSize,
                   d.mime_type     AS mimeType,
                   d.uploaded_by   AS uploadedBy,
                   d.created_at    AS uploadedAt,
                   CONCAT(u.first_name, " ", u.last_name) AS uploadedByName,
                   u.role AS uploadedByRole
            FROM documents d
            INNER JOIN users u ON d.uploaded_by = u.id
            WHERE d.user_id IS NULL
              AND d.is_policy = 0
              AND u.role IN ("hr_admin", "super_admin")
            ORDER BY d.created_at DESC
        ');
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function getPolicies(): array
    {
        $stmt = $this->pdo->prepare('
            SELECT d.id,
                   d.user_id       AS employeeId,
                   d.document_type AS type,
                   d.name,
                   d.file_path     AS filePath,
                   d.file_size     AS fileSize,
                   d.mime_type     AS mimeType,
                   d.uploaded_by   AS uploadedBy,
                   d.created_at    AS uploadedAt,
                   CONCAT(u.first_name, " ", u.last_name) AS uploadedByName,
                   u.role AS uploadedByRole
            FROM documents d
            INNER JOIN users u ON d.uploaded_by = u.id
            WHERE d.user_id IS NULL AND d.is_policy = 1
            ORDER BY d.created_at DESC
        ');
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function getDocumentsWithReadStatus(int $userId, ?string $category): array
    {
        $whereClauses = [];
        $params       = [$userId]; // first param for LEFT JOIN on dr.user_id

        if ($category === 'policy') {
            $whereClauses[] = 'd.user_id IS NULL AND d.is_policy = 1';
        } elseif ($category === 'company') {
            $whereClauses[] = '((d.user_id IS NULL AND d.is_policy = 0) OR (d.user_id = ? AND d.uploaded_by != ?))';
            $params[]        = $userId;
            $params[]        = $userId;
        } else {
            $whereClauses[] = 'd.user_id = ? AND d.uploaded_by = ?';
            $params[]        = $userId;
            $params[]        = $userId;
        }

        $where = implode(' AND ', $whereClauses);

        $stmt = $this->pdo->prepare("
            SELECT d.id,
                   d.user_id       AS employeeId,
                   d.document_type AS type,
                   d.name,
                   d.file_path     AS filePath,
                   d.file_size     AS fileSize,
                   d.mime_type     AS mimeType,
                   d.uploaded_by   AS uploadedBy,
                   d.is_policy     AS isPolicy,
                   d.created_at    AS uploadedAt,
                   CONCAT(u.first_name, ' ', u.last_name) AS uploadedByName,
                   u.role AS uploadedByRole,
                   CASE WHEN dr.id IS NOT NULL THEN 1 ELSE 0 END AS isRead,
                   dr.read_at AS readAt
            FROM documents d
            INNER JOIN users u ON d.uploaded_by = u.id
            LEFT JOIN document_reads dr ON dr.document_id = d.id AND dr.user_id = ?
            WHERE $where
            ORDER BY d.created_at DESC
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // ─────────────────────────────────────────────────────────
    //  Single
    // ─────────────────────────────────────────────────────────

    public function findById(int $id)
    {
        $stmt = $this->pdo->prepare('SELECT * FROM documents WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    // ─────────────────────────────────────────────────────────
    //  Write
    // ─────────────────────────────────────────────────────────

    public function create(array $data): int
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO documents
                (user_id, document_type, name, file_path, file_size, mime_type, uploaded_by, is_policy, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
        ');
        $stmt->execute([
            $data['user_id'],
            $data['document_type'],
            $data['name'],
            $data['file_path'],
            $data['file_size'],
            $data['mime_type'],
            $data['uploaded_by'],
            $data['is_policy'] ?? 0,
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    public function delete(int $id): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM documents WHERE id = ?');
        $stmt->execute([$id]);
    }

    // ─────────────────────────────────────────────────────────
    //  Read tracking
    // ─────────────────────────────────────────────────────────

    public function markAsRead(int $documentId, int $userId): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO document_reads (document_id, user_id, read_at)
            VALUES (?, ?, NOW())
            ON DUPLICATE KEY UPDATE read_at = NOW()
        ');
        $stmt->execute([$documentId, $userId]);
    }

    public function getReadStats(int $documentId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT u.id,
                   CONCAT(u.first_name, " ", u.last_name) AS name,
                   u.email,
                   u.role,
                   dr.read_at,
                   CASE WHEN dr.id IS NOT NULL THEN 1 ELSE 0 END AS has_read
            FROM users u
            LEFT JOIN document_reads dr ON dr.user_id = u.id AND dr.document_id = ?
            WHERE u.role NOT IN ("super_admin")
            ORDER BY dr.read_at DESC, u.first_name ASC
        ');
        $stmt->execute([$documentId]);
        return $stmt->fetchAll();
    }

    // ─────────────────────────────────────────────────────────
    //  HR overviews
    // ─────────────────────────────────────────────────────────

    public function employeeExists(int $userId): bool
    {
        $stmt = $this->pdo->prepare('SELECT id FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        return $stmt->fetch() !== false;
    }

    public function getEmployeesDocumentOverview(): array
    {
        $stmt = $this->pdo->prepare('
            SELECT u.id,
                   u.employee_id   AS employeeId,
                   u.first_name    AS firstName,
                   u.last_name     AS lastName,
                   u.email,
                   u.designation,
                   u.department_id AS departmentId,
                   u.role,
                   u.status,
                   u.profile_photo AS profilePhoto,
                   COUNT(d.id)     AS documentCount
            FROM users u
            LEFT JOIN documents d ON d.user_id = u.id AND d.uploaded_by != u.id
            WHERE u.role NOT IN ("super_admin")
            GROUP BY u.id, u.employee_id, u.first_name, u.last_name,
                     u.email, u.designation, u.department_id, u.role, u.status, u.profile_photo
            ORDER BY u.status ASC, u.first_name, u.last_name
        ');
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function getHRDocumentsForEmployee(int $employeeId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT d.id,
                   d.user_id       AS employeeId,
                   d.document_type AS type,
                   d.name,
                   d.file_path     AS filePath,
                   d.file_size     AS fileSize,
                   d.mime_type     AS mimeType,
                   d.uploaded_by   AS uploadedBy,
                   d.created_at    AS uploadedAt,
                   CONCAT(u.first_name, " ", u.last_name) AS uploadedByName
            FROM documents d
            LEFT JOIN users u ON d.uploaded_by = u.id
            WHERE d.user_id = ? AND d.uploaded_by != ?
            ORDER BY d.created_at DESC
        ');
        $stmt->execute([$employeeId, $employeeId]);
        return $stmt->fetchAll();
    }

    public function getEmployeesPersonalDocsOverview(): array
    {
        $stmt = $this->pdo->prepare('
            SELECT u.id,
                   u.employee_id   AS employeeId,
                   u.first_name    AS firstName,
                   u.last_name     AS lastName,
                   u.email,
                   u.designation,
                   u.department_id AS departmentId,
                   u.role,
                   u.status,
                   u.profile_photo AS profilePhoto,
                   COUNT(d.id)     AS documentCount
            FROM users u
            LEFT JOIN documents d ON d.user_id = u.id AND d.uploaded_by = u.id
            WHERE u.role NOT IN ("super_admin")
            GROUP BY u.id, u.employee_id, u.first_name, u.last_name,
                     u.email, u.designation, u.department_id, u.role, u.status, u.profile_photo
            ORDER BY u.status ASC, u.first_name, u.last_name
        ');
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function getPersonalDocsForEmployee(int $employeeId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT d.id,
                   d.user_id       AS employeeId,
                   d.document_type AS type,
                   d.name,
                   d.file_path     AS filePath,
                   d.file_size     AS fileSize,
                   d.mime_type     AS mimeType,
                   d.uploaded_by   AS uploadedBy,
                   d.created_at    AS uploadedAt,
                   CONCAT(u.first_name, " ", u.last_name) AS uploadedByName
            FROM documents d
            LEFT JOIN users u ON d.uploaded_by = u.id
            WHERE d.user_id = ? AND d.uploaded_by = ?
            ORDER BY d.created_at DESC
        ');
        $stmt->execute([$employeeId, $employeeId]);
        return $stmt->fetchAll();
    }

    // ─────────────────────────────────────────────────────────
    //  Notifications
    // ─────────────────────────────────────────────────────────

    /**
     * Return all active HR admin / super_admin users except one user (e.g. the reader).
     */
    public function getHrAdmins(int $excludeUserId): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id FROM users WHERE role IN ("hr_admin","super_admin") AND id != ? AND status = "active"'
        );
        $stmt->execute([$excludeUserId]);
        return $stmt->fetchAll();
    }

    /**
     * Insert a generic notification row.
     */
    public function insertNotification(int $userId, string $type, string $title, string $message): void
    {
        $this->pdo->prepare(
            'INSERT INTO notifications (user_id, type, title, message, created_at) VALUES (?, ?, ?, ?, NOW())'
        )->execute([$userId, $type, $title, $message]);
    }
}
