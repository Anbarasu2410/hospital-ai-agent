import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { requireAdmin } from '../middleware/auth.js';
import { dateSchema, timeSchema, validate } from '../middleware/validation.js';
import * as adminController from '../modules/admin/adminController.js';

const router = Router();

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many login attempts. Please try again later.',
      },
    });
  },
});

const loginSchema = z
  .object({
    email: z.string().trim().email('Valid email is required'),
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

const idParamSchema = z
  .object({
    id: z.string().trim().min(1),
  })
  .strict();

const createDoctorSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    speciality: z.string().trim().min(2).max(100),
    location: z.string().trim().min(2).max(100),
    experience_years: z.coerce.number().int().min(0).max(80),
    department_id: z.string().trim().min(1),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  })
  .strict();

const updateDoctorSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    speciality: z.string().trim().min(2).max(100).optional(),
    location: z.string().trim().min(2).max(100).optional(),
    experience_years: z.coerce.number().int().min(0).max(80).optional(),
    department_id: z.string().trim().min(1).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  })
  .strict();

const scheduleSchema = z
  .object({
    doctor_id: z.string().trim().min(1),
    day_of_week: z.coerce.number().int().min(0).max(6),
    start_time: timeSchema,
    end_time: timeSchema,
    slot_minutes: z.coerce.number().int().min(10).max(120),
  })
  .strict();

const listAppointmentsQuerySchema = z
  .object({
    status: z.enum(['BOOKED', 'CANCELLED']).optional(),
    doctorId: z.string().trim().min(1).optional(),
    date: dateSchema.optional(),
  })
  .strict();

const updateAppointmentStatusSchema = z
  .object({
    status: z.enum(['BOOKED', 'CANCELLED']),
  })
  .strict();

router.post(
  '/login',
  adminLoginLimiter,
  validate({ body: loginSchema }),
  adminController.login
);

router.use(requireAdmin);

router.get('/dashboard', adminController.getDashboard);
router.post(
  '/doctors',
  validate({ body: createDoctorSchema }),
  adminController.createDoctor
);
router.put(
  '/doctors/:id',
  validate({ params: idParamSchema, body: updateDoctorSchema }),
  adminController.updateDoctor
);
router.delete(
  '/doctors/:id',
  validate({ params: idParamSchema }),
  adminController.deleteDoctor
);
router.post(
  '/schedules',
  validate({ body: scheduleSchema }),
  adminController.upsertSchedule
);
router.get(
  '/appointments',
  validate({ query: listAppointmentsQuerySchema }),
  adminController.listAppointments
);
router.patch(
  '/appointments/:id',
  validate({ params: idParamSchema, body: updateAppointmentStatusSchema }),
  adminController.updateAppointmentStatus
);

export default router;
