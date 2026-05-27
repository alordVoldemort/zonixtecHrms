<?php
/**
 * Rule-Based Task Generator
 * Fallback task generator when AI is not configured
 * Generates standard project tasks based on project type and size
 */

class RuleBasedTaskGenerator
{
    /**
     * Generate project tasks using rule-based logic
     * 
     * @param array $projectData Project details
     * @param array $teamMembers Available team members with skills
     * @return array Generated task breakdown and assignments
     */
    public function generateProjectTasks(array $projectData, array $teamMembers): array
    {
        $tasks = [];
        $assignments = [];
        
        // Extract project details
        $projectName = $projectData['name'];
        $description = strtolower($projectData['description']);
        $startDate = new DateTime($projectData['start_date']);
        $endDate = new DateTime($projectData['end_date'] ?? date('Y-m-d', strtotime('+30 days')));
        $priority = $projectData['priority'] ?? 'medium';
        $estimatedHours = $projectData['estimated_hours'] ?? 100;
        
        // Calculate total days
        $totalDays = $startDate->diff($endDate)->days;
        
        // Detect project type from description
        $projectType = $this->detectProjectType($description);
        
        // Generate tasks based on project type
        $taskTemplates = $this->getTaskTemplates($projectType);
        
        // Calculate task duration and spacing
        $tasksCount = count($taskTemplates);
        $daysPerTask = max(1, floor($totalDays / $tasksCount));
        
        // Sort team members by workload (least busy first)
        usort($teamMembers, function($a, $b) {
            return ($a['workload'] ?? 50) - ($b['workload'] ?? 50);
        });
        
        $currentDate = clone $startDate;
        $taskIndex = 1;
        
        foreach ($taskTemplates as $template) {
            $dueDate = clone $currentDate;
            $dueDate->modify("+{$daysPerTask} days");
            
            // Don't exceed project end date
            if ($dueDate > $endDate) {
                $dueDate = clone $endDate;
            }
            
            // Assign to team member based on skills and workload
            $assignedMember = $this->assignTask($template, $teamMembers);
            
            $task = [
                'title' => str_replace('{project}', $projectName, $template['title']),
                'description' => str_replace('{project}', $projectName, $template['description']),
                'priority' => $this->calculateTaskPriority($template, $priority),
                'estimated_hours' => $this->calculateTaskHours($template, $estimatedHours, $tasksCount),
                'due_date' => $dueDate->format('Y-m-d'),
                'assigned_to' => $assignedMember['id'] ?? null,
                'assigned_name' => $assignedMember['name'] ?? 'Unassigned',
                'phase' => $template['phase'],
                'order' => $taskIndex
            ];
            
            $tasks[] = $task;
            
            if ($assignedMember) {
                $assignments[] = [
                    'user_id' => $assignedMember['id'],
                    'name' => $assignedMember['name'],
                    'role' => $assignedMember['role'],
                    'task_count' => 1
                ];
                
                // Increase this member's workload for next assignment
                foreach ($teamMembers as &$member) {
                    if ($member['id'] === $assignedMember['id']) {
                        $member['workload'] = ($member['workload'] ?? 0) + 10;
                        break;
                    }
                }
            }
            
            $currentDate = clone $dueDate;
            $taskIndex++;
        }
        
        // Generate timeline
        $timeline = $this->generateTimeline($tasks, $startDate, $endDate);
        
        // Generate recommendations
        $recommendations = $this->generateRecommendations($projectData, $teamMembers, $tasks);
        
        return [
            'success' => true,
            'tasks' => $tasks,
            'assignments' => $this->consolidateAssignments($assignments),
            'timeline' => $timeline,
            'recommendations' => $recommendations
        ];
    }
    
