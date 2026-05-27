<?php

class EmailService
{
    private EmailRepository $repo;

    public function __construct()
    {
        $this->repo = new EmailRepository();
    }

    // ─── Sent emails (DB) ─────────────────────────────────────────────────────

    public function listSent(array $filters, int $page, int $perPage): array
    {
        $conditions = [];
        $params     = [];

        if ($filters['user_id'] !== '')   { $conditions[] = 'el.user_id = ?';   $params[] = (int) $filters['user_id']; }
        if ($filters['type'] !== '')      { $conditions[] = 'el.email_type = ?'; $params[] = $filters['type']; }
        if ($filters['status'] !== '')    { $conditions[] = 'el.status = ?';     $params[] = $filters['status']; }
        if ($filters['date_from'] !== '') { $conditions[] = 'el.sent_at >= ?';   $params[] = $filters['date_from'] . ' 00:00:00'; }
        if ($filters['date_to'] !== '')   { $conditions[] = 'el.sent_at <= ?';   $params[] = $filters['date_to']   . ' 23:59:59'; }
        if ($filters['search'] !== '') {
            $conditions[] = '(el.to_email LIKE ? OR el.subject LIKE ? OR el.to_name LIKE ?)';
            $like = '%' . $filters['search'] . '%';
            array_push($params, $like, $like, $like);
        }

        $total  = $this->repo->count($conditions, $params);
        $offset = ($page - 1) * $perPage;
        $emails = $this->repo->list($conditions, $params, $perPage, $offset);

        return [
            'data' => $emails,
            'meta' => [
                'total'    => $total,
                'page'     => $page,
                'per_page' => $perPage,
                'pages'    => (int) ceil($total / max(1, $perPage)),
            ],
        ];
    }

    public function getSent(int $id): array
    {
        $email = $this->repo->find($id);
        if (!$email) {
            jsonResponse(['success' => false, 'message' => 'Email not found'], 404);
            exit;
        }
        return $email;
    }

    // ─── IMAP ─────────────────────────────────────────────────────────────────

    public function listAccounts(): array
    {
        return array_values(array_map(function ($key, $acc) {
            return ['key' => $key, 'label' => $acc['label'], 'email' => $acc['email']];
        }, array_keys(IMAP_ACCOUNTS), IMAP_ACCOUNTS));
    }

    public function listFolders(string $accountKey): array
    {
        if (!function_exists('imap_open')) {
            return ['imap_available' => false, 'data' => []];
        }

        $acc       = $this->resolveAccount($accountKey);
        $serverStr = $this->serverStr($acc);
        $conn      = @imap_open($serverStr . 'INBOX', $acc['username'], $acc['password']);

        if (!$conn) {
            return [
                'imap_available' => true,
                'success'        => false,
                'message'        => htmlspecialchars(imap_last_error() ?? 'Auth failed'),
                'data'           => [],
            ];
        }

        $rawList = @imap_list($conn, $serverStr, '*') ?: [];
        imap_close($conn);

        $folders = array_map(fn($f) => substr($f, strpos($f, '}') + 1), $rawList);
        return ['imap_available' => true, 'data' => array_values($folders)];
    }

    public function listInbox(string $accountKey, string $folder, int $page, int $perPage): array
    {
        if (!function_exists('imap_open')) {
            return ['imap_available' => false, 'data' => [], 'message' => 'IMAP extension is not enabled on this server.'];
        }

        $acc        = $this->resolveAccount($accountKey);
        $serverStr  = $this->serverStr($acc);
        $folderName = $this->resolveSafeFolder($folder);
        $connection = @imap_open($serverStr . $folderName, $acc['username'], $acc['password']);

        if (!$connection && $folderName !== 'INBOX') {
            $variants = ['INBOX.Sent', 'INBOX.Sent Messages', 'Sent', 'Sent Messages', 'Sent Items', 'Sent Mail'];
            foreach ($variants as $v) {
                if ($v === $folderName) continue;
                $c = @imap_open($serverStr . $v, $acc['username'], $acc['password']);
                if ($c) { $connection = $c; $folderName = $v; break; }
            }
            if (!$connection) {
                return ['imap_available' => true, 'data' => [], 'account' => $accountKey,
                        'message' => 'Sent folder not found. Tried: INBOX.Sent, Sent Messages, Sent Items.'];
            }
        }

        if (!$connection) {
            return ['imap_available' => true, 'data' => [], 'account' => $accountKey,
                    'message' => 'Could not connect: ' . htmlspecialchars(imap_last_error() ?? 'Unknown')];
        }

        $total  = imap_num_msg($connection);
        $from   = max(1, $total - ($page * $perPage) + 1);
        $to     = max(1, $total - (($page - 1) * $perPage));
        $emails = [];

        if ($total > 0 && $from <= $to) {
            $overview = array_reverse(imap_fetch_overview($connection, "$from:$to", 0));
            foreach ($overview as $msg) {
                $emails[] = [
                    'uid'      => $msg->uid ?? $msg->msgno,
                    'msgno'    => $msg->msgno,
                    'subject'  => isset($msg->subject) ? $this->decodeMimeHeader($msg->subject) : '(no subject)',
                    'from'     => isset($msg->from)    ? $this->decodeMimeHeader($msg->from)    : '',
                    'to'       => isset($msg->to)      ? $this->decodeMimeHeader($msg->to)      : '',
                    'date'     => $msg->date ?? '',
                    'seen'     => (bool) ($msg->seen     ?? false),
                    'answered' => (bool) ($msg->answered ?? false),
                    'flagged'  => (bool) ($msg->flagged  ?? false),
                    'size'     => $msg->size ?? 0,
                ];
            }
        }

        imap_close($connection);
        return ['imap_available' => true, 'data' => $emails, 'account' => $accountKey,
                'meta' => ['total' => $total, 'page' => $page, 'per_page' => $perPage,
                           'pages' => $total > 0 ? (int) ceil($total / $perPage) : 0]];
    }

