<?php

class HelpController extends BaseController{
    private HelpService $service;

    public function __construct()
    {
        $this->service = new HelpService();
    }

    public function index(): void
    {
        $user    = requireAuth();
        $page    = max(1, (int) input('page', 1));
        $perPage = min(MAX_PAGE_SIZE, max(1, (int) input('per_page', DEFAULT_PAGE_SIZE)));
        $result  = $this->service->list($user, input('status'), input('priority'), $page, $perPage);
        paginatedResponse($result['items'], $result['total'], $result['page'], $result['per_page']);
    }

    public function create(): void
    {
        $user = requireAuth();
        $data = validate(input(), [
            'category'    => 'required|in:it_support,hr_query,payroll,leave,general,other,attendance,salary,task,profile,it,documents',
            'subject'     => 'required|min:5|max:200',
            'description' => 'required|min:10|max:2000',
            'priority'    => 'nullable|in:low,medium,high,urgent',
        ]);
        successResponse($this->service->create($user, $data), 'Ticket created successfully', 201);
    }

    public function show(int $id): void
    {
        $user = requireAuth();
        successResponse($this->service->show($id, $user));
    }

    public function update(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $this->service->update($id, input());
        successResponse(null, 'Ticket updated successfully');
    }

    public function reply(int $id): void
    {
        $user = requireAuth();
        $data = validate(input(), ['message' => 'required|max:500']);
        successResponse($this->service->reply($id, $user, $data['message']), 'Reply added', 201);
    }

    public function close(int $id): void
    {
        $user = requireAuth();
        $this->service->close($id, $user);
        successResponse(null, 'Ticket closed');
    }

    public function assign(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), ['assigned_to' => 'required|exists:users,id']);
        $this->service->assign($id, (int) $data['assigned_to']);
        successResponse(null, 'Ticket assigned');
    }

    public function stats(): void
    {
        requireRole(['hr_admin', 'super_admin']);
        successResponse($this->service->getStats());
    }
}
