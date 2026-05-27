<?php

class ChatRepository extends BaseRepository
{

    // -------------------------------------------------------------------------
    // Conversations
    // -------------------------------------------------------------------------

    public function getConversationList(int $userId): array
    {
        // Uses LEFT JOINs instead of correlated subqueries — one pass over the
        // messages table instead of one subquery execution per conversation row.
        $stmt = $this->pdo->prepare('
            SELECT c.id, c.type, c.name, c.updated_at,
                COALESCE(uc.unread_count, 0) AS unread_count,
                lm.message                   AS last_message,
                lm.created_at                AS last_message_at
            FROM conversations c
            INNER JOIN conversation_participants cp
                ON c.id = cp.conversation_id AND cp.user_id = ? AND cp.is_active = 1
            -- Unread count: messages not yet in message_read_status for this user
            LEFT JOIN (
                SELECT m.conversation_id, COUNT(*) AS unread_count
                FROM messages m
                LEFT JOIN message_read_status mrs
                    ON m.id = mrs.message_id AND mrs.user_id = ?
                WHERE m.sender_id != ? AND mrs.message_id IS NULL AND m.is_deleted = 0
                GROUP BY m.conversation_id
            ) uc ON c.id = uc.conversation_id
            -- Last message: join to the highest message id per conversation
            LEFT JOIN (
                SELECT m1.conversation_id, m1.message, m1.created_at
                FROM messages m1
                INNER JOIN (
                    SELECT conversation_id, MAX(id) AS max_id
                    FROM messages
                    WHERE is_deleted = 0
                    GROUP BY conversation_id
                ) m2 ON m1.id = m2.max_id AND m1.conversation_id = m2.conversation_id
            ) lm ON c.id = lm.conversation_id
            ORDER BY last_message_at DESC, c.updated_at DESC
        ');
        $stmt->execute([$userId, $userId, $userId]);
        return $stmt->fetchAll();
    }

    public function getParticipants(int $convId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT u.id, u.first_name, u.last_name, u.employee_id, u.role, u.designation, u.profile_photo, u.status, u.last_login_at,
                   (u.is_online = 1 AND u.last_seen IS NOT NULL AND u.last_seen >= DATE_SUB(NOW(), INTERVAL 60 SECOND)) AS is_online,
                   u.last_seen
            FROM users u
            INNER JOIN conversation_participants cp ON u.id = cp.user_id
            WHERE cp.conversation_id = ?
        ');
        $stmt->execute([$convId]);
        return $stmt->fetchAll();
    }

    /**
     * Batch-load participants for multiple conversations in one query.
     * Returns rows keyed by conversation_id — eliminates the N+1 in getConversations().
     */
    public function getParticipantsByConversations(array $convIds): array
    {
        if (empty($convIds)) return [];
        $placeholders = implode(',', array_fill(0, count($convIds), '?'));
        $stmt = $this->pdo->prepare("
            SELECT cp.conversation_id,
                   u.id, u.first_name, u.last_name, u.employee_id, u.role,
                   u.designation, u.profile_photo, u.status, u.last_login_at,
                   (u.is_online = 1 AND u.last_seen IS NOT NULL
                    AND u.last_seen >= DATE_SUB(NOW(), INTERVAL 60 SECOND)) AS is_online,
                   u.last_seen
            FROM users u
            INNER JOIN conversation_participants cp ON u.id = cp.user_id
            WHERE cp.conversation_id IN ($placeholders)
        ");
        $stmt->execute($convIds);
        return $stmt->fetchAll();
    }

    public function checkParticipant(int $convId, int $userId): bool
    {
        $stmt = $this->pdo->prepare('SELECT 1 FROM conversation_participants WHERE conversation_id = ? AND user_id = ? AND is_active = 1');
        $stmt->execute([$convId, $userId]);
        return (bool) $stmt->fetch();
    }

    public function getConversationById(int $id): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM conversations WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findDirectConversation(int $userA, int $userB): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT c.id FROM conversations c
            INNER JOIN conversation_participants cp1 ON c.id = cp1.conversation_id AND cp1.user_id = ?
            INNER JOIN conversation_participants cp2 ON c.id = cp2.conversation_id AND cp2.user_id = ?
            WHERE c.type = "direct" LIMIT 1
        ');
        $stmt->execute([$userA, $userB]);
        return $stmt->fetch();
    }

    public function reactivateParticipant(int $convId, int $userId): void
    {
        $this->pdo->prepare('UPDATE conversation_participants SET is_active = 1 WHERE conversation_id = ? AND user_id = ?')
                  ->execute([$convId, $userId]);
    }

    public function createDirectConversation(int $createdBy): int
    {
        $this->pdo->prepare('INSERT INTO conversations (type, created_by, created_at) VALUES ("direct", ?, NOW())')->execute([$createdBy]);
        return (int) $this->pdo->lastInsertId();
    }

    public function createGroupConversation(int $createdBy, string $name): int
    {
        $this->pdo->prepare('INSERT INTO conversations (type, name, created_by, created_at) VALUES ("group", ?, ?, NOW())')->execute([$name, $createdBy]);
        return (int) $this->pdo->lastInsertId();
    }

    public function addParticipant(int $convId, int $userId): void
    {
        $this->pdo->prepare('INSERT INTO conversation_participants (conversation_id, user_id, joined_at) VALUES (?, ?, NOW())')->execute([$convId, $userId]);
    }

    public function deactivateParticipant(int $convId, int $userId): void
    {
        $this->pdo->prepare('UPDATE conversation_participants SET is_active = 0 WHERE conversation_id = ? AND user_id = ?')->execute([$convId, $userId]);
    }

    public function updateLastRead(int $convId, int $userId): void
    {
        $this->pdo->prepare('UPDATE conversation_participants SET last_read_at = NOW() WHERE conversation_id = ? AND user_id = ?')->execute([$convId, $userId]);
    }

    public function verifyActiveUser(int $userId): bool
    {
        $stmt = $this->pdo->prepare('SELECT 1 FROM users WHERE id = ? AND status = "active"');
        $stmt->execute([$userId]);
        return (bool) $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Messages
    // -------------------------------------------------------------------------

    public function getMessages(int $convId, int $limit, int $offset): array
    {
        $stmt = $this->pdo->prepare('
            SELECT m.*, u.first_name, u.last_name, u.employee_id, u.role, u.profile_photo
            FROM messages m
            INNER JOIN users u ON m.sender_id = u.id
            WHERE m.conversation_id = ? AND m.is_deleted = 0
            ORDER BY m.created_at DESC LIMIT ? OFFSET ?
        ');
        $stmt->execute([$convId, $limit, $offset]);
        return $stmt->fetchAll();
    }

    public function getMessagesAfter(int $convId, int $lastId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT m.*, u.first_name, u.last_name, u.employee_id, u.role, u.profile_photo
            FROM messages m
            INNER JOIN users u ON m.sender_id = u.id
            WHERE m.conversation_id = ? AND m.id > ? AND m.is_deleted = 0
            ORDER BY m.created_at ASC
        ');
        $stmt->execute([$convId, $lastId]);
        return $stmt->fetchAll();
    }

    public function getReadReceipts(int $msgId, int $senderId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT mrs.read_at, mrs.message_id, u.id AS user_id, u.first_name, u.last_name
            FROM message_read_status mrs
            INNER JOIN users u ON mrs.user_id = u.id
            WHERE mrs.message_id = ? AND mrs.user_id != ?
            ORDER BY mrs.read_at DESC
        ');
        $stmt->execute([$msgId, $senderId]);
        return $stmt->fetchAll();
    }

    /**
     * Batch-load read receipts for multiple messages in one query.
     * Eliminates the N+1 in getMessages() where a receipt query fired per message.
     *
     * @param int[] $msgIds
     * @return array  Rows with message_id, user_id, first_name, last_name, read_at
     */
    public function getReadReceiptsForMessages(array $msgIds): array
    {
        if (empty($msgIds)) return [];
        $placeholders = implode(',', array_fill(0, count($msgIds), '?'));
        $stmt = $this->pdo->prepare("
            SELECT mrs.read_at, mrs.message_id, u.id AS user_id, u.first_name, u.last_name
            FROM message_read_status mrs
            INNER JOIN users u ON mrs.user_id = u.id
            WHERE mrs.message_id IN ($placeholders)
            ORDER BY mrs.read_at DESC
        ");
        $stmt->execute($msgIds);
        return $stmt->fetchAll();
    }

    public function markMessagesRead(int $userId, array $messageIds): void
    {
        if (empty($messageIds)) return;
        $placeholders = implode(',', array_fill(0, count($messageIds), '?'));
        $stmt = $this->pdo->prepare("
            INSERT IGNORE INTO message_read_status (message_id, user_id, read_at)
            SELECT id, ?, NOW() FROM messages WHERE id IN ($placeholders) AND sender_id != ?
        ");
        $stmt->execute(array_merge([$userId], $messageIds, [$userId]));
    }

    public function markAllConversationRead(int $userId, int $convId): void
    {
        $this->pdo->prepare('
            INSERT IGNORE INTO message_read_status (message_id, user_id, read_at)
            SELECT m.id, ?, NOW() FROM messages m WHERE m.conversation_id = ? AND m.sender_id != ?
        ')->execute([$userId, $convId, $userId]);
    }

    public function sendMessage(int $convId, int $senderId, string $message): int
    {
        $this->pdo->prepare('INSERT INTO messages (conversation_id, sender_id, message, created_at) VALUES (?, ?, ?, NOW())')
                  ->execute([$convId, $senderId, $message]);
        return (int) $this->pdo->lastInsertId();
    }

    public function updateConversationTimestamp(int $convId): void
    {
        $this->pdo->prepare('UPDATE conversations SET updated_at = NOW() WHERE id = ?')->execute([$convId]);
    }

    public function markReadBySender(int $msgId, int $userId): void
    {
        $this->pdo->prepare('INSERT INTO message_read_status (message_id, user_id, read_at) VALUES (?, ?, NOW())')->execute([$msgId, $userId]);
    }

    public function getMessageById(int $id): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT m.*, u.first_name, u.last_name, u.employee_id, u.role, u.profile_photo
            FROM messages m INNER JOIN users u ON m.sender_id = u.id WHERE m.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Users / Presence
    // -------------------------------------------------------------------------

    public function searchUsers(int $currentUserId, ?string $search, int $limit): array
    {
        if (!$search) {
            $stmt = $this->pdo->prepare('
                SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.role, u.designation, u.department_id, u.profile_photo, u.status, u.last_login_at,
                       (u.is_online = 1 AND u.last_seen IS NOT NULL AND u.last_seen >= DATE_SUB(NOW(), INTERVAL 60 SECOND)) AS is_online, u.last_seen
                FROM users u
                WHERE u.id != ? AND u.status = "active"
                ORDER BY is_online DESC, u.first_name, u.last_name LIMIT ?
            ');
            $stmt->execute([$currentUserId, $limit]);
        } else {
            $q = "%$search%";
            $stmt = $this->pdo->prepare('
                SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.role, u.designation, u.department_id, u.profile_photo, u.status, u.last_login_at,
                       (u.is_online = 1 AND u.last_seen IS NOT NULL AND u.last_seen >= DATE_SUB(NOW(), INTERVAL 60 SECOND)) AS is_online, u.last_seen
                FROM users u
                WHERE u.id != ? AND u.status = "active"
                AND (u.first_name LIKE ? OR u.last_name LIKE ? OR CONCAT(u.first_name," ",u.last_name) LIKE ?
                     OR u.employee_id LIKE ? OR u.email LIKE ? OR u.designation LIKE ?)
                ORDER BY is_online DESC, u.first_name, u.last_name LIMIT ?
            ');
            $stmt->execute([$currentUserId, $q, $q, $q, $q, $q, $q, $limit]);
        }
        return $stmt->fetchAll();
    }

    public function getDepartmentNames(): array
    {
        $stmt = $this->pdo->prepare('SELECT id, name FROM departments');
        $stmt->execute();
        $depts = [];
        foreach ($stmt->fetchAll() as $d) $depts[$d['id']] = $d['name'];
        return $depts;
    }

    public function getPresence(array $ids): array
    {
        if (empty($ids)) return [];
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $stmt = $this->pdo->prepare("
            SELECT id, (is_online = 1 AND last_seen IS NOT NULL AND last_seen >= DATE_SUB(NOW(), INTERVAL 60 SECOND)) AS is_online, last_seen
            FROM users WHERE id IN ($placeholders) AND status = 'active'
        ");
        $stmt->execute($ids);
        $result = [];
        foreach ($stmt->fetchAll() as $row) {
            $result[(int) $row['id']] = ['is_online' => (bool) $row['is_online'], 'last_seen' => $row['last_seen']];
        }
        return $result;
    }

    public function getUnreadCount(int $userId): int
    {
        $stmt = $this->pdo->prepare('
            SELECT COUNT(*) FROM messages m
            INNER JOIN conversation_participants cp ON m.conversation_id = cp.conversation_id
            WHERE cp.user_id = ? AND cp.is_active = 1 AND m.sender_id != ?
            AND m.id NOT IN (SELECT message_id FROM message_read_status WHERE user_id = ?)
        ');
        $stmt->execute([$userId, $userId, $userId]);
        return (int) $stmt->fetchColumn();
    }
}
