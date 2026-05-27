<?php
// Simple autoloader for manually installed packages

spl_autoload_register(function ($class) {
    // Handle PHPMailer
    if (strpos($class, "PHPMailer\\PHPMailer\\") === 0) {
        $className = str_replace("PHPMailer\\PHPMailer\\", "", $class);
        $file = __DIR__ . "/phpmailer/phpmailer/src/" . $className . ".php";
        if (file_exists($file)) {
            require_once $file;
        }
    }
});

// Load TCPDF
$tcpdfPath = __DIR__ . "/tecnickcom/tcpdf/tcpdf.php";
if (file_exists($tcpdfPath)) {
    require_once $tcpdfPath;
}
