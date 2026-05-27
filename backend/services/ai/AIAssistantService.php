<?php

class AIAssistantService
{
    private AIAssistantRepository $repo;

    public function __construct()
    {
        $this->repo = new AIAssistantRepository();
    }

    // -------------------------------------------------------------------------
    // Submit report
    // -------------------------------------------------------------------------

    public function submitReport(array $user, array $data): array
    {
        $data['progress_percentage'] = $this->autoCalculateProgress($data, $user['id']);
        $sentiment                   = $this->analyzeSentiment($data['report_text']);
        $productivityScore           = $this->calculateProductivityScore($data);
        $suggestions                 = $this->generateSuggestions($data);
        $sessionId                   = $this->generateSessionId();

        $reportId = $this->repo->insertReport($user['id'], $data, $sentiment, $productivityScore, $suggestions);

        if (!empty($data['has_issue']) && !empty($data['issue_description'])) {
            $this->repo->createIssueFromReport($user['id'], $data, $reportId);
        }

        $this->repo->logConversation($user['id'], $sessionId, 'employee_response', $data['report_text'],
            'report_request', $data['task_id'] ?? null, null, $reportId);

        $botResponse = $this->generateBotResponse($data, $sentiment, $productivityScore);

        $this->repo->logConversation($user['id'], $sessionId, 'bot_response', $botResponse,
            'report_request', $data['task_id'] ?? null, null, $reportId);

        return [
            'report_id'          => $reportId,
            'bot_response'       => $botResponse,
            'sentiment'          => $sentiment,
            'productivity_score' => $productivityScore,
            'suggestions'        => $suggestions,
        ];
    }

    // -------------------------------------------------------------------------
    // Report issue
    // -------------------------------------------------------------------------

    public function reportIssue(array $user, array $data): array
    {
        $task = $this->repo->getTaskById((int) $data['task_id']);
        if (!$task) return ['error' => 'Task not found', 'status' => 404];

        $timeExt           = $this->calculateTimeExtension($data['severity']);
        $similarIssues     = $this->repo->findSimilarIssues($data['issue_description']);
        $solution          = $this->generateSolution($similarIssues);
        $estimatedResTime  = $this->estimateResolutionTime($data['severity'], $data['issue_type']);

        $originalDeadline  = $task['due_date'] ?? null;
        $extendedDeadline  = $originalDeadline
            ? date('Y-m-d H:i:s', strtotime($originalDeadline . " +$timeExt minutes"))
            : null;

        $issueId = $this->repo->insertIssue(
            $user['id'], $data, $task, $timeExt,
            $originalDeadline, $extendedDeadline,
            $solution, $similarIssues, $estimatedResTime
        );

        if ($extendedDeadline && $originalDeadline) {
            $this->repo->extendTaskDeadline((int) $data['task_id'], $extendedDeadline);
        }

        $sessionId = $this->generateSessionId();

        $this->repo->logConversation($user['id'], $sessionId, 'employee_response',
            $data['issue_description'], 'issue_inquiry', $data['task_id'], $issueId, null);

        $hoursExt      = round($timeExt / 60, 1);
        $hoursEstimate = round($estimatedResTime / 60, 1);
        $botResponse   = "I understand you're facing a **{$data['severity']}** issue. I've automatically extended your deadline by **{$hoursExt} hours**.\n\n";

        if ($solution) $botResponse .= "**Suggested Solution:**\n$solution\n\n";
        if (!empty($similarIssues)) {
            $botResponse .= 'I found ' . count($similarIssues) . " similar past issues that were resolved. Would you like to see how they were solved?\n\n";
        }
        $botResponse .= "Please keep me updated on your progress. I'll check back with you in {$hoursEstimate} hours.";

        $this->repo->logConversation($user['id'], $sessionId, 'bot_response',
            $botResponse, 'issue_inquiry', $data['task_id'], $issueId, null);

        if (!empty($user['reporting_to'])) {
            $message = "{$user['first_name']} {$user['last_name']} reported a {$data['severity']} issue: {$data['issue_title']}";
            $this->repo->notifyManager((int) $user['reporting_to'], $message, $issueId);
        }

        return [
            'issue_id'                  => $issueId,
            'time_extension_minutes'    => $timeExt,
            'new_deadline'              => $extendedDeadline,
            'bot_response'              => $botResponse,
            'estimated_resolution_time' => $estimatedResTime,
            'similar_issues_count'      => count($similarIssues),
        ];
    }