    /**
     * Detect project type from description
     */
    private function detectProjectType(string $description): string
    {
        $keywords = [
            'web' => [
                'website', 'web app', 'web application', 'frontend', 'backend', 'full stack',
                'react', 'vue', 'angular', 'next.js', 'laravel', 'php', 'node.js', 'express',
                'dashboard', 'admin panel', 'e-commerce', 'saas', 'cms', 'portal'
            ],
            'mobile' => [
                'mobile app', 'android', 'ios', 'flutter', 'react native', 'mobile',
                'smartphone', 'app store', 'play store', 'cross-platform', 'native app',
                'ionic', 'kotlin', 'swift', 'xamarin'
            ],
            'api' => [
                'api', 'rest api', 'restful', 'graphql', 'microservice', 'web service',
                'endpoint', 'json api', 'api gateway', 'backend service', 'api development',
                'rest', 'microservices', 'service oriented'
            ],
            'software' => [
                'software', 'desktop', 'desktop app', 'application', 'system', 'tool',
                'electron', 'tauri', '.net', 'wpf', 'java application', 'cli tool',
                'desktop application', 'cross platform desktop'
            ],
        ];
        
        // Count matches for each type
        $scores = [];
        foreach ($keywords as $type => $words) {
            $scores[$type] = 0;
            foreach ($words as $word) {
                if (stripos($description, $word) !== false) {
                    $scores[$type]++;
                }
            }
        }
        
        // Get type with highest score
        arsort($scores);
        $topType = array_key_first($scores);
        
        // Return type if it has at least one match, otherwise return 'general'
        return $scores[$topType] > 0 ? $topType : 'general';
    }
    
