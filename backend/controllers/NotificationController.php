<?php

class NotificationController extends BaseController{
    private NotificationService $service;

    public function __construct()
    {
        $this->service = new NotificationService();
    }

    public function index(): void
    {
        $user       = requireAuth();
        $unreadOnly = (bool) input('unread_only', false);
        $page       = max(1, (int) input('page', 1));
        $perPage    = min(50, max(1, (int) input('per_page', 20)));
        successResponse($this->service->getNotifications($user, $unreadOnly, $page, $perPage));
    }

    public function markRead(int $id): void
    {
        $user = requireAuth();
        $this->service->markRead($id, (int) $user['id']);
        successResponse(null, 'Marked as read');
    }

    public function markAllRead(): void
    {
        $user    = requireAuth();
        $updated = $this->service->markAllRead((int) $user['id']);
        successResponse(['updated' => $updated], 'All notifications marked as read');
    }

    public function delete(int $id): void
    {
        $user = requireAuth();
        $this->service->delete($id, (int) $user['id']);
        successResponse(null, 'Notification deleted');
    }
}
