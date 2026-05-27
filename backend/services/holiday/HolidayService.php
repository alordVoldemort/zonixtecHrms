<?php

class HolidayService
{
    private HolidayRepository $repo;

    public function __construct()
    {
        $this->repo = new HolidayRepository();
    }

    public function list(int $year): array
    {
        return $this->repo->list($year);
    }

    public function create(array $data, int $userId): int
    {
        if ($this->repo->findByDate($data['date'])) {
            errorResponse('A holiday already exists for this date', 400);
        }
        return $this->repo->create(
            $data['name'],
            $data['date'],
            $data['type'] ?? 'company',
            $data['description'] ?? null,
            $userId
        );
    }

    public function update(int $id, array $data): void
    {
        if (!$this->repo->find($id)) {
            errorResponse('Holiday not found', 404);
        }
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
        $params[]  = $id;
        $this->repo->update($id, $updates, $params);
    }

    public function delete(int $id): void
    {
        if (!$this->repo->find($id)) {
            errorResponse('Holiday not found', 404);
        }
        $this->repo->delete($id);
    }
}
