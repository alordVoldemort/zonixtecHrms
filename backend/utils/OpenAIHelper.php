<?php
/**
 * OpenAI Helper for AI-Powered Features
 * 
 * This helper can work with:
 * 1. OpenAI GPT API (paid)
 * 2. Open-source alternatives:
 *    - Ollama (local, free): https://ollama.ai/
 *    - LM Studio (local, free): https://lmstudio.ai/
 *    - Text Generation WebUI (local): https://github.com/oobabooga/text-generation-webui
 *    - OpenRouter (multiple models): https://openrouter.ai/
 */

class OpenAIHelper
{
    private string $apiKey;
    private string $apiEndpoint;
    private string $model;
    private bool $isLocalModel;
    
    public function __construct()
    {
        // Load from environment or config
        // For OpenAI: Set OPENAI_API_KEY in your environment
        // For Ollama: Set AI_API_ENDPOINT to http://localhost:11434/api/generate
        // For LM Studio: Set AI_API_ENDPOINT to http://localhost:1234/v1/chat/completions
        
        $this->apiKey = getenv('OPENAI_API_KEY') ?: '';
        $this->apiEndpoint = getenv('AI_API_ENDPOINT') ?: 'https://api.openai.com/v1/chat/completions';
        $this->model = getenv('AI_MODEL') ?: 'gpt-3.5-turbo';
        $this->isLocalModel = strpos($this->apiEndpoint, 'localhost') !== false;
    }
    
    /**
     * Generate project tasks and distribution plan using AI
     * 
     * @param array $projectData Project details
     * @param array $teamMembers Available team members with skills
     * @return array AI-generated task breakdown and assignments
     */
    public function generateProjectTasks(array $projectData, array $teamMembers): array
    {
        $prompt = $this->buildProjectTaskPrompt($projectData, $teamMembers);
        
        $response = $this->callAI($prompt, [
            'temperature' => 0.7,
            'max_tokens' => 2000,
            'response_format' => ['type' => 'json_object']
        ]);
        
        if ($response['success']) {
            $result = json_decode($response['content'], true);
            return [
                'success' => true,
                'tasks' => $result['tasks'] ?? [],
                'assignments' => $result['assignments'] ?? [],
                'timeline' => $result['timeline'] ?? [],
                'recommendations' => $result['recommendations'] ?? []
            ];
        }
        
        return [
            'success' => false,
            'error' => $response['error'] ?? 'Failed to generate tasks'
        ];
    }
    
    /**
     * Build prompt for project task generation
     */
    private function buildProjectTaskPrompt(array $projectData, array $teamMembers): string
    {
        $teamMembersList = '';
        foreach ($teamMembers as $member) {
            $teamMembersList .= sprintf(
                "- %s (%s): Skills: %s, Experience: %s years, Current workload: %s%%\n",
                $member['name'],
                $member['role'] ?? 'Developer',
                $member['skills'] ?? 'General',
                $member['experience'] ?? '2',
                $member['workload'] ?? '50'
            );
        }
        
        $prompt = <<<PROMPT
You are an expert project manager AI. Analyze the following project and generate a detailed task breakdown with assignments.

PROJECT DETAILS:
- Name: {$projectData['name']}
- Description: {$projectData['description']}
- Start Date: {$projectData['start_date']}
- End Date: {$projectData['end_date']}
- Priority: {$projectData['priority']}
- Estimated Hours: {$projectData['estimated_hours']} hours

AVAILABLE TEAM MEMBERS:
{$teamMembersList}

REQUIREMENTS:
1. Break down the project into specific, actionable tasks
2. Assign each task to the most suitable team member based on skills and workload
3. Estimate realistic completion time for each task
4. Add task dependencies where applicable
5. Prioritize tasks (high, medium, low)
6. Distribute workload evenly
7. Respect the project timeline

RETURN FORMAT (JSON):
{
  "tasks": [
    {
      "title": "Task title",
      "description": "Detailed description",
      "assigned_to": "Team Member Name",
      "priority": "high|medium|low",
      "estimated_hours": 8,
      "dependencies": ["Other task title"],
      "tags": ["frontend", "api"],
      "due_date": "YYYY-MM-DD"
    }
  ],
  "assignments": [
    {
      "member_name": "Team Member Name",
      "total_tasks": 5,
      "total_hours": 40,
      "workload_percentage": 75
    }
  ],
  "timeline": {
    "total_tasks": 20,
    "estimated_duration_days": 30,
    "milestones": ["Milestone 1", "Milestone 2"]
  },
  "recommendations": [
    "Recommendation 1",
    "Recommendation 2"
  ]
}

Generate the task breakdown now:
PROMPT;
        
        return $prompt;
    }
    
