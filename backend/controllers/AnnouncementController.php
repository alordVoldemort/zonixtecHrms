<?php
/**
 * Announcement Controller
 */

class AnnouncementController extends BaseController{
    private AnnouncementService $service;
    private CommentService $commentService;

    public function __construct()
    {
        $this->service        = new AnnouncementService();
        $this->commentService = new CommentService();
    }

    // --- Announcements

    public function getAll(): void
    {
        $user = requireAuth();
        successResponse($this->service->getAll($user['id']));
    }

    public function getOne(int $id): void
    {
        $user = requireAuth();
        successResponse($this->service->getOne($id, $user['id']));
    }

    public function create(): void
    {
        $user = requireRole(['hr_admin', 'super_admin']);
        $data = $_POST ?: input();
        $file = $_FILES['image'] ?? null;

        $newId = $this->service->create($data, $file, $user['id']);
        successResponse(['id' => $newId], 'Announcement created successfully');
    }

    public function update(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $data = $_POST ?: input();
        $file = $_FILES['image'] ?? null;

        $this->service->update($id, $data, $file);
        successResponse(null, 'Announcement updated successfully');
    }

    public function delete(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $this->service->delete($id);
        successResponse(null, 'Announcement deleted successfully');
    }

    public function getAllForManagement(): void
    {
        requireRole(['hr_admin', 'super_admin']);
        successResponse($this->service->getAllForManagement());
    }

    // --- Likes

    public function toggleLike(int $id): void
    {
        $user    = requireAuth();
        $result  = $this->service->toggleLike($id, $user['id']);
        $message = $result['liked'] ? 'Announcement liked' : 'Announcement unliked';
        successResponse($result, $message);
    }

    // --- Comments

    public function addComment(int $id): void
    {
        $user = requireAuth();
        $data = validate(input(), [
            'comment'           => 'required|min:1|max:1000',
            'parent_comment_id' => 'integer',
        ]);

        $comment = $this->commentService->add($id, $user['id'], $data);
        successResponse($comment, 'Comment added successfully');
    }

    public function deleteComment(int $announcementId, int $commentId): void
    {
        $user = requireAuth();
        $this->commentService->delete($announcementId, $commentId, $user);
        successResponse(null, 'Comment deleted successfully');
    }

    public function toggleCommentLike(int $announcementId, int $commentId): void
    {
        $user    = requireAuth();
        $result  = $this->commentService->toggleLike($announcementId, $commentId, $user['id']);
        $message = $result['liked'] ? 'Comment liked' : 'Comment unliked';
        successResponse($result, $message);
    }
}