<?php

class DocumentAccessService
{
    /**
     * Can the user access (view/download) this document?
     * - Company-wide / policy docs (user_id IS NULL) → everyone
     * - Personal docs → owner only, or HR/Admin
     */
    public function canAccess(array $document, array $user): bool
    {
        if ($document['user_id'] === null) return true;
        if ($document['user_id'] == $user['id']) return true;
        return hasMinimumRole($user, 'hr_executive');
    }

    /**
     * Can the user delete this document?
     * - Company-wide / policy docs → HR/Admin only
     * - Personal docs → owner or HR/Admin
     */
    public function canDelete(array $document, array $user): bool
    {
        if ($document['user_id'] === null) {
            return hasMinimumRole($user, 'hr_admin');
        }
        if ($document['user_id'] == $user['id']) return true;
        return hasMinimumRole($user, 'hr_admin');
    }
}
