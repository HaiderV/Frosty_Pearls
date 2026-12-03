import crypto from 'node:crypto';
import { auth } from '../config/auth.js';
import { pool, query } from '../config/db.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function validateAdminInput({ name, email, password }) {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    throw createHttpError('Name must be between 2 and 100 characters.', 400);
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw createHttpError('A valid email address is required.', 400);
  }

  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw createHttpError('Password must be between 8 and 128 characters.', 400);
  }

  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw createHttpError(
      'Password must contain at least one letter and one number.',
      400
    );
  }

  return {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  };
}

async function createAuthAndAdminAccount({
  name,
  email,
  password,
  requireEmptyAdmins = false,
}) {
  const ctx = await auth.$context;
  const hashedPassword = await ctx.password.hash(password);

  const userId = crypto.randomUUID();
  const accountId = crypto.randomUUID();

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    if (requireEmptyAdmins) {
      const existingAny = await client.query('SELECT 1 FROM admins LIMIT 1;');
      if (existingAny.rows.length > 0) {
        throw createHttpError(
          'An initial administrator account already exists.',
          409
        );
      }
    }

    const existingUser = await client.query(
      'SELECT 1 FROM "user" WHERE lower(email) = lower($1) LIMIT 1;',
      [email]
    );
    const existingAdmin = await client.query(
      'SELECT 1 FROM admins WHERE lower(email) = lower($1) LIMIT 1;',
      [email]
    );

    if (existingUser.rows.length > 0 || existingAdmin.rows.length > 0) {
      throw createHttpError('An account with this email already exists.', 409);
    }

    await client.query(
      `INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, true, NOW(), NOW());`,
      [userId, name, email]
    );

    await client.query(
      `INSERT INTO "account" ("id", "accountId", "providerId", "userId", "password", "createdAt", "updatedAt")
       VALUES ($1, $2, 'credential', $3, $4, NOW(), NOW());`,
      [accountId, userId, userId, hashedPassword]
    );

    const adminResult = await client.query(
      `INSERT INTO admins (auth_user_id, name, email, role, is_active)
       VALUES ($1, $2, $3, 'admin', true)
       RETURNING id, auth_user_id, name, email, role, is_active, created_at, updated_at;`,
      [userId, name, email]
    );

    await client.query('COMMIT');
    return adminResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function anyAdminExists() {
  const { rows } = await query('SELECT 1 FROM admins LIMIT 1;');
  return rows.length > 0;
}

export async function createInitialAdmin(input) {
  const validated = validateAdminInput(input);
  return createAuthAndAdminAccount({ ...validated, requireEmptyAdmins: true });
}

export async function createAdminAccount(input) {
  const validated = validateAdminInput(input);
  return createAuthAndAdminAccount({ ...validated, requireEmptyAdmins: false });
}

export async function listAdmins() {
  const { rows } = await query(
    `SELECT id, auth_user_id, name, email, role, is_active, created_at, updated_at
     FROM admins
     ORDER BY created_at ASC;`
  );
  return rows;
}

export async function updateAdminStatus({ adminId, isActive, actingAdminId }) {
  if (!UUID_REGEX.test(String(adminId || ''))) {
    throw createHttpError('Invalid administrator ID format.', 400);
  }

  if (typeof isActive !== 'boolean') {
    throw createHttpError('isActive must be a boolean.', 400);
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows: targetRows } = await client.query(
      `SELECT id, auth_user_id, role, is_active
       FROM admins
       WHERE id = $1
       LIMIT 1
       FOR UPDATE;`,
      [adminId]
    );

    if (targetRows.length === 0) {
      throw createHttpError('Administrator not found.', 404);
    }

    const target = targetRows[0];

    if (target.id === actingAdminId && !isActive) {
      throw createHttpError('You cannot deactivate your own account.', 400);
    }

    if (!isActive && target.is_active) {
      const { rows: activeRows } = await client.query(
        'SELECT id FROM admins WHERE is_active = true FOR UPDATE;'
      );
      if (activeRows.length <= 1) {
        throw createHttpError(
          'Cannot deactivate the last active administrator account.',
          400
        );
      }
    }

    const { rows } = await client.query(
      `UPDATE admins
       SET is_active = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, auth_user_id, name, email, role, is_active, created_at, updated_at;`,
      [isActive, adminId]
    );

    // Immediately revoke active sessions if deactivated
    if (!isActive) {
      await client.query('DELETE FROM "session" WHERE "userId" = $1;', [
        target.auth_user_id,
      ]);
    }

    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function permanentlyRemoveAdmin(client, target) {
  await client.query('DELETE FROM "session" WHERE "userId" = $1;', [target.auth_user_id]);
  await client.query('DELETE FROM "account" WHERE "userId" = $1;', [target.auth_user_id]);
  await client.query('DELETE FROM admins WHERE id = $1;', [target.id]);
  await client.query('DELETE FROM "user" WHERE id = $1;', [target.auth_user_id]);
}

export async function deleteAdminAccount({ adminId, actingAdminId }) {
  if (!UUID_REGEX.test(String(adminId || ''))) {
    throw createHttpError('Invalid administrator ID format.', 400);
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows: targetRows } = await client.query(
      `SELECT id, auth_user_id, name, email, role, is_active
       FROM admins
       WHERE id = $1
       LIMIT 1
       FOR UPDATE;`,
      [adminId]
    );

    if (targetRows.length === 0) {
      throw createHttpError('Administrator not found.', 404);
    }

    const target = targetRows[0];

    if (target.id === actingAdminId) {
      throw createHttpError(
        'You cannot delete your own account.',
        400
      );
    }

    if (target.role === 'owner') {
      throw createHttpError('An owner account cannot be deleted.', 403);
    }

    if (target.is_active) {
      const { rows: activeRows } = await client.query(
        'SELECT id FROM admins WHERE is_active = true FOR UPDATE;'
      );
      if (activeRows.length <= 1) {
        throw createHttpError(
          'Cannot delete the last active administrator account.',
          400
        );
      }
    }

    await permanentlyRemoveAdmin(client, target);
    await client.query('COMMIT');
    return { id: target.id, name: target.name, email: target.email };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function deactivateMyAdminAccount({ actingAdminId }) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows: targetRows } = await client.query(
      `SELECT id, auth_user_id, name, email, role, is_active
       FROM admins
       WHERE id = $1
       LIMIT 1
       FOR UPDATE;`,
      [actingAdminId]
    );

    if (targetRows.length === 0) {
      throw createHttpError('Administrator not found.', 404);
    }

    const target = targetRows[0];

    if (target.role === 'owner') {
      throw createHttpError('The owner account cannot be deactivated.', 403);
    }

    const { rows } = await client.query(
      `UPDATE admins
       SET is_active = false, updated_at = NOW()
       WHERE id = $1
       RETURNING id, auth_user_id, name, email, role, is_active;`,
      [target.id]
    );

    await client.query('DELETE FROM "session" WHERE "userId" = $1;', [
      target.auth_user_id,
    ]);

    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
