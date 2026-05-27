<?php
/**
 * Announcement Service
 */

class AnnouncementService
{
    private \PDO $pdo;

    public function __construct()
    {
        $this->pdo = getDbConnection();
    }

    // ─── Announcements ────────────────────────────────────────────────────────

    /**
     * Fetch all active announcements, ordered by priority then date.
     */
    public function getAll(int $userId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT
                a.*,
                COALESCE(CONCAT(u.first_name, " ", u.last_name), "Unknown User") as author_name,
                COALESCE(u.role, "employee") as author_role,
                u.profile_photo as author_photo,
                (SELECT COUNT(*) FROM announcement_likes WHERE announcement_id = a.id) as likes_count,
                (SELECT COUNT(*) FROM announcement_comments WHERE announcement_id = a.id) as comments_count,
                EXISTS(SELECT 1 FROM announcement_likes WHERE announcement_id = a.id AND user_id = ?) as user_liked
            FROM announcements a
            LEFT JOIN users u ON a.created_by = u.id
            WHERE COALESCE(a.is_active, 1) = 1
            ORDER BY
                CASE a.priority
                    WHEN "urgent" THEN 1
                    WHEN "high"   THEN 2
                    WHEN "medium" THEN 3
                    ELSE 4
                END,
                a.created_at DESC
        ');
        $stmt->execute([$userId]);

        return $stmt->fetchAll();
    }