    // -------------------------------------------------------------------------
    // Resolve issue
    // -------------------------------------------------------------------------

    public function resolveIssue(array $user, array $data): array
    {
        $issue = $this->repo->getIssueForUser((int) $data['issue_id'], $user['id']);
        if (!$issue) return ['error' => 'Issue not found or unauthorized', 'status' => 404];

        $this->repo->resolveIssue((int) $data['issue_id'], $user['id'], $data);

        $sessionId    = $this->generateSessionId();
        $resolvedAt   = time();
        $reportedAt   = strtotime($issue['reported_at'] ?? 'now');
        $timeSpent    = $resolvedAt - $reportedAt;
        $hoursSpent   = round($timeSpent / 3600, 2);
        $hoursEst     = round(($issue['ai_estimated_resolution_time'] ?? 0) / 60, 2);

        $this->repo->logConversation($user['id'], $sessionId, 'employee_response',
            $data['resolution_description'], 'resolution_inquiry', $issue['task_id'], (int) $data['issue_id'], null);

        $botResponse = "Great job resolving the issue!\n\n";
        $botResponse .= "**Time Spent:** $hoursSpent hours\n";
        $botResponse .= "**Original Estimate:** $hoursEst hours\n\n";
        if ($hoursSpent <= $hoursEst) $botResponse .= "You resolved this faster than expected! Excellent work!\n\n";
        $botResponse .= "Your solution has been documented and will help other team members facing similar issues. Keep up the great work!";

        $this->repo->logConversation($user['id'], $sessionId, 'bot_response',
            $botResponse, 'resolution_inquiry', $issue['task_id'], (int) $data['issue_id'], null);

        $this->repo->createInsight($user['id'], 'achievement', 'Issue Resolved Successfully', $botResponse);

        return ['time_spent_hours' => $hoursSpent, 'bot_response' => $botResponse];
    }

    // -------------------------------------------------------------------------
    // Read-only getters
    // -------------------------------------------------------------------------

    public function getConversations(int $userId, int $limit, ?string $sessionId): array
    {
        return $this->repo->getConversations($userId, $limit, $sessionId);
    }

    public function getMyIssues(int $userId, string $status): array
    {
        return $this->repo->getMyIssues($userId, $status);
    }

    public function getInsights(int $userId): array
    {
        return $this->repo->getInsights($userId);
    }

    public function markInsightRead(int $id, int $userId): void
    {
        $this->repo->markInsightRead($id, $userId);
    }

    public function getReportsOverview(string $date): array
    {
        return $this->repo->getReportsOverview($date);
    }

    public function getAllIssues(): array
    {
        return $this->repo->getAllIssues();
    }

    // -------------------------------------------------------------------------
    // AI task generation
    // -------------------------------------------------------------------------

