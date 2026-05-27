<?php

class HolidayController extends BaseController{
    private HolidayService $service;

    public function __construct()
    {
        $this->service = new HolidayService();
    }

    public function index(): void
    {
        requireAuth();
        $year = (int) input('year', (int) nowIST('Y'));
        successResponse($this->service->list($year));
    }

    public function create(): void
    {
        $user = requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'name'        => 'required|min:3|max:100',
            'date'        => 'required|date',
            'type'        => 'in:national,regional,company,optional',
            'description' => 'max:500',
        ]);
        successResponse(['id' => $this->service->create($data, (int) $user['id'])], 'Holiday created', 201);
    }

    public function update(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'name'        => 'min:3|max:100',
            'date'        => 'date',
            'type'        => 'in:national,regional,company,optional',
            'description' => 'max:500',
            'is_active'   => 'boolean',
        ]);
        $this->service->update($id, $data);
        successResponse(null, 'Holiday updated');
    }

    public function delete(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $this->service->delete($id);
        successResponse(null, 'Holiday deleted');
    }
}
