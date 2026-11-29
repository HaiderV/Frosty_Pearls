import {
  createAdminAccount,
  listAdmins,
  updateAdminStatus,
} from '../services/admin.service.js';

export function getMyAdminProfile(req, res) {
  res.status(200).json({
    success: true,
    data: req.admin,
  });
}

export async function getAllAdmins(req, res) {
  const admins = await listAdmins();
  res.status(200).json({
    success: true,
    data: admins,
  });
}

export async function createAdmin(req, res) {
  const { name, email, password, role } = req.body || {};

  if (role !== undefined && role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Role escalation is not permitted. New accounts are always assigned the admin role.',
    });
  }

  const admin = await createAdminAccount({ name, email, password });

  res.status(201).json({
    success: true,
    message: 'Administrator account created successfully.',
    data: admin,
  });
}

export async function setAdminStatus(req, res) {
  const { id } = req.params;
  const { isActive } = req.body || {};

  const updated = await updateAdminStatus({
    adminId: id,
    isActive,
    actingAdminId: req.admin.id,
  });

  res.status(200).json({
    success: true,
    message: `Administrator account ${updated.is_active ? 'activated' : 'deactivated'} successfully.`,
    data: updated,
  });
}

