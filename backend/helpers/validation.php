<?php
/**
 * Validation Helper Functions
 */

/**
 * Validate request data
 * 
 * @param array $data Input data
 * @param array $rules Validation rules
 * @return array Validated data
 */
function validate(array $data, array $rules): array
{
    $errors = [];
    $validated = [];
    
    foreach ($rules as $field => $fieldRules) {
        $fieldRules = is_array($fieldRules) ? $fieldRules : explode('|', $fieldRules);
        $value = $data[$field] ?? null;
        if (is_string($value)) {
            $value = trim($value);
        }
        
        // Check if field is nullable and empty - skip other validations
        $isNullable = in_array('nullable', $fieldRules);
        if ($isNullable && ($value === null || $value === '')) {
            continue; // Skip this field entirely
        }
        
        foreach ($fieldRules as $rule) {
            // Skip nullable rule itself
            if ($rule === 'nullable') {
                continue;
            }
            
            $params = [];
            
            if (strpos($rule, ':') !== false) {
                [$rule, $paramStr] = explode(':', $rule, 2);
                $params = explode(',', $paramStr);
            }
            
            $result = validateRule($field, $value, $rule, $params, $data);
            
            if ($result !== true) {
                $errors[$field][] = $result;
            }
        }
        
        if (!isset($errors[$field]) && $value !== null && $value !== '') {
            $validated[$field] = $value;
        }
    }
    
    if (!empty($errors)) {
        validationError($errors);
    }
    
    return $validated;
}

/**
 * Validate a single rule
 * 
 * @param string $field Field name
 * @param mixed $value Field value
 * @param string $rule Rule name
 * @param array $params Rule parameters
 * @param array $data All input data
 * @return bool|string True if valid, error message if not
 */
function validateRule(string $field, $value, string $rule, array $params, array $data)
{
    $fieldLabel = ucfirst(str_replace('_', ' ', $field));
    
    switch ($rule) {
        case 'required':
            if ($value === null || $value === '') {
                return "$fieldLabel is required";
            }
            break;
            
        case 'email':
            if ($value !== null && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
                return "$fieldLabel must be a valid email";
            }
            break;
            
        case 'min':
            $min = (int) $params[0];
            // Always check string length first (phone numbers are strings that look numeric)
            if (is_string($value)) {
                if (strlen($value) < $min) {
                    return "$fieldLabel must be at least $min characters";
                }
            } elseif (is_numeric($value) && $value < $min) {
                return "$fieldLabel must be at least $min";
            }
            break;
            
        case 'max':
            $max = (int) $params[0];
            // Always check string length first (phone numbers are strings that look numeric)
            if (is_string($value)) {
                if (strlen($value) > $max) {
                    return "$fieldLabel must not exceed $max characters";
                }
            } elseif (is_numeric($value) && $value > $max) {
                return "$fieldLabel must not exceed $max";
            }
            break;
            
        case 'in':
            if ($value !== null && !in_array($value, $params)) {
                return "$fieldLabel must be one of: " . implode(', ', $params);
            }
            break;
            
        case 'date':
            if ($value !== null) {
                $date = DateTime::createFromFormat('Y-m-d', $value);
                if (!$date || $date->format('Y-m-d') !== $value) {
                    return "$fieldLabel must be a valid date (YYYY-MM-DD)";
                }
            }
            break;
            
        case 'datetime':
            if ($value !== null) {
                $date = DateTime::createFromFormat('Y-m-d H:i:s', $value);
                if (!$date) {
                    return "$fieldLabel must be a valid datetime";
                }
            }
            break;
            
        case 'numeric':
            if ($value !== null && !is_numeric($value)) {
                return "$fieldLabel must be numeric";
            }
            break;
            
        case 'integer':
            if ($value !== null && filter_var($value, FILTER_VALIDATE_INT) === false) {
                return "$fieldLabel must be an integer";
            }
            break;
            
        case 'boolean':
            if ($value !== null && !is_bool($value) && !in_array($value, [0, 1, '0', '1', true, false], true)) {
                return "$fieldLabel must be a boolean";
            }
            break;
            
        case 'array':
            if ($value !== null && !is_array($value)) {
                return "$fieldLabel must be an array";
            }
            break;
            
        case 'confirmed':
            $confirmField = $field . '_confirmation';
            if ($value !== ($data[$confirmField] ?? null)) {
                return "$fieldLabel confirmation does not match";
            }
            break;

        case 'strong_password':
            if ($value !== null) {
                if (strlen($value) < 8) {
                    return "$fieldLabel must be at least 8 characters";
                }
                if (!preg_match('/[A-Z]/', $value)) {
                    return "$fieldLabel must contain at least one uppercase letter";
                }
                if (!preg_match('/[a-z]/', $value)) {
                    return "$fieldLabel must contain at least one lowercase letter";
                }
                if (!preg_match('/[0-9]/', $value)) {
                    return "$fieldLabel must contain at least one number";
                }
                if (!preg_match('/[^A-Za-z0-9]/', $value)) {
                    return "$fieldLabel must contain at least one special character";
                }
            }
            break;

        case 'unique':
            if ($value !== null && count($params) >= 2) {
                $table = $params[0];
                $column = $params[1];
                $exceptId = $params[2] ?? null;

                static $uniqueAllowedTables  = ['users', 'departments', 'projects', 'tasks'];
                static $uniqueAllowedColumns = ['id', 'email', 'employee_id', 'name', 'code'];
                if (!in_array($table, $uniqueAllowedTables, true) || !in_array($column, $uniqueAllowedColumns, true)) {
                    error_log("[Security] Blocked disallowed identifier in unique rule: $table.$column");
                    return "$fieldLabel already exists";
                }

                $pdo = getDbConnection();
                $sql = "SELECT COUNT(*) FROM $table WHERE $column = ?";
                $bindings = [$value];
                
                if ($exceptId) {
                    $sql .= " AND id != ?";
                    $bindings[] = $exceptId;
                }
                
                $stmt = $pdo->prepare($sql);
                $stmt->execute($bindings);
                
                if ($stmt->fetchColumn() > 0) {
                    return "$fieldLabel already exists";
                }
            }
            break;
            
        case 'exists':
            if ($value !== null && count($params) >= 2) {
                $table = $params[0];
                $column = $params[1];

                static $existsAllowedTables  = ['users', 'departments', 'projects', 'tasks'];
                static $existsAllowedColumns = ['id', 'email', 'employee_id', 'name', 'code'];
                if (!in_array($table, $existsAllowedTables, true) || !in_array($column, $existsAllowedColumns, true)) {
                    error_log("[Security] Blocked disallowed identifier in exists rule: $table.$column");
                    return "$fieldLabel is invalid";
                }

                $pdo = getDbConnection();
                $stmt = $pdo->prepare("SELECT COUNT(*) FROM $table WHERE $column = ?");
                $stmt->execute([$value]);
                
                if ($stmt->fetchColumn() == 0) {
                    return "$fieldLabel does not exist";
                }
            }
            break;
            
        case 'after':
            if ($value !== null && isset($data[$params[0]])) {
                $afterDate = new DateTime($data[$params[0]]);
                $currentDate = new DateTime($value);
                if ($currentDate <= $afterDate) {
                    return "$fieldLabel must be after " . $params[0];
                }
            }
            break;
            
        case 'after_or_equal':
            if ($value !== null && isset($data[$params[0]])) {
                $afterDate = new DateTime($data[$params[0]]);
                $currentDate = new DateTime($value);
                if ($currentDate < $afterDate) {
                    return "$fieldLabel must be after or equal to " . $params[0];
                }
            }
            break;
    }
    
    return true;
}

