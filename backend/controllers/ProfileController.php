<?php

class ProfileController extends BaseController{
    private ProfileService $service;

    public function __construct()
    {
        $this->service = new ProfileService();
    }

    public function show(): void
    {
        $user = requireAuth();
        successResponse($this->service->getProfile((int) $user['id']));
    }

    public function update(): void
    {
        $user = requireAuth();
        $data = validate(input(), [
            'phone'                    => 'min:10|max:15',
            'address'                  => 'max:500',
            'city'                     => 'max:100',
            'state'                    => 'max:100',
            'pincode'                  => 'max:20',
            'emergency_contact'        => 'max:15',
            'emergency_contact_name'   => 'max:100',
            'blood_group'              => 'in:A+,A-,B+,B-,AB+,AB-,O+,O-',
            'date_of_birth'            => 'date',
        ]);
        $this->service->updateProfile((int) $user['id'], $data);
        successResponse(null, 'Profile updated successfully');
    }

    public function updatePhoto(): void
    {
        $user = requireAuth();
        if (!isset($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
            errorResponse('No photo uploaded or upload error', 400);
        }
        successResponse($this->service->updatePhoto((int) $user['id'], $_FILES['photo']), 'Photo updated successfully');
    }

    public function updatePassword(): void
    {
        $user = requireAuth();
        $data = validate(input(), [
            'current_password' => 'required',
            'password'         => 'required|strong_password|confirmed',
        ]);
        $this->service->updatePassword((int) $user['id'], $data['current_password'], $data['password']);
        successResponse(null, 'Password updated successfully');
    }

    public function devices(): void
    {
        $user = requireAuth();
        successResponse($this->service->getDevices((int) $user['id']));
    }

    public function removeDevice(int $deviceId): void
    {
        $user = requireAuth();
        $this->service->removeDevice((int) $user['id'], $deviceId);
        successResponse(null, 'Device removed');
    }
}
