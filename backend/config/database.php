<?php
/**
 * Database Configuration
 * 
 * Uses MySQL/MariaDB for data storage
 */

define('DB_HOST', 'localhost');
define('DB_NAME', 'u627961759_zonixtec_hrms');
define('DB_USER', 'u627961759_zonixtechrms');
define('DB_PASS', 'Zonixtec@4542');
define('DB_CHARSET', 'utf8mb4');

/**
 * Get database connection
 * 
 * @return PDO
 */
function getDbConnection(): PDO
{
    static $pdo = null;
    
    if ($pdo === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ];
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
            
            // Try to set MySQL session timezone to match PHP timezone (IST = +05:30)
            // This may fail on some servers without timezone tables, so we wrap in try-catch
            try {
                $pdo->exec("SET time_zone = '+05:30'");
            } catch (PDOException $tzError) {
                // Timezone setting failed - log but continue
                // The application will handle timezone differences in PHP
                error_log("Could not set MySQL timezone: " . $tzError->getMessage());
            }
        } catch (PDOException $e) {
            jsonResponse(['error' => 'Database connection failed'], 500);
            exit();
        }
    }
    
    return $pdo;
}