/**
 * Get request input
 * 
 * @param string|null $key Specific key to get
 * @param mixed $default Default value if key not found
 * @return mixed
 */
function input(?string $key = null, $default = null)
{
    static $input = null;
    
    if ($input === null) {
        $contentType = $_SERVER['CONTENT_TYPE'] ?? $_SERVER['HTTP_CONTENT_TYPE'] ?? '';
        
        // Always start with GET/POST query params as the base
        $base = array_merge($_GET, $_POST);

        // Check for JSON content type (case-insensitive)
        if (stripos($contentType, 'application/json') !== false) {
            $rawInput = file_get_contents('php://input');
            $jsonData = !empty($rawInput) ? json_decode($rawInput, true) : null;
            // JSON body values take priority over query-string params
            $input = is_array($jsonData) ? array_merge($base, $jsonData) : $base;
        } else {
            // Try to parse as JSON anyway if raw input looks like JSON
            $rawInput = file_get_contents('php://input');
            if (!empty($rawInput) && ($rawInput[0] === '{' || $rawInput[0] === '[')) {
                $jsonData = json_decode($rawInput, true);
                $input = is_array($jsonData) ? array_merge($base, $jsonData) : $base;
            } else {
                $input = $base;
            }
        }
        
        // Ensure input is always an array
        if (!is_array($input)) {
            $input = [];
        }

        // Strip null bytes from all string inputs (null-byte injection prevention)
        array_walk_recursive($input, function (&$val) {
            if (is_string($val)) {
                $val = str_replace("\0", '', $val);
            }
        });
    }
    
    if ($key === null) {
        return $input;
    }
    
    return $input[$key] ?? $default;
}

/**
 * Sanitize input string
 * 
 * @param string $value Value to sanitize
 * @return string Sanitized value
 */
function sanitize(string $value): string
{
    return htmlspecialchars(trim($value), ENT_QUOTES, 'UTF-8');
}
