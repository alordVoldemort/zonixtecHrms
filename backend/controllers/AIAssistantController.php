<?php

class AIAssistantController extends BaseController{
    private AIAssistantService $service;

    public function __construct()
    {
        $this->service = new AIAssistantService();
    }

    // -------------------------------------------------------------------------
    // Employee endpoints
    // -------------------------------------------------------------------------

    public function submitReport(): void
    {
        $user   = requireAuth();
        $result = $this->service->submitReport($user, input());

        successResponse($result, 'Report submitted successfully');
    }

    public function reportIssue(): void
    {
        $user   = requireAuth();
        $result = $this->service->reportIssue($user, input());

        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse($result, 'Issue reported successfully');
    }

    public function resolveIssue(): void
    {
        $user   = requireAuth();
        $result = $this->service->resolveIssue($user, input());

        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse($result, 'Issue resolved successfully');
    }

    public function getConversations(): void
    {
        $user      = requireAuth();
        $limit     = min(50, max(1, (int) input('limit', 20)));
        $sessionId = input('session_id');

        successResponse($this->service->getConversations($user['id'], $limit, $sessionId));
    }

    public function getMyIssues(): void
    {
        $user   = requireAuth();
        $status = input('status', 'active');

        successResponse($this->service->getMyIssues($user['id'], $status));
    }

    public function getInsights(): void
    {
        $user = requireAuth();
        successResponse($this->service->getInsights($user['id']));
    }

    public function markInsightRead(int $id): void
    {
        $user = requireAuth();
        $this->service->markInsightRead($id, $user['id']);
        successResponse(null, 'Insight marked as read');
    }

    // -------------------------------------------------------------------------
    // Manager / HR endpoints
    // -------------------------------------------------------------------------

    public function getReportsOverview(): void
    {
        requireAuth();
        requireRole(['manager', 'team_lead', 'hr_admin', 'vp', 'super_admin']);

        $date = input('date', date('Y-m-d'));
        successResponse($this->service->getReportsOverview($date));
    }

    public function getAllIssues(): void
    {
        requireAuth();
        requireRole(['manager', 'team_lead', 'hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getAllIssues());
    }

    public function generateProjectTasksAI(): void
    {
        $user = requireAuth();
        requireRole(['manager', 'hr_admin', 'vp', 'super_admin']);

        $result = $this->service->generateProjectTasksAI($user, input());

        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 500);

        successResponse($result, "Successfully generated {$result['count']} tasks for the project");
    }
}