    public function generateProjectTasksAI(array $user, array $data): array
    {
        $teamMembers = $this->repo->getAvailableTeamMembers();

        $formattedTeam = array_map(fn($m) => [
            'id'         => $m['id'],
            'name'       => $m['name'],
            'role'       => $m['role'],
            'department' => $m['department'] ?? 'General',
            'skills'     => $m['skills']     ?? 'General Development',
            'experience' => '2-5',
            'workload'   => round($m['workload_percentage'] ?? 50),
        ], $teamMembers);

        require_once __DIR__ . '/../../utils/OpenAIHelper.php';
        require_once __DIR__ . '/../../utils/RuleBasedTaskGenerator.php';

        $projectData = [
            'name'             => $data['project_name'],
            'description'      => $data['project_description'],
            'start_date'       => $data['start_date'],
            'end_date'         => $data['end_date'] ?? date('Y-m-d', strtotime('+30 days')),
            'priority'         => $data['priority'] ?? 'medium',
            'estimated_hours'  => $data['estimated_hours'] ?? 100,
        ];

        $aiHelper = new OpenAIHelper();
        $result   = $aiHelper->generateProjectTasks($projectData, $formattedTeam);
        $method   = 'AI';

        if (!$result['success']) {
            $ruleGen = new RuleBasedTaskGenerator();
            $result  = $ruleGen->generateProjectTasks($projectData, $formattedTeam);
            $method  = 'Smart Rules';
        }

        if (!$result['success']) {
            return ['error' => 'Failed to generate tasks. Please try again.', 'status' => 500];
        }

        $priorityMap = ['critical' => 'high', 'high' => 'high', 'medium' => 'medium', 'low' => 'low'];
        $savedTasks  = [];
        $projectId   = (int) $data['project_id'];

        foreach ($result['tasks'] as $task) {
            $assignedTo = null;
            if (isset($task['assigned_to'])) {
                if (is_numeric($task['assigned_to'])) {
                    $assignedTo = (int) $task['assigned_to'];
                } else {
                    foreach ($formattedTeam as $m) {
                        if (stripos($m['name'], $task['assigned_to']) !== false) {
                            $assignedTo = $m['id'];
                            break;
                        }
                    }
                }
            }

            $task['priority'] = $priorityMap[$task['priority'] ?? 'medium'] ?? 'medium';
            $taskId            = $this->repo->insertGeneratedTask($projectId, $task, $assignedTo, $user['id']);

            $assignedName = $task['assigned_name'] ?? 'Unassigned';
            if ($assignedTo && !isset($task['assigned_name'])) {
                foreach ($formattedTeam as $m) {
                    if ($m['id'] == $assignedTo) { $assignedName = $m['name']; break; }
                }
            }

            $savedTasks[] = [
                'id'          => $taskId,
                'title'       => $task['title'],
                'assigned_to' => $assignedName,
                'priority'    => $task['priority'],
                'due_date'    => $task['due_date'] ?? null,
            ];
        }

        return [
            'generated_tasks'  => $result['tasks'],
            'saved_tasks'      => $savedTasks,
            'assignments'      => $result['assignments'],
            'timeline'         => $result['timeline'],
            'recommendations'  => $result['recommendations'],
            'generation_method' => $method,
            'count'            => count($savedTasks),
        ];
    }

    // -------------------------------------------------------------------------
    // Private computation helpers
    // -------------------------------------------------------------------------

    private function autoCalculateProgress(array $data, int $userId): float
    {
        if (empty($data['task_id'])) {
            return match($data['current_status']) {
                'completed' => 100.0, 'working' => 50.0,
                'stuck', 'blocked' => 25.0, default => 0.0,
            };
        }

        $task = $this->repo->getTaskWithTimeStats((int) $data['task_id'], $userId);
        if (!$task) return 0.0;

        $status = $data['current_status'];
        if ($status === 'completed') return 100.0;
        if ($status === 'idle')      return 0.0;

        $prev = $this->repo->getPreviousReport($userId, (int) $data['task_id']);

        if ($status === 'stuck' || $status === 'blocked') {
            return $prev ? max(0, (float) $prev['progress_percentage'] - 2) : 15.0;
        }

        // status === 'working'
        $estimatedHours = (float) ($task['estimated_hours'] ?? 8);
        $hoursSpent     = (float) ($task['total_hours_spent'] ?? 0);

        if ($estimatedHours > 0) {
            $timeProgress = min(90, ($hoursSpent / $estimatedHours) * 100);
            return $prev ? min(90, max((float) $prev['progress_percentage'], $timeProgress) + 5) : $timeProgress;
        }

        return $prev ? min(90, (float) $prev['progress_percentage'] + 10) : 25.0;
    }

