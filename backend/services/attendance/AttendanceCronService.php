<?php
/**
 * AttendanceCronService
 * Automated punch-out logic — used by both the cron job (secret-guarded)
 * and the HR-panel manual trigger (auth-guarded, fires warning emails).
 */
class AttendanceCronService
{
    private AttendanceRepository $repo;
    private NotificationService  $notifier;

    public function __construct()
    {
        $this->repo     = new AttendanceRepository();
        $this->notifier = new NotificationService();
    }

    // ─── Cron-triggered (no auth, secret guard, no email) ────────────────────

    public function runCron(): void
    {
        $secret = $_GET['secret'] ?? '';
        if (!defined('CRON_SECRET') || $secret !== CRON_SECRET) {
            errorResponse('Forbidden', 403);
        }

        $today        = todayIST();
        $autoPunchOut = AUTO_PUNCH_OUT_TIME;

        if (currentTimeIST() < $autoPunchOut) {
            jsonResponse(['message' => 'Too early — auto punch-out time not reached yet']);
        }

        $rows    = $this->repo->getUnpunchedOut($today);
        $updated = 0;

        foreach ($rows as $row) {
            $hours = calculateWorkingHours($row['punch_in'], $autoPunchOut);
            $this->repo->autoPunchOut($row['id'], $autoPunchOut, $hours);
            $updated++;
        }

        jsonResponse([
            'message'        => "Auto punch-out complete. $updated employee(s) punched out.",
            'punch_out_time' => $autoPunchOut,
            'date'           => $today,
        ]);
    }

    // ─── HR-panel triggered (auth-guarded, appends notes, sends emails) ───────

    /**
     * @return array{success:bool, updated:int, punch_out_time:string, date:string}
     */
    public function triggerForHR(string $date): array
    {
        $todayIST     = todayIST();
        $autoPunchOut = AUTO_PUNCH_OUT_TIME;

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            jsonResponse(['success' => false, 'message' => 'Invalid date format'], 400);
            exit;
        }

        if ($date === $todayIST) {
            if (currentTimeIST() < $autoPunchOut) {
                jsonResponse(['success' => false, 'message' => 'Auto punch-out time not reached yet']);
                exit;
            }
        } elseif ($date > $todayIST) {
            jsonResponse(['success' => false, 'message' => 'Cannot auto punch-out for a future date'], 400);
            exit;
        }

        $rows    = $this->repo->getUnpunchedOutWithUsers($date);
        $updated = 0;

        foreach ($rows as $row) {
            $hours = calculateWorkingHours($row['punch_in'], $autoPunchOut);
            $this->repo->autoPunchOutWithNotes($row['id'], $autoPunchOut, $hours);
            $updated++;

            try {
                sendMissedPunchOutWarningEmail(
                    $row['email'],
                    $row['first_name'],
                    $row['last_name'],
                    $row['employee_id'] ?? '',
                    $date,
                    $row['punch_in'],
                    $autoPunchOut
                );
            } catch (\Throwable $e) {
                error_log('Auto punch-out warning email failed for user ' . $row['user_id'] . ': ' . $e->getMessage());
            }
        }

        return [
            'success'        => true,
            'updated'        => $updated,
            'punch_out_time' => $autoPunchOut,
            'date'           => $date,
        ];
    }
}
