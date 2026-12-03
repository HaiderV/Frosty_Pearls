import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../config/auth.js';
import { query } from '../config/db.js';

export async function requireAuth(req, res, next) {
  try {
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!sessionData || !sessionData.user || !sessionData.session) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    req.authSession = sessionData.session;
    req.authUser = sessionData.user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireActiveAdmin(req, res, next) {
  try {
    if (!req.authUser?.id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const { rows } = await query(
      `SELECT id, auth_user_id, name, email, role, is_active, created_at, updated_at
       FROM admins
       WHERE auth_user_id = $1
       LIMIT 1;`,
      [req.authUser.id]
    );

    if (
      rows.length === 0 ||
      !rows[0].is_active ||
      !['admin', 'owner'].includes(rows[0].role)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Administrator account is inactive or not authorized.',
      });
    }

    req.admin = rows[0];
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (
    !req.admin ||
    !req.admin.is_active ||
    !['admin', 'owner'].includes(req.admin.role)
  ) {
    return res.status(403).json({
      success: false,
      message: 'Administrator privileges are required.',
    });
  }
  next();
}

export function requireOwner(req, res, next) {
  if (!req.admin || !req.admin.is_active || req.admin.role !== 'owner') {
    return res.status(403).json({
      success: false,
      message: 'Only the Owner can perform this action.',
    });
  }
  next();
}
