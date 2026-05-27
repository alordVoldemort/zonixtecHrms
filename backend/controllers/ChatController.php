<?php

class ChatController extends BaseController{
    private ChatService $service;

    public function __construct()
    {
        $this->service = new ChatService();
    }

    public function getConversations(): void
    {
        $user = requireAuth();
        successResponse($this->service->getConversations($user));
    }

    public function getMessages(int $conversationId): void
    {
        $user   = requireAuth();
        $result = $this->service->getMessages(
            $conversationId,
            $user,
            (int) input('page', 1),
            (int) input('limit', 50),
            (int) input('last_id', 0)
        );

        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse($result);
    }

    public function sendMessage(): void
    {
        $user   = requireAuth();
        $data   = input();
        $convId = (int) ($data['conversation_id'] ?? 0);
        $msg    = trim($data['message'] ?? '');

        if (!$convId || !$msg) errorResponse('conversation_id and message are required', 422);

        $result = $this->service->sendMessage($user, $convId, $msg);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse($result, 'Message sent', 201);
    }

    public function createConversation(): void
    {
        $user   = requireAuth();
        $result = $this->service->createConversation($user, input());

        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);

        $code = ($result['created'] ?? false) ? 201 : 200;
        successResponse(['id' => $result['id'], 'existing' => $result['existing']], 'Conversation ready', $code);
    }

    public function searchUsers(): void
    {
        $user   = requireAuth();
        $search = input('q') ?: null;
        $limit  = min(50, (int) input('limit', 20));

        successResponse($this->service->searchUsers($user, $search, $limit));
    }

    public function getPresence(): void
    {
        requireAuth();
        $ids = array_values(array_filter(
            array_map('intval', explode(',', input('ids', ''))),
            fn($id) => $id > 0
        ));

        successResponse($this->service->getPresence($ids));
    }

    public function getUnreadCount(): void
    {
        $user = requireAuth();
        successResponse(['unread_count' => $this->service->getUnreadCount($user)]);
    }

    public function markAsRead(int $conversationId): void
    {
        $user   = requireAuth();
        $result = $this->service->markAsRead($conversationId, $user);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse($result);
    }

    public function deleteConversation(int $conversationId): void
    {
        $user   = requireAuth();
        $result = $this->service->deleteConversation($conversationId, $user);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse($result, 'Chat removed from your list');
    }
}
