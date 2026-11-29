import {
  getPublicSettings,
  getAdminSettings,
  updateAdminSettings,
} from '../services/settings.service.js';
import { validateUpdateSettings } from '../utils/settings.validation.js';

// ─── PUBLIC ───────────────────────────────────────────────────────────

export async function fetchPublicSettings(req, res) {
  const settings = await getPublicSettings();

  res.status(200).json({
    success: true,
    message: 'Site settings fetched successfully.',
    data: settings,
  });
}

// ─── ADMIN ────────────────────────────────────────────────────────────

export async function fetchAdminSettings(req, res) {
  const settings = await getAdminSettings();

  res.status(200).json({
    success: true,
    message: 'Site settings fetched successfully.',
    data: settings,
  });
}

export async function adminUpdateSettings(req, res) {
  const fields = validateUpdateSettings(req.body);
  const settings = await updateAdminSettings(fields);

  res.status(200).json({
    success: true,
    message: 'Site settings updated successfully.',
    data: settings,
  });
}

