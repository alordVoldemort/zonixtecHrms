<?php

class SettingsController extends BaseController{
    private SettingsService $service;

    public function __construct()
    {
        $this->service = new SettingsService();
    }

    public function index(): void
    {
        requireRole(['hr_admin', 'super_admin']);
        successResponse($this->service->getAllSettings());
    }

    public function update(): void
    {
        $user = requireRole(['super_admin']);
        $data = input();
        if (empty($data) || !is_array($data)) {
            errorResponse('No settings provided', 400);
            return;
        }
        $this->service->updateSettings($data, (int) $user['id']);
        successResponse(null, 'Settings updated successfully');
    }

    public function adminStats(): void
    {
        requireRole(['super_admin']);
        try {
            successResponse($this->service->getAdminStats());
        } catch (Exception $e) {
            errorResponse('Failed to fetch admin stats: ' . $e->getMessage(), 500);
        }
    }

    public function auditLogs(): void
    {
        requireRole(['super_admin']);

        $page    = (int) input('page', 1);
        $perPage = min((int) input('per_page', DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
        if ($page < 1)    $page    = 1;
        if ($perPage < 1) $perPage = DEFAULT_PAGE_SIZE;

        $filters = [
            'action'      => input('action'),
            'target_type' => input('target_type'),
            'user_id'     => input('user_id'),
            'start_date'  => input('start_date'),
            'end_date'    => input('end_date'),
            'search'      => input('search'),
        ];

        successResponse($this->service->getAuditLogs($filters, $page, $perPage));
    }
}
