<?php

class ProfileService
{
    private ProfileRepository $repo;

    public function __construct()
    {
        $this->repo = new ProfileRepository();
    }

    public function getProfile(int $userId): array
    {
        $profile = $this->repo->getProfile($userId);
        if (!$profile) {
            errorResponse('Profile not found', 404);
        }
        unset(
            $profile['password'],
            $profile['otp'],
            $profile['otp_expires_at'],
            $profile['reset_token'],
            $profile['reset_token_expires_at']
        );
        return $profile;
    }

    public function updateProfile(int $userId, array $data): void
    {
        if (empty($data)) {
            errorResponse('No fields to update', 400);
        }
        $updates = [];
        $params  = [];
        foreach ($data as $field => $value) {
            $updates[] = "$field = ?";
            $params[]  = $value;
        }
        $updates[] = 'updated_at = NOW()';
        $params[]  = $userId;
        $this->repo->updateProfile($userId, $updates, $params);
    }

    public function updatePhoto(int $userId, array $file): array
    {
        $allowedMimes = ['image/jpeg', 'image/png', 'image/gif'];
        $finfo        = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType     = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);

        if (!in_array($mimeType, $allowedMimes, true)) {
            errorResponse('Invalid file type. Allowed: JPG, PNG, GIF', 400);
        }
        if ($file['size'] > 2 * 1024 * 1024) {
            errorResponse('File size must be less than 2MB', 400);
        }
        if (!is_dir(PROFILE_UPLOAD_PATH)) {
            mkdir(PROFILE_UPLOAD_PATH, 0755, true);
        }

        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename  = 'profile_' . $userId . '_' . time() . '.' . $extension;
        $filePath  = PROFILE_UPLOAD_PATH . $filename;

        $oldPhoto = $this->repo->getOldPhoto($userId);
        if ($oldPhoto && file_exists(PROFILE_UPLOAD_PATH . $oldPhoto)) {
            unlink(PROFILE_UPLOAD_PATH . $oldPhoto);
        }

        if (!move_uploaded_file($file['tmp_name'], $filePath)) {
            errorResponse('Failed to save photo', 500);
        }

        $this->repo->updatePhoto($userId, $filename);
        return ['photo' => $filename, 'url' => '/uploads/profiles/' . $filename];
    }

    public function updatePassword(int $userId, string $currentPw, string $newPw): void
    {
        $hash = $this->repo->getPasswordHash($userId);
        if (!verifyPassword($currentPw, $hash)) {
            errorResponse('Current password is incorrect', 400);
        }
        $this->repo->updatePassword($userId, hashPassword($newPw));
    }

    public function getDevices(int $userId): array
    {
        return $this->repo->getDevices($userId);
    }

    public function removeDevice(int $userId, int $deviceId): void
    {
        $device = $this->repo->findDevice($deviceId, $userId);
        if (!$device) {
            errorResponse('Device not found', 404);
        }
        if ($device['fingerprint'] === generateDeviceFingerprint()) {
            errorResponse('Cannot remove current device', 400);
        }
        $this->repo->deleteDevice($deviceId);
    }
}
