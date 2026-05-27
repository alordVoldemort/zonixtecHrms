<?php
/**
 * Email Utility for Zonixtec HRMS
 * Uses PHPMailer SMTP — Hostinger mail() is disabled.
 */

class Mailer {
    private string $fromEmail  = 'hr@zonixtec.com';
    private string $fromName   = 'Zonixtec HR';
    private string $smtpHost   = 'smtp.hostinger.com';
    private string $smtpUser   = 'hr@zonixtec.com';
    private string $smtpPass   = 'Anjali@4542';
    private int    $smtpPort   = 465;

    /**
     * Send email via PHPMailer SMTP with optional attachment.
     */
    private function sendEmail(string $to, string $subject, string $htmlBody, string $attachmentPath = '', string $attachmentName = ''): array
    {
        // PHPMailer is loaded via vendor/autoload.php (required in index.php)
        if (!class_exists('PHPMailer\\PHPMailer\\PHPMailer')) {
            error_log('[Mailer] PHPMailer class not found.');
            return ['success' => false, 'message' => 'PHPMailer not available'];
        }

        $mail = new PHPMailer\PHPMailer\PHPMailer(true);
        try {
            $mail->isSMTP();
            $mail->Host       = $this->smtpHost;
            $mail->SMTPAuth   = true;
            $mail->Username   = $this->smtpUser;
            $mail->Password   = $this->smtpPass;
            $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
            $mail->Port       = $this->smtpPort;
            $mail->SMTPDebug  = 2;
            $mail->Debugoutput = 'error_log';

            $mail->setFrom($this->fromEmail, $this->fromName);
            $mail->addAddress($to);

            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body    = $htmlBody;
            $mail->AltBody = strip_tags($htmlBody);

            if ($attachmentPath && file_exists($attachmentPath)) {
                $mail->addAttachment($attachmentPath, $attachmentName ?: basename($attachmentPath));
            }

            $mail->send();

            if (function_exists('logEmailToDB')) {
                logEmailToDB($to, $subject, $htmlBody, true, 'salary_slip');
            }
            return ['success' => true, 'message' => 'Email sent successfully'];
        } catch (Exception $e) {
            error_log('[Mailer] SMTP Error: ' . $mail->ErrorInfo);
            error_log('[Mailer] Exception: ' . $e->getMessage());
            if (function_exists('logEmailToDB')) {
                logEmailToDB($to, $subject, $htmlBody, false, 'salary_slip', $mail->ErrorInfo);
            }
            return ['success' => false, 'message' => 'Email error: ' . $mail->ErrorInfo];
        }
    }
}