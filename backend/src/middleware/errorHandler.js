import { ZodError } from 'zod';
import { SheetsError } from '../database/sheetsClient.js';

export class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  if (err instanceof ZodError) {
    const details = err.issues
      .map((issue) => {
        const path = issue.path.join('.');
        return path ? `${path}: ${issue.message}` : issue.message;
      })
      .join('; ');
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_INPUT',
        message: details || 'Invalid request input',
      },
    });
  }

  if (err instanceof SheetsError) {
    const code = err.code === 'CONFLICT' ? 'SLOT_TAKEN' : err.code;
    return res.status(err.statusCode || 502).json({
      success: false,
      error: {
        code,
        message: err.message,
      },
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Malformed JSON request body',
      },
    });
  }

  console.error('Unhandled server error:', err?.message || err);
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}
