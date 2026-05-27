<?php

class DocumentService
{
    private DocumentRepository       $repo;
    private DocumentUploadService    $uploadService;
    private DocumentAccessService    $accessService;

    public function __construct()
    {
        $this->repo          = new DocumentRepository();
        $this->uploadService = new DocumentUploadService();
        $this->accessService = new DocumentAccessService();
    }

    // ─────────────────────────────────────────────────────────
    //  Listing
    // ─────────────────────────────────────────────────────────

    public function getUserDocuments(array $user, ?string $type): array
    {
        return $this->repo->getUserDocuments($user['id'], $type);
    }

    public function getMyDocuments(array $user, ?string $category): array
    {
        return $this->repo->getMyDocuments($user['id'], $category);
    }

    public function getCompanyDocuments(): array
    {
        return $this->repo->getCompanyDocuments();
    }

    public function getPolicies(): array
    {
        return $this->repo->getPolicies();
    }

    public function getDocumentsWithReadStatus(array $user, ?string $category): array
    {
        return $this->repo->getDocumentsWithReadStatus($user['id'], $category);
    }

    // ─────────────────────────────────────────────────────────
    //  Single document
    // ─────────────────────────────────────────────────────────

    public function getDocument(int $id, array $user): array
    {
        $document = $this->repo->findById($id);
        if (!$document) {
            throw new Exception('Document not found', 404);
        }
        if (!$this->accessService->canAccess($document, $user)) {
            throw new Exception('Access denied', 403);
        }
        return $document;
    }

    public function downloadDocument(int $id, array $user): void
    {
        $document = $this->repo->findById($id);
        if (!$document) {
            throw new Exception('Document not found', 404);
        }
        if (!$this->accessService->canAccess($document, $user)) {
            throw new Exception('Access denied', 403);
        }

        $filePath = $this->resolveFilePath($document);
        if (!$filePath) {
            throw new Exception('File not found on disk', 404);
        }

        if (ob_get_level()) ob_end_clean();
        header('Content-Type: ' . ($document['mime_type'] ?: 'application/octet-stream'));
        header('Content-Disposition: attachment; filename="' . basename($document['name']) . '"');
        header('Content-Length: ' . filesize($filePath));
        readfile($filePath);
        exit();
    }

    public function viewDocument(int $id, array $user): void
    {
        $document = $this->repo->findById($id);
        if (!$document) {
            throw new Exception('Document not found', 404);
        }
        if (!$this->accessService->canAccess($document, $user)) {
            throw new Exception('Access denied', 403);
        }

        $filePath = $this->resolveFilePath($document);
        if (!$filePath) {
            throw new Exception('File not found on disk', 404);
        }

        if (ob_get_level()) ob_end_clean();
        $mimeType = $document['mime_type'] ?: mime_content_type($filePath) ?: 'application/octet-stream';
        header('Content-Type: ' . $mimeType);
        header('Content-Disposition: inline; filename="' . basename($document['name']) . '"');
        header('Content-Length: ' . filesize($filePath));
        header('Cache-Control: no-cache, no-store, must-revalidate');
        header('Pragma: no-cache');
        readfile($filePath);
        exit();
    }

    public function deleteDocument(int $id, array $user): void
    {
        $document = $this->repo->findById($id);
        if (!$document) {
            throw new Exception('Document not found', 404);
        }
        if (!$this->accessService->canDelete($document, $user)) {
            throw new Exception('Access denied', 403);
        }

        $filePath = $this->resolveFilePath($document);
        if ($filePath && file_exists($filePath)) {
            unlink($filePath);
        }
        $this->repo->delete($id);
    }

    // ─────────────────────────────────────────────────────────
    //  Uploads
    // ─────────────────────────────────────────────────────────

    public function uploadDocument(array $user, array $data, array $file): array
    {
        $context = $this->resolveUploadContext($user, $data);
        $fileData = $this->uploadService->upload($file, $context['user_id'], $context['is_policy'], $data['category']);

        $id = $this->repo->create([
            'user_id'       => $context['user_id'],
            'document_type' => $data['category'],
            'name'          => $data['name'],
            'file_path'     => $fileData['filename'],
            'file_size'     => $fileData['size'],
            'mime_type'     => $fileData['mime'],
            'uploaded_by'   => $user['id'],
            'is_policy'     => $context['is_policy'],
        ]);

        return $this->repo->findById($id);
    }

    public function uploadEmployeeDocument(array $data, array $file, array $uploader): array
    {
        if (!$this->repo->employeeExists($data['employee_id'])) {
            throw new Exception('Employee not found', 404);
        }

        $fileData = $this->uploadService->upload($file, $data['employee_id'], 0, $data['category']);

        $id = $this->repo->create([
            'user_id'       => $data['employee_id'],
            'document_type' => $data['category'],
            'name'          => $data['name'],
            'file_path'     => $fileData['filename'],
            'file_size'     => $fileData['size'],
            'mime_type'     => $fileData['mime'],
            'uploaded_by'   => $uploader['id'],
            'is_policy'     => 0,
        ]);

        return $this->repo->findById($id);
    }

