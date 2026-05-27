<?php

class DepartmentController extends BaseController{
    private DepartmentService $service;

    public function __construct()
    {
        $this->service = new DepartmentService();
    }

    public function index(): void
    {
        requireAuth();
        successResponse($this->service->list());
    }

    public function create(): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'name'        => 'required|min:2|max:100|unique:departments,name',
            'code'        => 'required|min:2|max:10|unique:departments,code',
            'description' => 'max:500',
            'head_id'     => 'exists:users,id',
        ]);
        successResponse(['id' => $this->service->create($data)], 'Department created', 201);
    }

    public function update(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'name'        => 'min:2|max:100|unique:departments,name,' . $id,
            'code'        => 'min:2|max:10|unique:departments,code,' . $id,
            'description' => 'max:500',
            'head_id'     => 'exists:users,id',
        ]);
        $this->service->update($id, $data);
        successResponse(null, 'Department updated');
    }

    public function delete(int $id): void
    {
        requireRole(['super_admin']);
        $this->service->delete($id);
        successResponse(null, 'Department deleted');
    }
}
