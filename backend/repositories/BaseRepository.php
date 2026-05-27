<?php
/**
 * BaseRepository
 *
 * Eliminates the PDO constructor boilerplate that was duplicated across every
 * repository.  All concrete repositories extend this class; they inherit the
 * `$pdo` property and may use the transaction helpers when needed.
 *
 * Convention used throughout:
 *   protected \PDO $pdo  — PDO instance, accessible to child classes only.
 */
abstract class BaseRepository
{
    protected \PDO $pdo;

    public function __construct()
    {
        $this->pdo = getDbConnection();
    }

    // ── Transaction helpers ───────────────────────────────────────────────────
    // Exposing these lets services drive transactions without ever touching
    // getDbConnection() directly.

    public function beginTransaction(): void
    {
        $this->pdo->beginTransaction();
    }

    public function commit(): void
    {
        $this->pdo->commit();
    }

    public function rollBack(): void
    {
        $this->pdo->rollBack();
    }
}
