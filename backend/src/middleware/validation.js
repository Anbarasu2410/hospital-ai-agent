import { z } from 'zod';

export function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export const dateSchema = z
  .string()
  .trim()
  .refine(isValidIsoDate, 'Date must be a valid YYYY-MM-DD calendar date');

export const timeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:mm (24h) format');

export const phoneSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/[\s\-()]/g, ''))
  .refine(
    (val) => /^\+?\d{7,15}$/.test(val),
    'Phone number must contain 7 to 15 digits'
  );

export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    try {
      req.validated = req.validated || {};
      if (params) {
        req.validated.params = params.parse(req.params);
      }
      if (query) {
        req.validated.query = query.parse(req.query);
      }
      if (body) {
        req.validated.body = body.parse(req.body ?? {});
        req.body = req.validated.body;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data,
  });
}
