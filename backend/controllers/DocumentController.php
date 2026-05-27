<?php
/**
 * Document Controller
 *
 * Thin controller � delegates all logic to DocumentService.
 * Handles only auth, input validation, and HTTP responses.
 */

class DocumentController extends BaseController{
    private DocumentService $service;

    public function __construct()
    {
        $this->service = new DocumentService();
    }

    // --- Employee: listings -----------------------------------

    public function index(): void
    {
        $user = requireAuth();
        successResponse($this->service->getUserDocuments($user, input('type')));
    }

    public function myDocuments(): void
    {
        $user = requireAuth();
        successResponse($this->service->getMyDocuments($user, input('category')));
    }

    public function companyDocuments(): void
    {
        requireAuth();
        successResponse($this->service->getCompanyDocuments());
    }

    public function policies(): void
    {
        requireAuth();
        successResponse($this->service->getPolicies());
    }

    public function getDocumentsWithReadStatus(): void
    {
        $user = requireAuth();
        successResponse($this->service->getDocumentsWithReadStatus($user, input('category')));
    }

    // --- Employee: single document ----------------------------

    public function show(int $id): void
    {
        $user = requireAuth();
        try {
            successResponse($this->service->getDocument($id, $user));
        } catch (Exception $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    public function download(int $id): void
    {
        $user = requireAuth();
        try {
            $this->service->downloadDocument($id, $user);
        } catch (Exception $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    public function view(int $id): void
    {
        $user = requireAuth();
        try {
            $this->service->viewDocument($id, $user);
        } catch (Exception $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    public function delete(int $id): void
    {
        $user = requireAuth();
        try {
            $this->service->deleteDocument($id, $user);
            successResponse(null, 'Document deleted successfully');
        } catch (Exception $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    public function markAsRead(int $id): void
    {
        $user = requireAuth();
        try {
            $this->service->markDocumentAsRead($id, $user);
            successResponse(['read' => true, 'read_at' => date('Y-m-d H:i:s')], 'Document marked as read');
        } catch (Exception $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // --- Employee: upload -------------------------------------

    public function upload(): void
    {
        $user = requireAuth();

        $data = validate([
            'category'  => input('category') ?: input('document_type'),
            'name'      => input('name'),
            'is_policy' => input('is_policy'),
            'type'      => input('type'),
        ], [
            'category' => 'required|in:' . implode(',', DOCUMENT_TYPES),
            'name'     => 'required|min:3|max:200',
        ]);

        if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            errorResponse('No file uploaded or upload error', 400);
            return;
        }

        try {
            $document = $this->service->uploadDocument($user, $data, $_FILES['file']);
            successResponse($document, 'Document uploaded successfully', 201);
        } catch (Exception $e) {
            errorResponse($e->getMessage(), 400);
        }
    }

    // --- HR/Admin: employee document management ---------------

    public function employeeDocuments(int $employeeId): void
    {
        requireRole(['hr_admin', 'hr_executive', 'super_admin']);
        successResponse($this->service->getEmployeeDocuments($employeeId, input('type')));
    }

    public function uploadEmployeeDocument(): void
    {
        $user       = requireRole(['hr_admin', 'hr_executive', 'super_admin']);
        $employeeId = input('employeeId') ?: input('employee_id');

        if (!$employeeId) {
            errorResponse('Employee ID is required', 400);
            return;
        }

        $data = validate([
            'category'    => input('category') ?: input('document_type'),
            'name'        => input('name'),
            'employee_id' => $employeeId,
        ], [
            'category'    => 'required|in:' . implode(',', DOCUMENT_TYPES),
            'name'        => 'required|min:3|max:200',
            'employee_id' => 'required|integer',
        ]);

        if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            errorResponse('No file uploaded or upload error', 400);
            return;
        }

        try {
            $document = $this->service->uploadEmployeeDocument($data, $_FILES['file'], $user);
            successResponse($document, 'Document uploaded successfully', 201);
        } catch (Exception $e) {
            errorResponse($e->getMessage(), 400);
        }
    }

    public function uploadPolicy(): void
    {
        $user = requireRole(['hr_admin', 'hr_executive', 'super_admin']);

        $data = validate([
            'category' => input('category') ?: input('document_type'),
            'name'     => input('name'),
        ], [
            'category' => 'required|in:' . implode(',', DOCUMENT_TYPES),
            'name'     => 'required|min:3|max:200',
        ]);

        if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            errorResponse('No file uploaded or upload error', 400);
            return;
        }

        try {
            $document = $this->service->uploadPolicy($data, $_FILES['file'], $user);
            successResponse($document, 'Policy document uploaded successfully', 201);
        } catch (Exception $e) {
            errorResponse($e->getMessage(), 400);
        }
    }

    // --- HR/Admin: read stats and overviews -------------------

    public function getReadStats(int $id): void
    {
        requireRole(['hr_admin', 'hr_executive', 'super_admin']);
        try {
            successResponse($this->service->getDocumentReadStats($id));
        } catch (Exception $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    public function getEmployeesDocumentOverview(): void
    {
        requireRole(['hr_admin', 'hr_executive', 'super_admin']);
        successResponse($this->service->getEmployeesDocumentOverview());
    }

    public function getHRDocumentsForEmployee(int $employeeId): void
    {
        requireRole(['hr_admin', 'hr_executive', 'super_admin']);
        successResponse($this->service->getHRDocumentsForEmployee($employeeId));
    }

    public function getEmployeesPersonalDocsOverview(): void
    {
        requireRole(['hr_admin', 'hr_executive', 'super_admin']);
        successResponse($this->service->getEmployeesPersonalDocsOverview());
    }

    public function getPersonalDocsForEmployee(int $employeeId): void
    {
        requireRole(['hr_admin', 'hr_executive', 'super_admin']);
        successResponse($this->service->getPersonalDocsForEmployee($employeeId));
    }
}