    public function uploadPolicy(array $data, array $file, array $uploader): array
    {
        $fileData = $this->uploadService->upload($file, null, 1, $data['category']);

        $id = $this->repo->create([
            'user_id'       => null,
            'document_type' => $data['category'],
            'name'          => $data['name'],
            'file_path'     => $fileData['filename'],
            'file_size'     => $fileData['size'],
            'mime_type'     => $fileData['mime'],
            'uploaded_by'   => $uploader['id'],
            'is_policy'     => 1,
        ]);

        return $this->repo->findById($id);
    }

    // ─────────────────────────────────────────────────────────
    //  Read tracking
    // ─────────────────────────────────────────────────────────

    public function markDocumentAsRead(int $id, array $user): void
    {
        $document = $this->repo->findById($id);
        if (!$document) {
            throw new Exception('Document not found', 404);
        }
        if (!$this->accessService->canAccess($document, $user)) {
            throw new Exception('Access denied', 403);
        }

        $this->repo->markAsRead($id, $user['id']);

        if ($document['is_policy'] == 1 && $document['user_id'] === null) {
            $this->notifyHROfRead($document, $user);
        }
    }

    public function getDocumentReadStats(int $id): array
    {
        $document = $this->repo->findById($id);
        if (!$document) {
            throw new Exception('Document not found', 404);
        }

        $reads      = $this->repo->getReadStats($id);
        $total      = count($reads);
        $readCount  = count(array_filter($reads, fn($r) => $r['has_read']));
        $unread     = $total - $readCount;
        $percentage = $total > 0 ? round(($readCount / $total) * 100, 1) : 0;

        return [
            'document' => [
                'id'        => $document['id'],
                'name'      => $document['name'],
                'type'      => $document['document_type'],
                'is_policy' => $document['is_policy'],
            ],
            'stats' => [
                'total_users'     => $total,
                'read_count'      => $readCount,
                'unread_count'    => $unread,
                'read_percentage' => $percentage,
            ],
            'reads' => $reads,
        ];
    }

    // ─────────────────────────────────────────────────────────
    //  HR overviews
    // ─────────────────────────────────────────────────────────

    public function getEmployeeDocuments(int $employeeId, ?string $type): array
    {
        return $this->repo->getUserDocuments($employeeId, $type);
    }

    public function getEmployeesDocumentOverview(): array
    {
        return $this->repo->getEmployeesDocumentOverview();
    }

    public function getHRDocumentsForEmployee(int $employeeId): array
    {
        return $this->repo->getHRDocumentsForEmployee($employeeId);
    }

    public function getEmployeesPersonalDocsOverview(): array
    {
        return $this->repo->getEmployeesPersonalDocsOverview();
    }

    public function getPersonalDocsForEmployee(int $employeeId): array
    {
        return $this->repo->getPersonalDocsForEmployee($employeeId);
    }

    // ─────────────────────────────────────────────────────────
    //  Private helpers
    // ─────────────────────────────────────────────────────────

    private function resolveUploadContext(array $user, array $data): array
    {
        $isPolicy = ($data['is_policy'] ?? null) === 'true' || ($data['is_policy'] ?? null) === true;

        if (hasMinimumRole($user, 'hr_admin') && $isPolicy) {
            return ['user_id' => null, 'is_policy' => 1];
        }

        if (hasMinimumRole($user, 'hr_admin') && ($data['type'] ?? null) === 'company') {
            return ['user_id' => null, 'is_policy' => 0];
        }

        return ['user_id' => $user['id'], 'is_policy' => 0];
    }

    private function resolveFilePath(array $document): ?string
    {
        $filename = $document['file_path'];

        if ($document['user_id'] !== null) {
            $path = DOCUMENT_UPLOAD_PATH . $document['user_id'] . '/' . $filename;
            return file_exists($path) ? $path : null;
        }

        if (array_key_exists('is_policy', $document)) {
            $folder = ($document['is_policy'] == 1) ? 'policies' : 'company';
            $path   = DOCUMENT_UPLOAD_PATH . $folder . '/' . $filename;
            if (file_exists($path)) return $path;
        }

        foreach (['policies', 'company'] as $folder) {
            $path = DOCUMENT_UPLOAD_PATH . $folder . '/' . $filename;
            if (file_exists($path)) return $path;
        }

        return null;
    }

    private function notifyHROfRead(array $document, array $user): void
    {
        try {
            $hrUsers = $this->repo->getHrAdmins($user['id']);
            $message = $user['first_name'] . ' ' . $user['last_name'] . ' has read the policy: ' . $document['name'];
            foreach ($hrUsers as $hr) {
                $this->repo->insertNotification($hr['id'], 'document_read', 'Policy Read', $message);
            }
        } catch (Exception $e) {
            error_log('Notification failed: ' . $e->getMessage());
        }
    }
}