    /**
     * Get task templates based on project type
     */
    private function getTaskTemplates(string $projectType): array
    {
        $templates = [
            'web' => [
                // Phase 1: Setup & Planning
                ['title' => 'Development Environment Setup', 'description' => 'Setup Git repository, configure development tools (IDE, extensions), install dependencies, setup Docker/local server, configure environment variables (.env files)', 'phase' => 'Setup', 'complexity' => 'medium'],
                ['title' => 'Requirements Analysis & Technical Documentation', 'description' => 'Analyze functional/non-functional requirements, create technical specifications, define API contracts, create data flow diagrams, document architecture decisions', 'phase' => 'Planning', 'complexity' => 'medium'],
                ['title' => 'Database Schema Design', 'description' => 'Design database tables, define relationships (foreign keys), create ERD diagram, write migration scripts, setup indexes for performance, define constraints', 'phase' => 'Planning', 'complexity' => 'high'],
                
                // Phase 2: Backend Development
                ['title' => 'Backend Project Structure Setup', 'description' => 'Setup folder structure (MVC/Layered), configure routing, setup middleware, configure CORS, setup error handling, implement logging system', 'phase' => 'Backend', 'complexity' => 'medium'],
                ['title' => 'Database Connection & Models Setup', 'description' => 'Setup database connection (PDO/ORM), create models/entities, implement base repository pattern, setup database migrations, create seeders for test data', 'phase' => 'Backend', 'complexity' => 'high'],
                ['title' => 'Authentication System Implementation', 'description' => 'Implement JWT/session-based auth, create login/register endpoints, implement password hashing (bcrypt), setup refresh tokens, implement forgot password flow, add rate limiting', 'phase' => 'Backend', 'complexity' => 'high'],
                ['title' => 'Authorization & Role Management', 'description' => 'Implement RBAC (Role-Based Access Control), create permission middleware, setup user roles (admin/manager/employee), implement permission checking, create access control lists', 'phase' => 'Backend', 'complexity' => 'high'],
                ['title' => 'Core API Endpoints Development', 'description' => 'Create CRUD operations for main entities, implement RESTful API design, add input validation, implement filtering/sorting/pagination, write API documentation (Swagger/Postman)', 'phase' => 'Backend', 'complexity' => 'high'],
                ['title' => 'Business Logic Implementation', 'description' => 'Implement core business rules, create service layer, add data validation, implement calculations/algorithms, handle edge cases, add transaction management', 'phase' => 'Backend', 'complexity' => 'high'],
                ['title' => 'File Upload & Management', 'description' => 'Implement file upload (images/documents), add file validation (size/type), setup storage (local/cloud), create thumbnail generation, implement file download/delete', 'phase' => 'Backend', 'complexity' => 'medium'],
                
                // Phase 3: Frontend Development
                ['title' => 'Frontend Project Setup', 'description' => 'Setup React/Vue/Angular project, configure build tools (Vite/Webpack), setup routing, configure state management (Redux/Vuex), setup CSS framework (Tailwind/Bootstrap), setup linting (ESLint)', 'phase' => 'Frontend', 'complexity' => 'medium'],
                ['title' => 'UI Component Library Creation', 'description' => 'Create reusable components (Button, Input, Modal, Card, Table), implement responsive design, create layout components, setup theme/styling system, implement dark mode', 'phase' => 'Frontend', 'complexity' => 'high'],
                ['title' => 'API Integration & State Management', 'description' => 'Setup API service layer (Axios/Fetch), implement request/response interceptors, create API endpoints mapping, setup global state management, implement loading/error states', 'phase' => 'Frontend', 'complexity' => 'high'],
                ['title' => 'Authentication UI Implementation', 'description' => 'Create login/register pages, implement protected routes, add token storage (localStorage/cookies), handle auth state globally, implement auto-logout on token expiry', 'phase' => 'Frontend', 'complexity' => 'medium'],
                ['title' => 'Main Features UI Development', 'description' => 'Create dashboard/main pages, implement CRUD interfaces, add data tables with pagination, create forms with validation, implement search/filter UI, add modals/dialogs', 'phase' => 'Frontend', 'complexity' => 'high'],
                ['title' => 'Charts & Data Visualization', 'description' => 'Implement charts (Chart.js/Recharts), create analytics dashboard, add data export (CSV/PDF), implement real-time data updates, create reports UI', 'phase' => 'Frontend', 'complexity' => 'medium'],
                
                // Phase 4: Advanced Features
                ['title' => 'Real-time Features Implementation', 'description' => 'Setup WebSocket/Socket.io, implement real-time notifications, add live chat functionality, implement real-time data updates, handle connection states', 'phase' => 'Advanced', 'complexity' => 'high'],
                ['title' => 'Email Notification System', 'description' => 'Setup email service (PHPMailer/Nodemailer), create email templates, implement notification triggers, add email queue system, implement email logs', 'phase' => 'Advanced', 'complexity' => 'medium'],
                ['title' => 'Search & Filtering System', 'description' => 'Implement advanced search, add full-text search, create filter combinations, implement autocomplete, add search suggestions, optimize search queries', 'phase' => 'Advanced', 'complexity' => 'medium'],
                
                // Phase 5: Testing & Quality
                ['title' => 'API Testing & Documentation', 'description' => 'Write API unit tests, create integration tests, test error scenarios, document all endpoints, create Postman collection, test rate limiting', 'phase' => 'Testing', 'complexity' => 'high'],
                ['title' => 'Frontend Testing', 'description' => 'Setup testing framework (Jest/Vitest), write component tests, implement E2E tests (Cypress), test user flows, check responsive design on devices', 'phase' => 'Testing', 'complexity' => 'medium'],
                ['title' => 'Security Review & Hardening', 'description' => 'Check SQL injection prevention, implement XSS protection, add CSRF tokens, validate all inputs, check authentication flows, implement rate limiting, add security headers', 'phase' => 'Testing', 'complexity' => 'high'],
                ['title' => 'Performance Optimization', 'description' => 'Implement database query optimization, add caching (Redis/Memcached), optimize API response times, implement lazy loading, minify assets, add CDN for static files', 'phase' => 'Optimization', 'complexity' => 'medium'],
                
                // Phase 6: Deployment
                ['title' => 'Production Environment Setup', 'description' => 'Setup production server (VPS/Cloud), configure web server (Nginx/Apache), setup SSL certificates, configure database backup, setup monitoring, configure firewall', 'phase' => 'Deployment', 'complexity' => 'high'],
                ['title' => 'CI/CD Pipeline Setup', 'description' => 'Setup Git workflow (develop/staging/main), configure CI/CD (GitHub Actions/Jenkins), automate testing, setup automated deployment, configure rollback procedures', 'phase' => 'Deployment', 'complexity' => 'medium'],
                ['title' => 'Documentation & Handover', 'description' => 'Write developer documentation, create user manual, document API endpoints, create deployment guide, write troubleshooting guide, prepare training materials', 'phase' => 'Documentation', 'complexity' => 'low'],
            ],
            'mobile' => [
                // Setup & Planning
                ['title' => 'Mobile Development Environment Setup', 'description' => 'Install and configure Android Studio/Xcode, setup emulators/simulators, configure React Native/Flutter project, setup version control, install dependencies', 'phase' => 'Setup', 'complexity' => 'medium'],
                ['title' => 'App Architecture & Navigation Setup', 'description' => 'Design app architecture (MVVM/MVI), setup navigation (React Navigation/Navigator 2.0), configure state management (Provider/BLoC), setup routing, implement deep linking', 'phase' => 'Planning', 'complexity' => 'high'],
                ['title' => 'UI/UX Design Implementation', 'description' => 'Create design system, implement reusable widgets/components, setup theme (colors/typography), implement responsive layouts, create custom animations', 'phase' => 'Design', 'complexity' => 'high'],
                
                // Core Development
                ['title' => 'API Integration Layer', 'description' => 'Setup HTTP client (Dio/Retrofit), implement API service classes, create request/response models, handle network errors, implement retry logic, add request caching', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'Authentication & Session Management', 'description' => 'Implement login/signup screens, add biometric authentication, setup secure token storage, implement session management, add auto-refresh tokens, handle logout', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'Local Database Implementation', 'description' => 'Setup local database (SQLite/Realm/Hive), create data models, implement CRUD operations, add data migration, implement offline sync, create database helpers', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'Core Features Development', 'description' => 'Implement main app features, create screens/pages, add form validation, implement business logic, handle loading states, add error handling', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'Push Notifications Setup', 'description' => 'Configure Firebase Cloud Messaging (FCM), implement notification handling, add local notifications, create notification UI, handle notification clicks', 'phase' => 'Development', 'complexity' => 'medium'],
                ['title' => 'Media & File Handling', 'description' => 'Implement image picker, add camera integration, handle file uploads, implement image compression, add file preview, handle permissions', 'phase' => 'Development', 'complexity' => 'medium'],
                
                // Testing & Optimization
                ['title' => 'Device Testing & Bug Fixes', 'description' => 'Test on multiple devices/screen sizes, fix UI issues, test on different OS versions, check memory leaks, optimize performance, fix crashes', 'phase' => 'Testing', 'complexity' => 'high'],
                ['title' => 'App Performance Optimization', 'description' => 'Optimize app startup time, reduce bundle size, implement lazy loading, optimize images, add code splitting, improve scroll performance', 'phase' => 'Optimization', 'complexity' => 'medium'],
                
                // Deployment
                ['title' => 'App Store Preparation', 'description' => 'Create app icons/splash screens, prepare store listings, create screenshots, write app description, setup app signing, generate release builds', 'phase' => 'Deployment', 'complexity' => 'medium'],
                ['title' => 'Play Store & App Store Submission', 'description' => 'Submit to Google Play Store, submit to Apple App Store, handle review feedback, configure in-app updates, setup crash reporting (Sentry/Crashlytics)', 'phase' => 'Deployment', 'complexity' => 'low'],
            ],
            
            'software' => [
                ['title' => 'Desktop Application Setup', 'description' => 'Setup Electron/Tauri/.NET project, configure build tools, setup auto-update system, configure installers (MSI/DMG/AppImage)', 'phase' => 'Setup', 'complexity' => 'high'],
                ['title' => 'Core Application Logic', 'description' => 'Implement main business logic, create service layer, add data processing, implement file system operations, add settings management', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'User Interface Development', 'description' => 'Create desktop UI (React/Vue/WPF), implement menus/toolbars, add keyboard shortcuts, create system tray integration, implement drag-and-drop', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'System Integration', 'description' => 'Implement OS-specific features, add native notifications, integrate with system APIs, implement background services, add startup configuration', 'phase' => 'Development', 'complexity' => 'medium'],
                ['title' => 'Testing & Distribution', 'description' => 'Write automated tests, test cross-platform compatibility, create installers, setup auto-update, prepare release builds', 'phase' => 'Testing', 'complexity' => 'medium'],
            ],
            
            'api' => [
                ['title' => 'API Architecture Design', 'description' => 'Design RESTful/GraphQL API structure, define endpoints, create API documentation template, design request/response formats, plan versioning strategy', 'phase' => 'Planning', 'complexity' => 'high'],
                ['title' => 'Project & Database Setup', 'description' => 'Initialize Node.js/PHP/Python project, setup ORM (Prisma/Eloquent/SQLAlchemy), configure database, setup migration system, create seeders', 'phase' => 'Setup', 'complexity' => 'medium'],
                ['title' => 'Authentication & Security', 'description' => 'Implement JWT/OAuth2, add API key authentication, implement rate limiting, add IP whitelisting, setup CORS, add input sanitization', 'phase' => 'Backend', 'complexity' => 'high'],
                ['title' => 'Core API Endpoints', 'description' => 'Create CRUD endpoints for all resources, implement filtering/sorting/pagination, add search functionality, implement bulk operations', 'phase' => 'Backend', 'complexity' => 'high'],
                ['title' => 'Advanced Features', 'description' => 'Implement file upload endpoints, add batch processing, create webhooks, implement caching (Redis), add background jobs (queues)', 'phase' => 'Backend', 'complexity' => 'high'],
                ['title' => 'API Documentation & Testing', 'description' => 'Write OpenAPI/Swagger docs, create Postman collection, write integration tests, implement API versioning, add example responses', 'phase' => 'Testing', 'complexity' => 'medium'],
                ['title' => 'Monitoring & Deployment', 'description' => 'Setup API monitoring, add logging, implement error tracking (Sentry), configure load balancing, deploy to production, setup CI/CD', 'phase' => 'Deployment', 'complexity' => 'medium'],
            ],
            'general' => [
                // Use case: Any development project that doesn't fit specific categories
                ['title' => 'Project Planning & Technical Specification', 'description' => 'Define project scope, create technical requirements document, design system architecture, plan tech stack, estimate timeline/resources', 'phase' => 'Planning', 'complexity' => 'medium'],
                ['title' => 'Development Environment Setup', 'description' => 'Setup version control (Git), configure IDE, install dependencies, setup local development environment, configure linting/formatting tools', 'phase' => 'Setup', 'complexity' => 'low'],
                ['title' => 'Core Architecture Implementation', 'description' => 'Setup project structure, implement design patterns, create base classes/interfaces, setup dependency injection, configure logging', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'Main Features Development - Phase 1', 'description' => 'Implement primary features, create data models, add business logic, implement CRUD operations, add validation', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'Main Features Development - Phase 2', 'description' => 'Implement secondary features, add integrations, create utility functions, implement advanced functionality', 'phase' => 'Development', 'complexity' => 'high'],
                ['title' => 'Integration & Third-Party Services', 'description' => 'Integrate external APIs, setup payment gateways, add email service, implement cloud storage, configure analytics', 'phase' => 'Development', 'complexity' => 'medium'],
                ['title' => 'Testing & Quality Assurance', 'description' => 'Write unit tests, create integration tests, perform manual testing, fix bugs, check edge cases, validate all flows', 'phase' => 'Testing', 'complexity' => 'medium'],
                ['title' => 'Code Review & Optimization', 'description' => 'Perform code review, refactor code, optimize performance, remove unused code, improve code quality, add comments', 'phase' => 'Testing', 'complexity' => 'medium'],
                ['title' => 'Documentation & Deployment', 'description' => 'Write technical documentation, create README, document APIs, prepare deployment scripts, deploy to production, setup monitoring', 'phase' => 'Deployment', 'complexity' => 'medium'],
            ],
        ];
        
        return $templates[$projectType] ?? $templates['general'];
    }
    
