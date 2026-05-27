<?php

class DepartmentRepository extends BaseRepository
{
    public function list(): array
    {
        return $this->pdo->query('
            SELECT d.*,
                   COUNT(u.id)    AS employee_count,
                   m.first_name   AS head_first_name,
                   m.last_name    AS head_last_name
            FROM departments d
            LEFT JOIN users u ON d.id = u.department_id AND u.status = "active"
            LEFT JOIN users m ON d.head_id = m.id
            GROUP BY d.id
            ORDER BY d.name
        ')->fetchAll();
    }

    public function find(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM departments WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function create(string $name, string $code, ?string $description, ?int $headId): int
    {
        $this->pdo->prepare('
            INSERT INTO departments (name, code, description, head_id, created_at)
            VALUES (?, ?, ?, ?, NOW())
        ')->execute([$name, $code, $description, $headId]);
        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, array $updates, array $params): void
    {
        $this->pdo->prepare('UPDATE departments SET ' . implode(', ', $updates) . ' WHERE id = ?')
            ->execute($params);
    }

    public function delete(int $id): void
    {
        $this->pdo->prepare('DELETE FROM departments WHERE id = ?')->execute([$id]);
    }

    public function countEmployees(int $deptId): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM users WHERE department_id = ?');
        $stmt->execute([$deptId]);
        return (int) $stmt->fetchColumn();
    }
}
