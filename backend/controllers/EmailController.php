<?php

class EmailController extends BaseController{
    private EmailService $service;

    public function __construct()
    {
        $this->service = new EmailService();
    }

    public function listSent(): void
    {
        requireRole(['super_admin']);
        $page    = max(1, (int) input('page', 1));
        $perPage = min(100, max(1, (int) input('per_page', 20)));
        $result  = $this->service->listSent([
            'user_id'   => input('user_id', ''),
            'type'      => input('type', ''),
            'status'    => input('status', ''),
            'search'    => input('search', ''),
            'date_from' => input('date_from', ''),
            'date_to'   => input('date_to', ''),
        ], $page, $perPage);
        jsonResponse(['success' => true] + $result);
    }

    public function getSent(int $id): void
    {
        requireRole(['super_admin']);
        jsonResponse(['success' => true, 'data' => $this->service->getSent($id)]);
    }

    public function listAccounts(): void
    {
        requireRole(['super_admin']);
        jsonResponse(['success' => true, 'data' => $this->service->listAccounts()]);
    }

    public function listFolders(): void
    {
        requireRole(['super_admin']);
        $result = $this->service->listFolders(input('account', ''));
        jsonResponse(['success' => $result['imap_available'] ?? true] + $result);
    }

    public function listInbox(): void
    {
        requireRole(['super_admin']);
        $page    = max(1, (int) input('page', 1));
        $perPage = min(50, max(1, (int) input('per_page', 20)));
        $result  = $this->service->listInbox(input('account', ''), input('folder', 'INBOX'), $page, $perPage);
        jsonResponse(['success' => true] + $result);
    }

    public function getInboxEmail(int $uid): void
    {
        requireRole(['super_admin']);
        $data = $this->service->getInboxEmail($uid, input('account', ''), input('folder', 'INBOX'));
        jsonResponse(['success' => true, 'data' => $data]);
    }
}

/*
