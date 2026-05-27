<?php
/**
 * Comment Service
 * Handles all database operations for announcement comments and comment likes.
 */

class CommentService
{
    private \PDO $pdo;

    public function __construct()
    {
        $this->pdo = getDbConnection();
    }

    /**
     * Add a comment (or reply) to an announcement.
     */
    public function add(int $announcementId, int $userId, array $data): array
    {

        $stmt = $this->pdo->prepare('SELECT id FROM announcements WHERE id = ? AND COALESCE(is_active, 1) = 1');
        $stmt->execute([$announcementId]);

        if (!$stmt->fetch()) {
            errorResponse('Announcement not found', 404);
        }

        $this->pdo->prepare('
            INSERT INTO announcement_comments (announcement_id, user_id, comment, parent_comment_id, created_at, updated_at)
            VALUES (?, ?, ?, ?, NOW(), NOW())
        ')->execute([$announcementId, $userId, $data['comment'], $data['parent_comment_id'] ?? null]);

        $commentId = (int) $this->pdo->lastInsertId();

        $stmt = $this->pdo->prepare('
            SELECT c.*, CONCAT(u.first_name, " ", u.last_name) as user_name, u.role as user_role
            FROM announcement_comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.id = ?
        ');
        $stmt->execute([$commentId]);

        return $stmt->fetch();
    }

    /**
     * Delete a comment â€” only the owner, HR admin, or super_admin may do so.
     */
    public function delete(int $announcementId, int $commentId, array $authUser): void
    {
        $stmt = $this->pdo->prepare('SELECT user_id FROM announcement_comments WHERE id = ? AND announcement_id = ?');
        $stmt->execute([$commentId, $announcementId]);
        $comment = $stmt->fetch();

        if (!$comment) {
            errorResponse('Comment not found', 404);
        }

        if ((int) $comment['user_id'] !== (int) $authUser['id']
            && !in_array($authUser['role'], ['hr_admin', 'super_admin'])
        ) {
            errorResponse('Access denied', 403);
        }

        $this->pdo->prepare('DELETE FROM announcement_comments WHERE id = ?')->execute([$commentId]);
    }

    /**
     * Toggle like on a comment; returns updated state.
     *
     * @return array{liked: bool, likes_count: int}
     */
    public function toggleLike(int $announcementId, int $commentId, int $userId): array
    {
        $stmt = $this->pdo->prepare('SELECT id FROM announcement_comments WHERE id = ? AND announcement_id = ?');
        $stmt->execute([$commentId, $announcementId]);

        if (!$stmt->fetch()) {
            errorResponse('Comment not found', 404);
        }

        $checkStmt = $this->pdo->prepare('SELECT id FROM announcement_comment_likes WHERE comment_id = ? AND user_id = ?');
        $checkStmt->execute([$commentId, $userId]);
        $existing = $checkStmt->fetch();

        if ($existing) {
            $this->pdo->prepare('DELETE FROM announcement_comment_likes WHERE id = ?')->execute([$existing['id']]);
            $liked = false;
        } else {
            $this->pdo->prepare('INSERT INTO announcement_comment_likes (comment_id, user_id, created_at) VALUES (?, ?, NOW())')
                ->execute([$commentId, $userId]);
            $liked = true;
        }

        $countStmt = $this->pdo->prepare('SELECT COUNT(*) FROM announcement_comment_likes WHERE comment_id = ?');
        $countStmt->execute([$commentId]);

        return ['liked' => $liked, 'likes_count' => (int) $countStmt->fetchColumn()];
    }
}