    /**
     * Assign task to best suitable team member
     */
    private function assignTask(array $template, array $teamMembers): ?array
    {
        if (empty($teamMembers)) {
            return null;
        }
        
        // Find member with lowest workload
        $bestMember = $teamMembers[0];
        $lowestWorkload = $bestMember['workload'] ?? 0;
        
        foreach ($teamMembers as $member) {
            $currentWorkload = $member['workload'] ?? 0;
            if ($currentWorkload < $lowestWorkload) {
                $bestMember = $member;
                $lowestWorkload = $currentWorkload;
            }
        }
        
        return $bestMember;
    }
    
    /**
     * Calculate task priority
     */
    private function calculateTaskPriority(array $template, string $projectPriority): string
    {
        $phase = $template['phase'] ?? 'Development';
        $complexity = $template['complexity'] ?? 'medium';
        
        // Planning phase tasks are high priority
        if ($phase === 'Planning') {
            return 'high';
        }
        
        // High complexity tasks get higher priority
        if ($complexity === 'high') {
            return $projectPriority === 'critical' ? 'critical' : 'high';
        }
        
        return $projectPriority;
    }
    
    /**
     * Calculate task hours
     */
    private function calculateTaskHours(array $template, int $totalHours, int $tasksCount): int
    {
        $complexity = $template['complexity'] ?? 'medium';
        
        $baseHours = floor($totalHours / $tasksCount);
        
        $multipliers = [
            'low' => 0.7,
            'medium' => 1.0,
            'high' => 1.5,
        ];
        
        return max(4, round($baseHours * ($multipliers[$complexity] ?? 1.0)));
    }
    
