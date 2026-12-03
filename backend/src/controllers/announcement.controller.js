import {
  getPublicAnnouncements,
  getPublicAnnouncementById,
  getAdminAnnouncements,
  getAdminAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  softDeleteAnnouncement,
} from '../services/announcement.service.js';

import {
  parsePublicListQuery,
  parseAdminListQuery,
  validateCreateAnnouncement,
  validateUpdateAnnouncement,
} from '../utils/announcement.validation.js';

function paginate(total, page, limit) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

// ─── PUBLIC ───────────────────────────────────────────────────────────

export async function listPublicAnnouncements(req, res) {
  const filters = parsePublicListQuery(req.query);
  const { total, announcements } = await getPublicAnnouncements(filters);

  res.status(200).json({
    success: true,
    message: 'Announcements fetched successfully.',
    data: announcements,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

export async function getPublicAnnouncement(req, res) {
  const announcement = await getPublicAnnouncementById(req.params.id);

  if (!announcement) {
    return res.status(404).json({ success: false, message: 'Announcement not found.' });
  }

  res.status(200).json({ success: true, data: announcement });
}

// ─── ADMIN ────────────────────────────────────────────────────────────

export async function listAdminAnnouncements(req, res) {
  const filters = parseAdminListQuery(req.query);
  const { total, announcements } = await getAdminAnnouncements(filters);

  res.status(200).json({
    success: true,
    message: 'Announcements fetched successfully.',
    data: announcements,
    pagination: paginate(total, filters.page, filters.limit),
  });
}

export async function adminGetAnnouncement(req, res) {
  const announcement = await getAdminAnnouncementById(req.params.id);
  if (!announcement) {
    return res.status(404).json({ success: false, message: 'Announcement not found.' });
  }
  res.status(200).json({ success: true, data: announcement });
}

export async function adminCreateAnnouncement(req, res) {
  const fields = validateCreateAnnouncement(req.body);
  const announcement = await createAnnouncement(fields, req.file);

  res.status(201).json({
    success: true,
    message: 'Announcement created successfully.',
    data: announcement,
  });
}

export async function adminUpdateAnnouncement(req, res) {
  const fields = validateUpdateAnnouncement(req.body);
  const announcement = await updateAnnouncement(req.params.id, fields, req.file);

  res.status(200).json({
    success: true,
    message: 'Announcement updated successfully.',
    data: announcement,
  });
}

export async function adminDeleteAnnouncement(req, res) {
  const result = await softDeleteAnnouncement(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Announcement deleted permanently.',
    data: result,
  });
}

