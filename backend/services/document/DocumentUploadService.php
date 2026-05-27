<?php

class DocumentUploadService
{
    private const ALLOWED_MIMES = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    private const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

    /**
     * Validate and move an uploaded file to the correct directory.
     *
     * @param  array       $file      $_FILES entry
     * @param  int|null    $userId    null = shared doc
     * @param  int         $isPolicy  1 = policies/, 0 = company/ (only when $userId is null)
     * @param  string      $category  used as filename prefix
     * @return array{filename: string, size: int, mime: string}
     */
    public function upload(array $file, ?int $userId, int $isPolicy, string $category): array
    {
        $this->validateFile($file);

        $uploadDir = $this->resolveDirectory($userId, $isPolicy);
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        $filename  = uniqid($category . '_') . '.' . $extension;
        $dest      = $uploadDir . $filename;

        if (!move_uploaded_file($file['tmp_name'], $dest)) {
            throw new Exception('Failed to save file', 500);
        }

        return [
            'filename' => $filename,
            'size'     => $file['size'],
            'mime'     => mime_content_type($dest) ?: $file['type'],
        ];
    }

    // ─────────────────────────────────────────────────────────

    private function validateFile(array $file): void
    {
        if ($file['size'] > self::MAX_SIZE) {
            throw new Exception('File size must be less than 5MB', 400);
        }

        $finfo    = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);

        if (!in_array($mimeType, self::ALLOWED_MIMES, true)) {
            throw new Exception('Invalid file type. Allowed: PDF, JPG, PNG, DOC, DOCX', 400);
        }
    }

    private function resolveDirectory(?int $userId, int $isPolicy): string
    {
        if ($userId === null) {
            return DOCUMENT_UPLOAD_PATH . ($isPolicy === 1 ? 'policies' : 'company') . '/';
        }
        return DOCUMENT_UPLOAD_PATH . $userId . '/';
    }
}
