<?php

// Route registry
$routes = [
    // Auth Routes
    'POST /api/auth/login' => 'AuthController@login',
    'POST /api/auth/verify-otp' => 'AuthController@verifyOtp',
    'POST /api/auth/verify-device' => 'AuthController@verifyDevice',
    'POST /api/auth/resend-otp' => 'AuthController@resendOtp',
    'POST /api/auth/logout' => 'AuthController@logout',
    'POST /api/auth/heartbeat' => 'AuthController@heartbeat',
    'POST /api/auth/offline' => 'AuthController@offline',
    'GET /api/auth/me' => 'AuthController@me',
    'POST /api/auth/refresh' => 'AuthController@refresh',
    'POST /api/auth/forgot-password' => 'AuthController@forgotPassword',
    'POST /api/auth/reset-password' => 'AuthController@resetPassword',
    'POST /api/auth/admin/reset-device' => 'AuthController@adminResetDevice',
    'GET /api/auth/admin/devices' => 'AuthController@adminDevices',
    'GET /api/auth/admin/login-logs' => 'AuthController@adminLoginLogs',
    
    // Attendance Routes
    'GET /api/attendance/punch-state' => 'AttendanceController@getPunchState',
    'POST /api/attendance/punch-in' => 'AttendanceController@punchIn',
    'POST /api/attendance/punch-out' => 'AttendanceController@punchOut',
    'GET /api/attendance/today' => 'AttendanceController@today',
    'GET /api/attendance/history' => 'AttendanceController@history',
    'GET /api/attendance/monthly' => 'AttendanceController@monthly',
    'GET /api/attendance/stats' => 'AttendanceController@stats',
    'GET /api/attendance/overview' => 'AttendanceController@overview',
    'GET /api/attendance/all-employees' => 'AttendanceController@allEmployeesAttendance',
    'GET /api/attendance/monthly-all-employees' => 'AttendanceController@monthlyAllEmployees',
    'GET /api/attendance/employee-monthly' => 'AttendanceController@employeeMonthly',
    'GET /api/attendance/team' => 'AttendanceController@teamAttendance',
    'POST /api/attendance/regularize' => 'AttendanceController@regularize',
    'GET /api/attendance/auto-punch-out' => 'AttendanceController@autoPunchOutAll',
    'POST /api/attendance/trigger-auto-punch-out' => 'AttendanceController@triggerAutoPunchOut',
    'GET /api/attendance/regularization-requests' => 'AttendanceController@regularizationRequests',
    'PUT /api/attendance/regularization/{id}/approve' => 'AttendanceController@approveRegularization',
    'PUT /api/attendance/regularization/{id}/reject' => 'AttendanceController@rejectRegularization',

    // Attendance Request Routes (Missed Punch + Half-Day)
    'GET /api/attendance-requests/my' => 'AttendanceRequestController@myRequests',
    'POST /api/attendance-requests/missed-punch' => 'AttendanceRequestController@submitMissedPunch',
    'POST /api/attendance-requests/half-day' => 'AttendanceRequestController@submitHalfDay',
    'GET /api/attendance-requests' => 'AttendanceRequestController@allRequests',
    'PUT /api/attendance-requests/{id}/approve' => 'AttendanceRequestController@approve',
    'PUT /api/attendance-requests/{id}/reject' => 'AttendanceRequestController@reject',
    'DELETE /api/attendance-requests/{id}' => 'AttendanceRequestController@cancel',
    
    // Leave Routes - IMPORTANT: Specific routes must come BEFORE dynamic {id} routes
    'GET /api/leave/balance' => 'LeaveController@balance',
    'POST /api/leave/apply' => 'LeaveController@apply',
    'GET /api/leave/history' => 'LeaveController@history',
    'GET /api/leave/all' => 'LeaveController@all',
    'GET /api/leave/pending' => 'LeaveController@pending',
    'GET /api/leave/team' => 'LeaveController@teamLeaves',
    'GET /api/leave/calendar' => 'LeaveController@calendar',
    'POST /api/leave/recalculate' => 'LeaveController@recalculate',
    'GET /api/leave/{id}' => 'LeaveController@show',
    'DELETE /api/leave/{id}' => 'LeaveController@cancel',
    'PUT /api/leave/{id}/approve' => 'LeaveController@approve',
    'PUT /api/leave/{id}/reject' => 'LeaveController@reject',
    
    // Task Routes - Specific routes before dynamic {id} routes
    'GET /api/tasks' => 'TaskController@index',
    'POST /api/tasks' => 'TaskController@create',
    'GET /api/tasks/assigned' => 'TaskController@assigned',
    'GET /api/tasks/created' => 'TaskController@created',
    'GET /api/tasks/stats' => 'TaskController@stats',
    'GET /api/tasks/{id}' => 'TaskController@show',
    'PUT /api/tasks/{id}' => 'TaskController@update',
    'DELETE /api/tasks/{id}' => 'TaskController@delete',
    'PUT /api/tasks/{id}/status' => 'TaskController@updateStatus',
    'POST /api/tasks/{id}/comment' => 'TaskController@addComment',
    
    // Payroll Routes
    'GET /api/payroll' => 'PayrollController@list',
    'GET /api/payroll/current' => 'PayrollController@current',
    'GET /api/payroll/history' => 'PayrollController@history',
    'GET /api/payroll/{id}' => 'PayrollController@show',
    'GET /api/payroll/{id}/download' => 'PayrollController@download',
    'POST /api/payroll/generate' => 'PayrollController@generate',
    'PUT /api/payroll/{id}' => 'PayrollController@update',
    'POST /api/payroll/bulk-generate' => 'PayrollController@bulkGenerate',
    'POST /api/payroll/{id}/send' => 'PayrollController@send',
    'POST /api/payroll/bulk-send' => 'PayrollController@bulkSend',

    // Intern Payroll Routes
    'GET /api/intern-payroll/list'        => 'InternPayrollController@list',
    'POST /api/intern-payroll/generate'   => 'InternPayrollController@generate',
    'POST /api/intern-payroll/{id}/send'  => 'InternPayrollController@send',
    'PUT /api/intern-payroll/{id}'        => 'InternPayrollController@update',
    'DELETE /api/intern-payroll/{id}'     => 'InternPayrollController@delete',

    // Document Routes
    'GET /api/documents' => 'DocumentController@index',
    'GET /api/documents/my-documents' => 'DocumentController@myDocuments',
    'GET /api/documents/company' => 'DocumentController@companyDocuments',
    'GET /api/documents/policies' => 'DocumentController@policies',
    'GET /api/documents/with-read-status' => 'DocumentController@getDocumentsWithReadStatus',
    'GET /api/documents/employees-overview' => 'DocumentController@getEmployeesDocumentOverview',
    'GET /api/documents/employees-personal-overview' => 'DocumentController@getEmployeesPersonalDocsOverview',
    'POST /api/documents' => 'DocumentController@upload',
    'POST /api/documents/upload' => 'DocumentController@upload',
    'POST /api/documents/policy/upload' => 'DocumentController@uploadPolicy',
    'POST /api/documents/employee/upload' => 'DocumentController@uploadEmployeeDocument',
    'POST /api/documents/{id}/mark-read' => 'DocumentController@markAsRead',
    'GET /api/documents/{id}/read-stats' => 'DocumentController@getReadStats',
    'GET /api/documents/{id}/view' => 'DocumentController@view',
    'GET /api/documents/{id}' => 'DocumentController@show',
    'GET /api/documents/{id}/download' => 'DocumentController@download',
    'DELETE /api/documents/{id}' => 'DocumentController@delete',
    'GET /api/documents/employee/{id}' => 'DocumentController@employeeDocuments',
    'GET /api/documents/employee/{id}/hr-issued' => 'DocumentController@getHRDocumentsForEmployee',
    'GET /api/documents/employee/{id}/personal' => 'DocumentController@getPersonalDocsForEmployee',
    
    // Help/Ticket Routes - Specific routes before dynamic {id} routes
    'GET /api/tickets' => 'HelpController@index',
    'POST /api/tickets' => 'HelpController@create',
    'GET /api/tickets/stats' => 'HelpController@stats',
    'GET /api/tickets/{id}' => 'HelpController@show',
    'PUT /api/tickets/{id}' => 'HelpController@update',
    'POST /api/tickets/{id}/reply' => 'HelpController@reply',
    'PUT /api/tickets/{id}/close' => 'HelpController@close',
    'PUT /api/tickets/{id}/assign' => 'HelpController@assign',
    
    // Employee/User Routes - Specific routes before dynamic {id} routes
    'GET /api/employees' => 'EmployeeController@index',
    'POST /api/employees' => 'EmployeeController@create',
    'GET /api/employees/team' => 'EmployeeController@team',
    'GET /api/employees/hierarchy' => 'EmployeeController@hierarchy',
    'POST /api/employees/salary' => 'EmployeeController@setSalary',
    'GET /api/employees/{id}' => 'EmployeeController@show',
    'PUT /api/employees/{id}' => 'EmployeeController@update',
    'DELETE /api/employees/{id}' => 'EmployeeController@delete',
    'PUT /api/employees/{id}/status' => 'EmployeeController@updateStatus',
    'PUT /api/employees/{id}/role' => 'EmployeeController@updateRole',
    
    // Profile Routes
    'GET /api/profile' => 'ProfileController@show',
    'PUT /api/profile' => 'ProfileController@update',
    'POST /api/profile/photo' => 'ProfileController@updatePhoto',
    'PUT /api/profile/password' => 'ProfileController@updatePassword',
    'GET /api/profile/devices' => 'ProfileController@devices',
    'DELETE /api/profile/devices/{id}' => 'ProfileController@removeDevice',
    
    // Notification Routes - Specific routes before dynamic {id} routes
    'GET /api/notifications' => 'NotificationController@index',
    'PUT /api/notifications/read-all' => 'NotificationController@markAllRead',
    'PUT /api/notifications/{id}/read' => 'NotificationController@markRead',
    'DELETE /api/notifications/{id}' => 'NotificationController@delete',
    
    // Employee Info Form Routes
    'GET /api/employee-info'       => 'EmployeeInfoController@show',
    'PUT /api/employee-info'       => 'EmployeeInfoController@save',
    'GET /api/employee-info/all'   => 'EmployeeInfoController@all',
    'GET /api/employee-info/{id}'  => 'EmployeeInfoController@showById',

    // Holiday Routes
    'GET /api/holidays' => 'HolidayController@index',
    'POST /api/holidays' => 'HolidayController@create',
    'PUT /api/holidays/{id}' => 'HolidayController@update',
    'DELETE /api/holidays/{id}' => 'HolidayController@delete',
    
    // Department Routes
    'GET /api/departments' => 'DepartmentController@index',
    'POST /api/departments' => 'DepartmentController@create',
    'PUT /api/departments/{id}' => 'DepartmentController@update',
    'DELETE /api/departments/{id}' => 'DepartmentController@delete',
    
    // Reports Routes (Admin)
    'GET /api/reports/attendance' => 'ReportController@attendance',
    'GET /api/reports/attendance-trend' => 'ReportController@attendanceTrend',
    'GET /api/reports/task-trend' => 'ReportController@taskTrend',
    'GET /api/reports/tasks' => 'ReportController@tasks',
    'GET /api/reports/dept-stats' => 'ReportController@deptStats',
    'GET /api/reports/leave'  => 'ReportController@leave',
    'GET /api/reports/leaves' => 'ReportController@leave',
    'GET /api/reports/payroll' => 'ReportController@payroll',
    'GET /api/reports/employees' => 'ReportController@employees',
    'GET /api/reports/export' => 'ReportController@export',
    
    // Announcement Routes - Specific routes before dynamic {id} routes
    'GET /api/announcements' => 'AnnouncementController@getAll',
    'GET /api/announcements/management' => 'AnnouncementController@getAllForManagement',
    'POST /api/announcements' => 'AnnouncementController@create',
    'GET /api/announcements/{id}' => 'AnnouncementController@getOne',
    'PUT /api/announcements/{id}' => 'AnnouncementController@update',
    'DELETE /api/announcements/{id}' => 'AnnouncementController@delete',
    'POST /api/announcements/{id}/like' => 'AnnouncementController@toggleLike',
    'POST /api/announcements/{id}/comments' => 'AnnouncementController@addComment',
    'DELETE /api/announcements/{id}/comments/{commentId}' => 'AnnouncementController@deleteComment',
    'POST /api/announcements/{id}/comments/{commentId}/like' => 'AnnouncementController@toggleCommentLike',
    
    // Settings Routes (Admin)
    'GET /api/settings' => 'SettingsController@index',
    'PUT /api/settings' => 'SettingsController@update',
    'GET /api/settings/audit-logs' => 'SettingsController@auditLogs',
    'GET /api/admin/stats' => 'SettingsController@adminStats',

    // Email Center Routes (Super Admin)
    'GET /api/admin/email/accounts'      => 'EmailController@listAccounts',
    'GET /api/admin/email/folders'       => 'EmailController@listFolders',
    'GET /api/admin/email/sent'          => 'EmailController@listSent',
    'GET /api/admin/email/sent/{id}'     => 'EmailController@getSent',
    'GET /api/admin/email/inbox'         => 'EmailController@listInbox',
    'GET /api/admin/email/inbox/{uid}'   => 'EmailController@getInboxEmail',
    
    // Chat/Messaging Routes
    'GET /api/chat/conversations' => 'ChatController@getConversations',
    'POST /api/chat/conversations' => 'ChatController@createConversation',
    'GET /api/chat/conversations/{id}/messages' => 'ChatController@getMessages',
    'DELETE /api/chat/conversations/{id}' => 'ChatController@deleteConversation',
    'POST /api/chat/messages' => 'ChatController@sendMessage',
    'GET /api/chat/users/search' => 'ChatController@searchUsers',
    'GET /api/chat/unread-count' => 'ChatController@getUnreadCount',
    'PUT /api/chat/conversations/{id}/read' => 'ChatController@markAsRead',
    'GET /api/chat/presence' => 'ChatController@getPresence',
    
    // Call Routes - DISABLED for now
    // 'POST /api/calls/initiate' => 'CallController@initiateCall',
    // 'GET /api/calls/incoming' => 'CallController@checkIncomingCall',
    // 'GET /api/calls/{id}/status' => 'CallController@getCallStatus',
    // 'PUT /api/calls/{id}/accept' => 'CallController@acceptCall',
    // 'PUT /api/calls/{id}/reject' => 'CallController@rejectCall',
    // 'PUT /api/calls/{id}/end' => 'CallController@endCall',
    // 'GET /api/calls/history' => 'CallController@getCallHistory',
    
    // Project Routes
    'GET /api/projects' => 'ProjectController@index',
    'POST /api/projects' => 'ProjectController@create',
    'GET /api/projects/stats' => 'ProjectController@stats',
    'POST /api/projects/{id}/auto-assign-team' => 'ProjectController@autoAssignTeam',
    'POST /api/projects/{id}/auto-schedule' => 'ProjectController@autoScheduleTasks',
    'GET /api/projects/{id}/schedule' => 'ProjectController@getProjectSchedule',
    'GET /api/projects/{id}' => 'ProjectController@show',
    'PUT /api/projects/{id}' => 'ProjectController@update',
    'DELETE /api/projects/{id}' => 'ProjectController@delete',
    'GET /api/projects/{id}/tasks' => 'ProjectController@tasks',
    'GET /api/projects/{id}/progress' => 'ProjectController@memberProgress',
    'POST /api/projects/{id}/members' => 'ProjectController@addMember',
    'DELETE /api/projects/{id}/members/{userId}' => 'ProjectController@removeMember',
    'POST /api/projects/{id}/milestones' => 'ProjectController@addMilestone',
    'PUT /api/projects/{id}/milestones/{milestoneId}' => 'ProjectController@updateMilestone',
    
    // AI Assistant Routes
    'POST /api/ai/report' => 'AIAssistantController@submitReport',
    'POST /api/ai/issue' => 'AIAssistantController@reportIssue',
    'POST /api/ai/issue/resolve' => 'AIAssistantController@resolveIssue',
    'GET /api/ai/conversations' => 'AIAssistantController@getConversations',
    'GET /api/ai/issues' => 'AIAssistantController@getMyIssues',
    'GET /api/ai/insights' => 'AIAssistantController@getInsights',
    'PUT /api/ai/insights/{id}/read' => 'AIAssistantController@markInsightRead',
    'GET /api/ai/reports/overview' => 'AIAssistantController@getReportsOverview',
    'GET /api/ai/issues/all' => 'AIAssistantController@getAllIssues',
    'POST /api/ai/generate-tasks' => 'AIAssistantController@generateProjectTasksAI',
    
    // Employee Progress Routes
    'GET /api/employee-progress' => 'ProjectController@employeeProgress',
    'GET /api/employee-progress/{id}' => 'ProjectController@employeeDetail',
    
    // Task Time Tracking Routes
    'POST /api/tasks/{id}/timer/start' => 'TaskController@startTimer',
    'POST /api/tasks/{id}/timer/stop' => 'TaskController@stopTimer',
    'POST /api/tasks/{id}/time-entry' => 'TaskController@addTimeEntry',
    'GET /api/tasks/{id}/time-logs' => 'TaskController@getTimeLogs',
    'GET /api/tasks/{id}/activity' => 'TaskController@getActivityLog',
    'GET /api/tasks/active-timer' => 'TaskController@activeTimer',

    // Recruitment Routes
    'GET /api/recruitment/stats' => 'RecruitmentController@stats',
    'GET /api/recruitment/candidates' => 'RecruitmentController@list',
    'POST /api/recruitment/candidates' => 'RecruitmentController@create',
    'GET /api/recruitment/candidates/{id}' => 'RecruitmentController@get',
    'PUT /api/recruitment/candidates/{id}' => 'RecruitmentController@update',
    'DELETE /api/recruitment/candidates/{id}' => 'RecruitmentController@delete',
    'POST /api/recruitment/candidates/{id}/documents' => 'RecruitmentController@uploadDocument',
    'DELETE /api/recruitment/documents/{id}' => 'RecruitmentController@deleteDocument',
    'GET /api/recruitment/employees' => 'RecruitmentController@employees',
    'GET /api/recruitment/employees/{id}/documents' => 'RecruitmentController@employeeDocuments',
];

