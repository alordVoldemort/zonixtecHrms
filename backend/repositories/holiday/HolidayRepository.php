<?php

class HolidayRepository extends BaseRepository
{
    public function list(int $year): array
    {
        $stmt = $this->pdo->prepare('
            SELECT * FROM holidays
            WHERE YEAR(date) = ? AND is_active = 1
            ORDER BY date ASC
        ');
        $stmt->execute([$year]);
        return $stmt->fetchAll();
    }

    public function find(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM holidays WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function findByDate(string $date): ?array
    {
        $stmt = $this->pdo->prepare('SELECT id FROM holidays WHERE date = ?');
        $stmt->execute([$date]);
        return $stmt->fetch() ?: null;
    }

    public function create(string $name, string $date, string $type, ?string $description, int $userId): int
    {
        $this->pdo->prepare('
            INSERT INTO holidays (name, date, type, description, is_active, created_by, created_at)
            VALUES (?, ?, ?, ?, 1, ?, NOW())
        ')->execute([$name, $date, $type, $description, $userId]);
        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, array $updates, array $params): void
    {
        $this->pdo->prepare('UPDATE holidays SET ' . implode(', ', $updates) . ' WHERE id = ?')
            ->execute($params);
    }

    public function delete(int $id): void
    {
        $this->pdo->prepare('DELETE FROM holidays WHERE id = ?')->execute([$id]);
    }
}