    private function analyzeSentiment(string $text): string
    {
        $text     = strtolower($text);
        $negative = ['stuck', 'blocked', 'frustrated', 'difficult', 'hard', 'problem', 'issue', 'cant', 'unable', 'confused', 'struggling'];
        $positive = ['completed', 'finished', 'done', 'success', 'solved', 'resolved', 'good', 'great', 'excellent', 'progress'];
        $nCount   = count(array_filter($negative, fn($w) => str_contains($text, $w)));
        $pCount   = count(array_filter($positive, fn($w) => str_contains($text, $w)));

        if ($nCount > 2 && $nCount > $pCount) return 'frustrated';
        if ($nCount > $pCount) return 'negative';
        if ($pCount > $nCount) return 'positive';
        return 'neutral';
    }

    private function calculateProductivityScore(array $data): float
    {
        $score = 50.0;
        $score += match($data['current_status']) {
            'completed' => 30, 'working' => 10, 'stuck' => -20, 'blocked' => -15, default => 0,
        };
        if (isset($data['progress_percentage'])) $score += ($data['progress_percentage'] / 100) * 20;
        if (!empty($data['has_issue'])) $score -= 10;
        return max(0, min(100, $score));
    }

    private function generateSuggestions(array $data): string
    {
        $suggestions = [];
        if ($data['current_status'] === 'stuck' || !empty($data['has_issue'])) {
            $suggestions[] = 'Consider reaching out to your team lead for guidance';
            $suggestions[] = 'Review similar completed tasks for reference';
            $suggestions[] = 'Take a short break to approach the problem with fresh perspective';
        }
        if (isset($data['progress_percentage']) && $data['progress_percentage'] < 30) {
            $suggestions[] = 'Break down the task into smaller sub-tasks';
            $suggestions[] = 'Set mini-deadlines for each sub-task';
        }
        if ($data['current_status'] === 'working' && empty($suggestions)) {
            $suggestions[] = 'Keep up the good work!';
            $suggestions[] = 'Remember to take regular breaks';
        }
        return implode('; ', $suggestions);
    }

    private function generateBotResponse(array $data, string $sentiment, float $productivityScore): string
    {
        $response = match($sentiment) {
            'positive'                        => 'Great to hear things are going well! ',
            'negative', 'frustrated'          => "I understand you're facing challenges. ",
            default                           => '',
        };

        $response .= match($data['current_status']) {
            'completed' => 'Congratulations on completing this task!',
            'working'   => "Keep up the momentum! You're making good progress.",
            'stuck'     => "Don't worry, we're here to help. Have you tried reaching out to your team lead?",
            default     => '',
        };

        if ($productivityScore < 40) {
            $response .= "\n\nI notice your productivity might need a boost. Consider taking a short break or asking for help.";
        }

        return $response;
    }

    private function calculateTimeExtension(string $severity): int
    {
        return match($severity) { 'low' => 30, 'medium' => 120, 'high' => 240, 'critical' => 480, default => 60 };
    }

    private function generateSolution(array $similarIssues): ?string
    {
        if (empty($similarIssues)) {
            return 'No similar past issues found. I recommend documenting your solution process for future reference.';
        }
        $solution = "Based on similar past issues:\n\n";
        foreach ($similarIssues as $issue) {
            $solution .= '• ' . ($issue['resolution_description'] ?? 'Check issue #' . $issue['id']) . "\n";
        }
        return $solution;
    }

    private function estimateResolutionTime(string $severity, string $type): int
    {
        $base = ['technical' => 120, 'resource' => 60, 'clarification' => 30, 'dependency' => 180, 'personal' => 45, 'other' => 90];
        $mult = ['low' => 0.5, 'medium' => 1, 'high' => 1.5, 'critical' => 2];
        return (int) (($base[$type] ?? 90) * ($mult[$severity] ?? 1));
    }

    private function generateSessionId(): string
    {
        return 'session_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4));
    }
}