/**
 * Route the request to the appropriate controller
 * 
 * @param string $method HTTP method
 * @param string $uri Request URI
 */
function routeRequest(string $method, string $uri): void
{
    global $routes;
    
    // Remove query string
    $uri = strtok($uri, '?');
    
    // Try to find matching route
    foreach ($routes as $pattern => $handler) {
        [$routeMethod, $routePath] = explode(' ', $pattern, 2);
        
        if ($method !== $routeMethod) {
            continue;
        }
        
        // Convert route pattern to regex
        $regex = preg_replace('/\{[a-zA-Z]+\}/', '([^/]+)', $routePath);
        $regex = '#^' . $regex . '$#';
        
        if (preg_match($regex, $uri, $matches)) {
            array_shift($matches); // Remove full match
            
            // Parse handler
            [$controllerName, $action] = explode('@', $handler);
            
            // Load and instantiate controller
            $controllerFile = __DIR__ . '/../controllers/' . $controllerName . '.php';
            
            if (!file_exists($controllerFile)) {
                errorResponse('Controller not found', 500);
            }

            // all helpers, repositories, and services are pre-loaded by index.php
            
            require_once $controllerFile;
            
            if (!class_exists($controllerName)) {
                errorResponse('Controller class not found', 500);
            }
            
            // Wrap construction + dispatch in a single try/catch so constructor
            // failures also produce a structured JSON error instead of falling
            // through to set_exception_handler.
            try {
                $controller = new $controllerName();

                if (!method_exists($controller, $action)) {
                    errorResponse('Action not found', 500);
                }

                // dispatch() wraps the action in try/catch inside BaseController.
                // If the controller doesn't extend BaseController, fall back to
                // direct call_user_func_array for resilience during partial deploys.
                if (method_exists($controller, 'dispatch')) {
                    $controller->dispatch($action, $matches);
                } else {
                    call_user_func_array([$controller, $action], $matches);
                }
            } catch (\Throwable $e) {
                $id = substr(md5(uniqid('', true)), 0, 8);
                error_log('[Router:fallback] ' . $controllerName . '@' . $action . ' [ref:' . $id . ']: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
                errorResponse('Internal server error [ref:' . $id . ']', 500);
            }
            return;
        }
    }

    // No route found
    errorResponse('Route not found', 404);
}

