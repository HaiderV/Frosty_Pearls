import { getDashboardStats } from '../services/dashboard.service.js';

export async function fetchDashboardStats(req, res) {
  const stats = await getDashboardStats();

  res.status(200).json({
    success: true,
    message: 'Dashboard statistics fetched successfully.',
    data: stats,
  });
}

