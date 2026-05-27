<?php

class ChatService
{
    private ChatRepository $repo;

    public function __construct()
    {
        $this->repo = new ChatRepository();
    }

    // -------------------------------------------------------------------------

    public function getConversations(array $user): array
    {
        $conversations = $this->repo->getConversationList($user['id']);
        if (empty($conversations)) return [];

        // Batch-load all participants in one query instead of one query per conversation (N+1 fix)
        $convIds     = array_column($conversations, 'id');
        $allParticipants = $this->repo->getParticipantsByConversations($convIds);

        // Group by conversation_id for O(1) lookup
        $byConv = [];
        foreach ($allParticipants as $p) {
            $byConv[$p['conversation_id']][] = $p;
        }

        foreach ($conversations as &$conv) {
            $participants         = $this->normalizeOnlineStatus($byConv[$conv['id']] ?? []);
            $conv['participants'] = $participants;

            if ($conv['type'] === 'direct') {
                $conv['other_user'] = $this->findOtherUser($participants, $user['id']);
            }
        }

        return $conversations;
    }

    public function getMessages(int $convId, array $user, int $page, int $limit, int $lastId): array
    {
        if (!$this->repo->checkParticipant($convId, $user['id'])) {
            return ['error' => 'Access denied', 'status' => 403];
        }

        $messages = $lastId > 0
            ? $this->repo->getMessagesAfter($convId, $lastId)
            : $this->repo->getMessages($convId, $limit, ($page - 1) * $limit);

        // Batch-load all read receipts in one query instead of one per message (N+1 fix)
        $msgIds  = array_column($messages, 'id');
        $allReads = $msgIds ? $this->repo->getReadReceiptsForMessages($msgIds) : [];
        $readsByMsg = [];
        foreach ($allReads as $r) {
            $readsByMsg[$r['message_id']][] = $r;
        }

        foreach ($messages as &$msg) {
            // Exclude the sender's own read entry from the receipt list
            $reads = array_values(array_filter(
                $readsByMsg[$msg['id']] ?? [],
                fn($r) => (int) $r['user_id'] !== (int) $msg['sender_id']
            ));
            $msg['read_by'] = $reads;
            $msg['is_read'] = !empty($reads);
            $msg['read_at'] = !empty($reads) ? $reads[0]['read_at'] : null;
        }

        $this->repo->markMessagesRead($user['id'], array_column($messages, 'id'));

        $conversation = $this->repo->getConversationById($convId);
        $participants = $this->normalizeOnlineStatus($this->repo->getParticipants($convId));

        if ($conversation['type'] === 'direct') {
            $otherUser = $this->findOtherUser($participants, $user['id']);
            if ($otherUser) $conversation['other_user'] = $otherUser;
        }

        return [
            'conversation' => $conversation,
            'participants' => $participants,
            'messages'     => array_reverse($messages),
        ];
    }

    public function sendMessage(array $user, int $convId, string $message): array
    {
        if (!$this->repo->checkParticipant($convId, $user['id'])) {
            return ['error' => 'Access denied', 'status' => 403];
        }

        $msgId = $this->repo->sendMessage($convId, $user['id'], $message);
        $this->repo->updateConversationTimestamp($convId);
        $this->repo->markReadBySender($msgId, $user['id']);

        return $this->repo->getMessageById($msgId) ?: [];
    }

    public function createConversation(array $user, array $data): array
    {
        $type = $data['type'] ?? 'direct';

        if ($type === 'direct') {
            $otherId = (int) ($data['user_id'] ?? 0);
            if (!$otherId) return ['error' => 'User ID is required for direct chat', 'status' => 400];
            if (!$this->repo->verifyActiveUser($otherId)) return ['error' => 'User not found', 'status' => 404];

            $existing = $this->repo->findDirectConversation($user['id'], $otherId);
            if ($existing) {
                $this->repo->reactivateParticipant($existing['id'], $user['id']);
                return ['id' => $existing['id'], 'existing' => true];
            }

            $convId = $this->repo->createDirectConversation($user['id']);
            $this->repo->addParticipant($convId, $user['id']);
            $this->repo->addParticipant($convId, $otherId);
        } else {
            $userIds = $data['user_ids'] ?? [];
            if (!is_array($userIds) || empty($userIds)) {
                return ['error' => 'At least one user is required for group chat', 'status' => 400];
            }
            $convId = $this->repo->createGroupConversation($user['id'], $data['name'] ?? 'Group Chat');
            $this->repo->addParticipant($convId, $user['id']);
            foreach ($userIds as $uid) {
                $this->repo->addParticipant($convId, (int) $uid);
            }
        }

        return ['id' => $convId, 'existing' => false, 'created' => true];
    }

    public function searchUsers(array $user, ?string $search, int $limit): array
    {
        $users = $this->repo->searchUsers($user['id'], $search, $limit);
        $depts = $this->repo->getDepartmentNames();

        foreach ($users as &$u) {
            $u['department_name'] = $depts[$u['department_id']] ?? null;
            $u['role_label']      = ucwords(str_replace('_', ' ', $u['role']));
            $u['is_online']       = (bool) $u['is_online'];
        }

        return $users;
    }

    public function getPresence(array $ids): array
    {
        return $this->repo->getPresence($ids);
    }

    public function getUnreadCount(array $user): int
    {
        return $this->repo->getUnreadCount($user['id']);
    }

    public function markAsRead(int $convId, array $user): array
    {
        if (!$this->repo->checkParticipant($convId, $user['id'])) {
            return ['error' => 'Access denied', 'status' => 403];
        }
        $this->repo->markAllConversationRead($user['id'], $convId);
        $this->repo->updateLastRead($convId, $user['id']);
        return ['marked' => true];
    }

    public function deleteConversation(int $convId, array $user): array
    {
        if (!$this->repo->checkParticipant($convId, $user['id'])) {
            return ['error' => 'Conversation not found', 'status' => 404];
        }
        $this->repo->deactivateParticipant($convId, $user['id']);
        return ['deleted' => true];
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private function normalizeOnlineStatus(array $participants): array
    {
        foreach ($participants as &$p) {
            $p['is_online'] = ($p['is_online'] == 1 || $p['is_online'] === '1' || $p['is_online'] === true);
        }
        return $participants;
    }

    private function findOtherUser(array $participants, int $currentUserId): ?array
    {
        foreach ($participants as $p) {
            if ((int) $p['id'] !== $currentUserId) return $p;
        }
        return null;
    }
}
