import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new AppError(
      500,
      'AUTH_CONFIG_ERROR',
      'JWT_SECRET is missing in backend/.env'
    );
  }
  return secret;
}

export function requireAdmin(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new AppError(
        401,
        'UNAUTHORIZED',
        'Admin authentication required'
      );
    }

    let payload;
    try {
      payload = jwt.verify(token, getJwtSecret());
    } catch {
      throw new AppError(
        401,
        'INVALID_TOKEN',
        'Session expired or invalid token. Please sign in again.'
      );
    }

    if (!payload || payload.role !== 'admin') {
      throw new AppError(403, 'FORBIDDEN', 'Admin access required');
    }

    req.admin = payload;
    return next();
  } catch (err) {
    return next(err);
  }
}
