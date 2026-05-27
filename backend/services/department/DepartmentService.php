<?php

class DepartmentService
{
    private DepartmentRepository $repo;

    public function __construct()
    {
        $this->repo = new DepartmentRepository();
    }

    public function list(): array
    {
        return $this->repo->list();
    }

    public function create(array $data): int
    {
        return $this->repo->create(
            $data['name'],
            strtoupper($data['code']),
            $data['description'] ?? null,
            isset($data['head_id']) ? (int) $data['head_id'] : null
        );
    }

    public function update(int $id, array $data): void
    {
        if (!$this->repo->find($id)) {
            errorResponse('Department not found', 404);
        }

        if (empty($data)) {
            errorResponse('No fields to update', 400);
        }

        $updates = [];
        $params  = [];
        foreach ($data as $field => $value) {
            $updates[] = "$field = ?";
            $params[]  = ($field === 'code') ? strtoupper($value) : $value;
        }
        $updates[] = 'updated_at = NOW()';
        $params[]  = $id;

        $this->repo->update($id, $updates, $params);
    }

    public function delete(int $id): void
    {
        if (!$this->repo->find($id)) {
            errorResponse('Department not found', 404);
        }
        if ($this->repo->countEmployees($id) > 0) {
            errorResponse('Cannot delete department with employees. Reassign employees first.', 400);
        }
        $this->repo->delete($id);
    }
}
