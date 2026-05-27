<?php
namespace PHPMailer\PHPMailer;

class PHPMailer {
    const ENCRYPTION_STARTTLS = "tls";
    const ENCRYPTION_SMTPS = "ssl";
    
    public $Host = "localhost";
    public $Port = 25;
    public $SMTPAuth = false;
    public $Username = "";
    public $Password = "";
    public $SMTPSecure = "";
    public $SMTPDebug = 0;
    public $Subject = "";
    public $Body = "";
    public $AltBody = "";
    public $From = "";
    public $FromName = "";
    public $ErrorInfo = "";
    
    private $to = [];
    private $attachments = [];
    private $isHTML = false;
    
    public function __construct($exceptions = null) {}
    
    public function isSMTP() {
        return true;
    }
    
    public function isHTML($isHTML = true) {
        $this->isHTML = $isHTML;
    }
    
    public function setFrom($address, $name = "") {
        $this->From = $address;
        $this->FromName = $name;
    }
    
    public function addAddress($address, $name = "") {
        $this->to[] = ["address" => $address, "name" => $name];
    }
    
    public function addAttachment($path, $name = "") {
        if (file_exists($path)) {
            $this->attachments[] = ["path" => $path, "name" => $name ?: basename($path)];
            return true;
        }
        return false;
    }
    
    public function send() {
        // Simple email sending using mail() function with MIME
        if (empty($this->to)) {
            $this->ErrorInfo = "No recipients specified";
            return false;
        }
        
        $to = $this->to[0]["address"];
        $headers = [];
        
        if (!empty($this->attachments)) {
            $boundary = md5(time());
            $headers[] = "MIME-Version: 1.0";
            $headers[] = "From: " . ($this->FromName ? $this->FromName . " <" . $this->From . ">" : $this->From);
            $headers[] = "Content-Type: multipart/mixed; boundary=\"$boundary\"";
            
            $message = "--$boundary\r\n";
            $message .= "Content-Type: " . ($this->isHTML ? "text/html" : "text/plain") . "; charset=UTF-8\r\n";
            $message .= "Content-Transfer-Encoding: 7bit\r\n\r\n";
            $message .= $this->Body . "\r\n\r\n";
            
            foreach ($this->attachments as $attachment) {
                if (file_exists($attachment["path"])) {
                    $fileContent = base64_encode(file_get_contents($attachment["path"]));
                    $message .= "--$boundary\r\n";
                    $message .= "Content-Type: application/pdf; name=\"" . $attachment["name"] . "\"\r\n";
                    $message .= "Content-Disposition: attachment; filename=\"" . $attachment["name"] . "\"\r\n";
                    $message .= "Content-Transfer-Encoding: base64\r\n\r\n";
                    $message .= chunk_split($fileContent) . "\r\n";
                }
            }
            
            $message .= "--$boundary--";
        } else {
            $headers = [
                "MIME-Version: 1.0",
                "Content-type: " . ($this->isHTML ? "text/html" : "text/plain") . "; charset=UTF-8",
                "From: " . ($this->FromName ? $this->FromName . " <" . $this->From . ">" : $this->From)
            ];
            $message = $this->Body;
        }
        
        // Try to send email
        $result = @mail($to, $this->Subject, $message, implode("\r\n", $headers));
        
        if (!$result) {
            $this->ErrorInfo = "Mail function failed";
        }
        
        return $result;
    }
}