    /**
     * Call AI API (OpenAI, Ollama, or LM Studio)
     */
    private function callAI(string $prompt, array $options = []): array
    {
        try {
            // For Ollama (local, free)
            if ($this->isLocalModel && strpos($this->apiEndpoint, 'ollama') !== false) {
                return $this->callOllama($prompt, $options);
            }
            
            // For OpenAI or LM Studio (OpenAI-compatible)
            return $this->callOpenAI($prompt, $options);
            
        } catch (Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Call OpenAI API or OpenAI-compatible endpoints (LM Studio, etc.)
     */
    private function callOpenAI(string $prompt, array $options): array
    {
        if (empty($this->apiKey) && !$this->isLocalModel) {
            return [
                'success' => false,
                'error' => 'OpenAI API key not configured. Set OPENAI_API_KEY in environment.'
            ];
        }
        
        $headers = [
            'Content-Type: application/json'
        ];
        
        if (!$this->isLocalModel) {
            $headers[] = 'Authorization: Bearer ' . $this->apiKey;
        }
        
        $data = [
            'model' => $this->model,
            'messages' => [
                [
                    'role' => 'system',
                    'content' => 'You are an expert project manager AI that generates detailed task breakdowns in JSON format.'
                ],
                [
                    'role' => 'user',
                    'content' => $prompt
                ]
            ],
            'temperature' => $options['temperature'] ?? 0.7,
            'max_tokens' => $options['max_tokens'] ?? 2000
        ];
        
        // OpenAI supports response_format (GPT-4 Turbo and later)
        if (!$this->isLocalModel && isset($options['response_format'])) {
            $data['response_format'] = $options['response_format'];
        }
        
        $ch = curl_init($this->apiEndpoint);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_TIMEOUT, 60);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        if ($httpCode !== 200) {
            return [
                'success' => false,
                'error' => "API request failed with code $httpCode: $response"
            ];
        }
        
        $result = json_decode($response, true);
        
        if (!$result || !isset($result['choices'][0]['message']['content'])) {
            return [
                'success' => false,
                'error' => 'Invalid API response format'
            ];
        }
        
        return [
            'success' => true,
            'content' => $result['choices'][0]['message']['content']
        ];
    }
    
    /**
     * Call Ollama API (local, free alternative)
     */
    private function callOllama(string $prompt, array $options): array
    {
        $data = [
            'model' => $this->model ?: 'llama2',
            'prompt' => $prompt,
            'stream' => false,
            'options' => [
                'temperature' => $options['temperature'] ?? 0.7
            ]
        ];
        
        $ch = curl_init($this->apiEndpoint);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
        curl_setopt($ch, CURLOPT_TIMEOUT, 120);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        if ($httpCode !== 200) {
            return [
                'success' => false,
                'error' => "Ollama request failed with code $httpCode"
            ];
        }
        
        $result = json_decode($response, true);
        
        return [
            'success' => true,
            'content' => $result['response'] ?? ''
        ];
    }
    
    /**
     * Analyze employee report sentiment and provide feedback
     */
    public function analyzeReport(string $reportText, string $status): array
    {
        $prompt = "Analyze this employee progress report and provide:\n1. Sentiment (positive/neutral/negative/frustrated)\n2. Productivity score (0-100)\n3. Brief suggestion\n\nReport: \"$reportText\"\nStatus: $status\n\nReturn JSON: {\"sentiment\": \"...\", \"score\": 85, \"suggestion\": \"...\"}";
        
        $response = $this->callAI($prompt, ['temperature' => 0.5, 'max_tokens' => 200]);
        
        if ($response['success']) {
            return json_decode($response['content'], true) ?: [
                'sentiment' => 'neutral',
                'score' => 50,
                'suggestion' => 'Keep up the good work!'
            ];
        }
        
        return [
            'sentiment' => 'neutral',
            'score' => 50,
            'suggestion' => 'Keep up the good work!'
        ];
    }
}