    /**
     * Generate project timeline
     */
    private function generateTimeline(array $tasks, DateTime $startDate, DateTime $endDate): array
    {
        $phases = [];
        
        foreach ($tasks as $task) {
            $phase = $task['phase'];
            if (!isset($phases[$phase])) {
                $phases[$phase] = [
                    'name' => $phase,
                    'tasks' => 0,
                    'hours' => 0,
                    'start_date' => $task['due_date'],
                    'end_date' => $task['due_date']
                ];
            }
            
            $phases[$phase]['tasks']++;
            $phases[$phase]['hours'] += $task['estimated_hours'];
            
            if ($task['due_date'] < $phases[$phase]['start_date']) {
                $phases[$phase]['start_date'] = $task['due_date'];
            }
            if ($task['due_date'] > $phases[$phase]['end_date']) {
                $phases[$phase]['end_date'] = $task['due_date'];
            }
        }
        
        return array_values($phases);
    }
    
    /**
     * Generate recommendations
     */
    private function generateRecommendations(array $projectData, array $teamMembers, array $tasks): array
    {
        $recommendations = [];
        
        // Team size recommendation
        $taskCount = count($tasks);
        $teamSize = count($teamMembers);
        
        if ($teamSize === 0) {
            $recommendations[] = "⚠️ No team members assigned. Assign developers to start task execution.";
        } elseif ($teamSize < 2 && $taskCount > 8) {
            $recommendations[] = "👥 Consider adding more developers. {$taskCount} tasks for {$teamSize} developer(s) may cause delays.";
        } elseif ($teamSize > 5 && $taskCount < 10) {
            $recommendations[] = "✅ Good team size for this project scope. Ensure proper task distribution.";
        }
        
        // Timeline recommendation
        $totalHours = array_sum(array_column($tasks, 'estimated_hours'));
        $avgHoursPerDay = 6; // Assuming 6 productive coding hours per day
        $startDate = new DateTime($projectData['start_date']);
        $endDate = new DateTime($projectData['end_date'] ?? date('Y-m-d', strtotime('+30 days')));
        $availableDays = max(1, $startDate->diff($endDate)->days);
        $requiredDays = $teamSize > 0 ? ceil($totalHours / ($teamSize * $avgHoursPerDay)) : 999;
        
        if ($requiredDays > $availableDays * 1.2) {
            $recommendations[] = "⏰ Tight deadline! Estimated {$requiredDays} days needed but {$availableDays} days available. Consider extending timeline or adding developers.";
        } elseif ($requiredDays > $availableDays) {
            $recommendations[] = "⚠️ Timeline is achievable but requires focused work. Monitor progress daily.";
        } else {
            $recommendations[] = "✅ Timeline is realistic. Estimated completion: {$requiredDays} working days.";
        }
        
        // Workload distribution
        if ($teamSize > 0) {
            $tasksPerDev = $taskCount / $teamSize;
            if ($tasksPerDev > 10) {
                $recommendations[] = "📊 Heavy workload detected. Consider breaking down complex tasks into smaller subtasks.";
            } else {
                $recommendations[] = "📊 Balanced workload: ~" . round($tasksPerDev) . " tasks per developer.";
            }
        }
        
        // Priority-based recommendations
        if ($projectData['priority'] === 'critical') {
            $recommendations[] = "🔥 CRITICAL PRIORITY: Set up daily standups, use sprint planning, and monitor blockers immediately.";
            $recommendations[] = "🔥 Assign senior developers to high-complexity tasks. Set up automated testing early.";
        } elseif ($projectData['priority'] === 'high') {
            $recommendations[] = "⚡ High priority project: Implement agile methodology with 1-week sprints.";
        }
        
        // Developer-specific recommendations
        $recommendations[] = "💻 Setup: Ensure all developers have proper dev environment, access to repositories, and API keys.";
        $recommendations[] = "🔧 Best Practices: Use Git flow, code reviews, automated testing, and CI/CD pipelines.";
        $recommendations[] = "📝 Documentation: Maintain README, API docs, and inline code comments throughout development.";
        $recommendations[] = "🐛 Quality: Write unit tests for critical features. Aim for 70%+ code coverage.";
        $recommendations[] = "🚀 Deployment: Setup staging environment for testing before production releases.";
        
        // Project tracking
        $recommendations[] = "📊 Use AI Monitoring dashboard to track developer progress every 2 hours automatically.";
        $recommendations[] = "🤝 Daily Sync: Quick 15-min standups to discuss progress, blockers, and plans.";
        
        return $recommendations;
    }
    
    /**
     * Consolidate assignments
     */
    private function consolidateAssignments(array $assignments): array
    {
        $consolidated = [];
        
        foreach ($assignments as $assignment) {
            $userId = $assignment['user_id'];
            
            if (!isset($consolidated[$userId])) {
                $consolidated[$userId] = [
                    'user_id' => $userId,
                    'name' => $assignment['name'],
                    'role' => $assignment['role'],
                    'task_count' => 0
                ];
            }
            
            $consolidated[$userId]['task_count'] += $assignment['task_count'];
        }
        
        return array_values($consolidated);
    }
}