    /**
     * Fetch a single active announcement with its comments.
     */
    public function getOne(int $id, int $userId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT
                a.*,
                COALESCE(CONCAT(u.first_name, " ", u.last_name), "Unknown User") as author_name,
                COALESCE(u.role, "employee") as author_role,
                u.profile_photo as author_photo,
                (SELECT COUNT(*) FROM announcement_likes WHERE announcement_id = a.id) as likes_count,
                EXISTS(SELECT 1 FROM announcement_likes WHERE announcement_id = a.id AND user_id = ?) as user_liked
            FROM announcements a
            LEFT JOIN users u ON a.created_by = u.id
            WHERE a.id = ? AND COALESCE(a.is_active, 1) = 1
        ');
        $stmt->execute([$userId, $id]);
        $announcement = $stmt->fetch();

        if (!$announcement) {
            errorResponse('Announcement not found', 404);
        }

        $stmt = $this->pdo->prepare('
            SELECT
                c.*,
                CONCAT(u.first_name, " ", u.last_name) as user_name,
                u.role as user_role,
                u.profile_photo as user_photo,
                (SELECT COUNT(*) FROM announcement_comment_likes WHERE comment_id = c.id) as likes_count,
                EXISTS(SELECT 1 FROM announcement_comment_likes WHERE comment_id = c.id AND user_id = ?) as user_liked
            FROM announcement_comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.announcement_id = ?
            ORDER BY c.created_at ASC
        ');
        $stmt->execute([$userId, $id]);
        $announcement['comments'] = $stmt->fetchAll();

        return $announcement;
    }

    /**
     * Create a new announcement, optionally uploading an image.
     *
     * @return int ID of the newly created announcement
     */
    public function create(array $data, ?array $file, int $userId): int
    {
        $this->validateTitleAndContent($data);

        $priority = $this->sanitisePriority($data['priority'] ?? 'medium');
        $imageUrl     = $this->handleImageUpload($file);
        $imageCaption = $data['image_caption'] ?? null;

        $stmt = $this->pdo->prepare('
            INSERT INTO announcements (title, content, image_url, image_caption, priority, created_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
        ');
        $stmt->execute([$data['title'], $data['content'], $imageUrl, $imageCaption, $priority, $userId]);

        return (int) $this->pdo->lastInsertId();
    }

    /**
     * Update an existing announcement, optionally replacing or removing its image.
     */
    public function update(int $id, array $data, ?array $file): void
    {
        $this->validateTitleAndContent($data);

        $priority = $this->sanitisePriority($data['priority'] ?? 'medium');

        $stmt = $this->pdo->prepare('SELECT id, image_url FROM announcements WHERE id = ? AND COALESCE(is_active, 1) = 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();

        if (!$existing) {
            errorResponse('Announcement not found', 404);
        }

        $imageUrl     = $existing['image_url'];
        $imageCaption = $data['image_caption'] ?? null;

        if ($file && ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK) {
            // Replace image: delete old one first, then upload new
            $this->deleteImageFile($existing['image_url']);
            $imageUrl = $this->handleImageUpload($file);
        } elseif (isset($data['remove_image']) && $data['remove_image'] === 'true') {
            // Explicit removal
            $this->deleteImageFile($existing['image_url']);
            $imageUrl     = null;
            $imageCaption = null;
        }

        $stmt = $this->pdo->prepare('
            UPDATE announcements
            SET title = ?, content = ?, image_url = ?, image_caption = ?, priority = ?, updated_at = NOW()
            WHERE id = ?
        ');
        $stmt->execute([$data['title'], $data['content'], $imageUrl, $imageCaption, $priority, $id]);
    }

    /**
     * Soft-delete an announcement.
     */
    public function delete(int $id): void
    {
        $stmt = $this->pdo->prepare('UPDATE announcements SET is_active = FALSE WHERE id = ?');
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            errorResponse('Announcement not found', 404);
        }
    }

    /**
     * Fetch all announcements (including inactive) for HR management view.
     */
    public function getAllForManagement(): array
    {
        $stmt = $this->pdo->prepare('
            SELECT
                a.*,
                COALESCE(CONCAT(u.first_name, " ", u.last_name), "Unknown User") as author_name,
                (SELECT COUNT(*) FROM announcement_likes    WHERE announcement_id = a.id) as likes_count,
                (SELECT COUNT(*) FROM announcement_comments WHERE announcement_id = a.id) as comments_count
            FROM announcements a
            LEFT JOIN users u ON a.created_by = u.id
            ORDER BY a.created_at DESC
        ');
        $stmt->execute();

        return $stmt->fetchAll();
    }

    // ─── Likes ────────────────────────────────────────────────────────────────

    /**
     * Toggle like on an announcement; returns updated state.
     *
     * @return array{liked: bool, likes_count: int}
     */
    public function toggleLike(int $announcementId, int $userId): array
    {
        $stmt = $this->pdo->prepare('SELECT id FROM announcement_likes WHERE announcement_id = ? AND user_id = ?');
        $stmt->execute([$announcementId, $userId]);
        $existing = $stmt->fetch();

        if ($existing) {
            $this->pdo->prepare('DELETE FROM announcement_likes WHERE id = ?')->execute([$existing['id']]);
            $liked = false;
        } else {
            $this->pdo->prepare('INSERT INTO announcement_likes (announcement_id, user_id, created_at) VALUES (?, ?, NOW())')
                ->execute([$announcementId, $userId]);
            $liked = true;
        }

        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM announcement_likes WHERE announcement_id = ?');
        $stmt->execute([$announcementId]);

        return ['liked' => $liked, 'likes_count' => (int) $stmt->fetchColumn()];
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    /**
     * Validate title and content fields; calls errorResponse() on failure.
     */
    private function validateTitleAndContent(array $data): void
    {
        if (empty($data['title']) || strlen($data['title']) < 3) {
            errorResponse('Title is required (min 3 characters)', 400);
        }
        if (empty($data['content']) || strlen($data['content']) < 10) {
            errorResponse('Content is required (min 10 characters)', 400);
        }
    }

    /**
     * Ensure the priority value is one of the allowed options.
     */
    private function sanitisePriority(string $priority): string
    {
        return in_array($priority, ['low', 'medium', 'high', 'urgent']) ? $priority : 'medium';
    }

    /**
     * Validate and move an uploaded image file.
     * Returns the stored filename, or null if no file was provided.
     */
    private function handleImageUpload(?array $file): ?string
    {
        if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            return null;
        }

        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!in_array($file['type'], $allowedTypes)) {
            errorResponse('Invalid image type. Allowed: JPG, PNG, GIF, WEBP', 400);
        }

        if ($file['size'] > 5 * 1024 * 1024) {
            errorResponse('Image size must be less than 5MB', 400);
        }

        if (!is_dir(ANNOUNCEMENT_UPLOAD_PATH)) {
            mkdir(ANNOUNCEMENT_UPLOAD_PATH, 0755, true);
        }

        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename  = 'announcement_' . time() . '_' . uniqid() . '.' . $extension;
        $filePath  = ANNOUNCEMENT_UPLOAD_PATH . $filename;

        if (!move_uploaded_file($file['tmp_name'], $filePath)) {
            errorResponse('Failed to upload image', 500);
        }

        return $filename;
    }

    /**
     * Delete an image file from disk if it exists.
     */
    private function deleteImageFile(?string $filename): void
    {
        if ($filename && file_exists(ANNOUNCEMENT_UPLOAD_PATH . $filename)) {
            unlink(ANNOUNCEMENT_UPLOAD_PATH . $filename);
        }
    }
}