    public function getInboxEmail(int $uid, string $accountKey, string $folder): array
    {
        if (!function_exists('imap_open')) {
            jsonResponse(['success' => false, 'message' => 'IMAP extension not available'], 503);
            exit;
        }

        $acc        = $this->resolveAccount($accountKey);
        $serverStr  = $this->serverStr($acc);
        $folderName = $this->resolveSafeFolder($folder);
        $connection = @imap_open($serverStr . $folderName, $acc['username'], $acc['password']);

        if (!$connection && $folderName !== 'INBOX') {
            $testConn = @imap_open($serverStr . 'INBOX', $acc['username'], $acc['password']);
            if ($testConn) {
                $rawList  = @imap_list($testConn, $serverStr, '*') ?: [];
                imap_close($testConn);
                $sentWords = ['sent', 'inbox.sent', 'sent messages', 'inbox.sent messages',
                              'sent items', 'sent mail', 'sentmail'];
                foreach (array_map(fn($f) => substr($f, strpos($f, '}') + 1), $rawList) as $name) {
                    if (in_array(strtolower(trim($name)), $sentWords, true)) {
                        $c = @imap_open($serverStr . $name, $acc['username'], $acc['password']);
                        if ($c) { $connection = $c; $folderName = $name; break; }
                    }
                }
            }
        }

        if (!$connection) {
            jsonResponse(['success' => false, 'message' => 'Could not open folder: ' .
                          htmlspecialchars(imap_last_error() ?? 'Unknown')], 500);
            exit;
        }

        $msgno   = imap_msgno($connection, $uid) ?: $uid;
        $header  = imap_headerinfo($connection, $msgno);
        $subject = $header ? $this->decodeMimeHeader($header->subject     ?? '(no subject)') : '(no subject)';
        $from    = $header ? $this->decodeMimeHeader($header->fromaddress ?? '')              : '';
        $to      = $header ? $this->decodeMimeHeader($header->toaddress   ?? '')              : '';
        $date    = $header ? ($header->date ?? '')                                            : '';

        $bodyHtml = $this->getEmailBody($connection, $msgno, 'html');
        $bodyText = $bodyHtml === '' ? $this->getEmailBody($connection, $msgno, 'text') : '';
        imap_close($connection);

        return [
            'uid'       => $uid, 'subject' => $subject, 'from' => $from,
            'to'        => $to,  'date'    => $date,
            'body_html' => $bodyHtml, 'body_text' => $bodyText,
        ];
    }

    // ─── Private helpers ──────────────────────────────────────────────────────

    private function resolveAccount(string $key): array
    {
        $accounts = IMAP_ACCOUNTS;
        if ($key === '' || !isset($accounts[$key])) {
            $key = array_key_first($accounts);
        }
        return $accounts[$key];
    }

    private function serverStr(array $acc): string
    {
        return '{' . $acc['host'] . ':' . $acc['port'] . IMAP_FLAGS . '}';
    }

    private function resolveSafeFolder(string $folder): string
    {
        return preg_match('/^[A-Za-z0-9.\s_\-]{1,64}$/', $folder) ? $folder : 'INBOX';
    }

    private function decodeMimeHeader(string $text): string
    {
        if (!function_exists('imap_mime_header_decode')) return $text;
        $result = '';
        foreach (imap_mime_header_decode($text) as $element) {
            $charset = $element->charset === 'default' ? 'UTF-8' : $element->charset;
            $word    = $element->text;
            if (strtolower($charset) !== 'utf-8') {
                $word = mb_convert_encoding($word, 'UTF-8', $charset);
            }
            $result .= $word;
        }
        return $result;
    }

    private function getEmailBody($conn, int $msgno, string $type): string
    {
        $structure = imap_fetchstructure($conn, $msgno);
        if (!$structure) return '';
        if (!isset($structure->parts)) {
            $body    = imap_body($conn, $msgno);
            $subtype = strtolower($structure->subtype ?? 'plain');
            if ($type === 'html' && $subtype !== 'html') return '';
            return $this->decodeBody($body, $structure->encoding ?? 0);
        }
        return $this->findBodyInParts($conn, $msgno, $structure->parts, $type, '');
    }

    private function findBodyInParts($conn, int $msgno, array $parts, string $type, string $prefix): string
    {
        foreach ($parts as $index => $part) {
            $partNo  = $prefix === '' ? (string) ($index + 1) : $prefix . '.' . ($index + 1);
            $subtype = strtolower($part->subtype ?? 'plain');
            if ($part->type === TYPETEXT) {
                if ($type === 'html' && $subtype === 'html') {
                    return $this->decodeBody(imap_fetchbody($conn, $msgno, $partNo), $part->encoding ?? 0);
                }
                if ($type === 'text' && $subtype === 'plain') {
                    return $this->decodeBody(imap_fetchbody($conn, $msgno, $partNo), $part->encoding ?? 0);
                }
            }
            if (isset($part->parts)) {
                $r = $this->findBodyInParts($conn, $msgno, $part->parts, $type, $partNo);
                if ($r !== '') return $r;
            }
        }
        return '';
    }

    private function decodeBody(string $body, int $encoding): string
    {
        if ($encoding === ENCBASE64)          return base64_decode($body);
        if ($encoding === ENCQUOTEDPRINTABLE) return quoted_printable_decode($body);
        return $body;
    }
}
