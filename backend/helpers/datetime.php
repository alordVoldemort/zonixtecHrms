<?php
/**
 * Date/Time Helper Functions
 * 
 * All calculations use IST (Asia/Kolkata)
 */

/**
 * Get current IST datetime
 * 
 * @param string $format Date format
 * @return string Formatted datetime
 */
function nowIST(string $format = 'Y-m-d H:i:s'): string
{
    return (new DateTime('now', new DateTimeZone('Asia/Kolkata')))->format($format);
}

/**
 * Get current IST date
 * 
 * @return string Date in Y-m-d format
 */
function todayIST(): string
{
    return nowIST('Y-m-d');
}

/**
 * Get current IST time
 * 
 * @return string Time in H:i:s format
 */
function currentTimeIST(): string
{
    return nowIST('H:i:s');
}

/**
 * Create DateTime object in IST
 * 
 * @param string $datetime Date/time string
 * @return DateTime
 */
function dateTimeIST(string $datetime): DateTime
{
    return new DateTime($datetime, new DateTimeZone('Asia/Kolkata'));
}

/**
 * Check if current time is before cutoff
 * 
 * @param string $cutoffTime Cutoff time in H:i:s format
 * @return bool
 */
function isBeforeCutoff(string $cutoffTime): bool
{
    $now = dateTimeIST(currentTimeIST());
    $cutoff = dateTimeIST($cutoffTime);
    
    return $now <= $cutoff;
}

/**
 * Check if punch time qualifies for full day
 * 
 * @param string $punchTime Punch time in H:i:s format
 * @return bool
 */
function isFullDayPunch(string $punchTime): bool
{
    $punch = dateTimeIST($punchTime);
    $cutoff = dateTimeIST(PUNCH_FULL_DAY_CUTOFF);
    
    return $punch <= $cutoff;
}

/**
 * Check if punch time qualifies for half day
 * 
 * @param string $punchTime Punch time in H:i:s format
 * @return bool
 */
function isHalfDayPunch(string $punchTime): bool
{
    $punch = dateTimeIST($punchTime);
    $fullDayCutoff = dateTimeIST(PUNCH_FULL_DAY_CUTOFF);
    $halfDayCutoff = dateTimeIST(PUNCH_HALF_DAY_CUTOFF);
    
    return $punch > $fullDayCutoff && $punch <= $halfDayCutoff;
}

/**
 * Check if punch is disabled (after half day cutoff)
 * 
 * @return bool
 */
function isPunchDisabled(): bool
{
    return !isBeforeCutoff(PUNCH_HALF_DAY_CUTOFF);
}

/**
 * Calculate working hours between two times
 * 
 * @param string $startTime Start time in H:i:s format
 * @param string $endTime End time in H:i:s format
 * @return float Hours worked
 */
function calculateWorkingHours(string $startTime, string $endTime): float
{
    $start = dateTimeIST($startTime);
    $end = dateTimeIST($endTime);
    
    $diff = $start->diff($end);
    
    return $diff->h + ($diff->i / 60);
}

/**
 * Get month start and end dates
 * 
 * @param int|null $month Month number (1-12)
 * @param int|null $year Year
 * @return array [start, end]
 */
function getMonthRange(?int $month = null, ?int $year = null): array
{
    $month = $month ?? (int) nowIST('n');
    $year = $year ?? (int) nowIST('Y');
    
    $start = dateTimeIST("$year-$month-01");
    $end = clone $start;
    $end->modify('last day of this month');
    
    return [
        'start' => $start->format('Y-m-d'),
        'end' => $end->format('Y-m-d')
    ];
}

/**
 * Get working days in a month (excluding weekends)
 * 
 * @param int|null $month Month number
 * @param int|null $year Year
 * @return int Number of working days
 */
function getWorkingDaysInMonth(?int $month = null, ?int $year = null): int
{
    $range = getMonthRange($month, $year);
    $start = dateTimeIST($range['start']);
    $end = dateTimeIST($range['end']);
    
    $workingDays = 0;
    $current = clone $start;
    
    while ($current <= $end) {
        $dayOfWeek = $current->format('N');
        // 6 = Saturday, 7 = Sunday
        if ($dayOfWeek < 6) {
            $workingDays++;
        }
        $current->modify('+1 day');
    }
    
    return $workingDays;
}

/**
 * Calculate leave days between two dates
 * 
 * @param string $startDate Start date
 * @param string $endDate End date
 * @param bool $excludeWeekends Exclude weekends from count
 * @return float Number of days
 */
function calculateLeaveDays(string $startDate, string $endDate, bool $excludeWeekends = true): float
{
    $start = dateTimeIST($startDate);
    $end = dateTimeIST($endDate);
    
    if ($start > $end) {
        return 0;
    }
    
    $days = 0;
    $current = clone $start;
    
    while ($current <= $end) {
        if ($excludeWeekends) {
            $dayOfWeek = $current->format('N');
            if ($dayOfWeek < 6) {
                $days++;
            }
        } else {
            $days++;
        }
        $current->modify('+1 day');
    }
    
    return $days;
}

/**
 * Check if date is a weekend
 * 
 * @param string $date Date to check
 * @return bool
 */
function isWeekend(string $date): bool
{
    $dayOfWeek = dateTimeIST($date)->format('N');
    return $dayOfWeek >= 6; // Saturday or Sunday
}

/**
 * Check if date is a holiday
 * 
 * @param string $date Date to check
 * @return bool
 */
function isHoliday(string $date): bool
{
    $pdo = getDbConnection();
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM holidays WHERE date = ? AND is_active = 1');
    $stmt->execute([$date]);
    
    return $stmt->fetchColumn() > 0;
}

/**
 * Format date for display
 * 
 * @param string $date Date to format
 * @param string $format Output format
 * @return string Formatted date
 */
function formatDate(string $date, string $format = 'd M Y'): string
{
    return dateTimeIST($date)->format($format);
}

/**
 * Format time for display
 * 
 * @param string $time Time to format
 * @param string $format Output format
 * @return string Formatted time
 */
function formatTime(string $time, string $format = 'h:i A'): string
{
    return dateTimeIST($time)->format($format);
}
