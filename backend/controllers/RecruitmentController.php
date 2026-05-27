<?php

class RecruitmentController extends BaseController{
    private RecruitmentService $service;

    public function __construct()
    {
        $this->service = new RecruitmentService();
    }

    private const HR_ROLES = [ROLE_HR_ADMIN, 'hr_executive', ROLE_SUPER_ADMIN];

    public function list(): void
    {
        requireAuth();
        requireRole(self::HR_ROLES);

        $page     = max(1, (int) input('page', 1));
        $limit    = min(100, max(10, (int) input('limit', 20)));
        $search   = trim(input('search', ''));
        $status   = trim(input('status', ''));
        $position = trim(input('position', ''));

        successResponse($this->service->list($page, $limit, $search, $status, $position));
    }

    public function get(int $id): void
    {
        requireAuth();
        requireRole(self::HR_ROLES);

        $result = $this->service->get($id);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse($result);
    }

    public function create(): void
    {
        $user = requireAuth();
        requireRole(self::HR_ROLES);

        $result = $this->service->create(input(), $user['id']);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse(['message' => 'Candidate added', 'id' => $result['id']], 'Candidate added', 201);
    }

    public function update(int $id): void
    {
        requireAuth();
        requireRole(self::HR_ROLES);

        $result = $this->service->update($id, input());
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse(['message' => 'Candidate updated']);
    }

    public function delete(int $id): void
    {
        requireAuth();
        requireRole(self::HR_ROLES);

        $this->service->delete($id);
        successResponse(['message' => 'Candidate deleted']);
    }

    public function uploadDocument(int $candidateId): void
    {
        $user = requireAuth();
        requireRole(self::HR_ROLES);

        if (empty($_FILES['file'])) errorResponse('No file uploaded', 400);

        $file    = $_FILES['file'];
        $docType = input('doc_type', 'other');
        $docName = input('doc_name', $file['name'] ?? 'document');

        $result = $this->service->uploadDocument($candidateId, $file, $docType, $docName, $user['id']);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);

        successResponse(['message' => 'Document uploaded', 'id' => $result['id'], 'path' => $result['path']], 'Document uploaded', 201);
    }

    public function deleteDocument(int $docId): void
    {
        requireAuth();
        requireRole(self::HR_ROLES);

        $result = $this->service->deleteDocument($docId);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse(['message' => 'Document deleted']);
    }

    public function stats(): void
    {
        requireAuth();
        requireRole(self::HR_ROLES);

        successResponse(['stats' => $this->service->getStats()]);
    }

    public function employees(): void
    {
        requireAuth();
        requireRole(self::HR_ROLES);

        $search = trim(input('search', ''));
        $dept   = trim(input('department_id', ''));
        $status = trim(input('status', 'all'));

        successResponse(['employees' => $this->service->getEmployees($search, $dept, $status)]);
    }

    public function employeeDocuments(int $userId): void
    {
        requireAuth();
        requireRole(self::HR_ROLES);

        successResponse(['documents' => $this->service->getEmployeeDocuments($userId)]);
    }
}
