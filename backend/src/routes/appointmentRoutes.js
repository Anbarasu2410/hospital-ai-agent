import { Router } from 'express';
import { z } from 'zod';
import { dateSchema, timeSchema, validate } from '../middleware/validation.js';
import * as appointmentController from '../modules/appointments/appointmentController.js';

const router = Router();

const bookAppointmentBodySchema = z
  .object({
    patientId: z.string().trim().min(1, 'patientId is required'),
    doctorId: z.string().trim().min(1, 'doctorId is required'),
    date: dateSchema,
    time: timeSchema,
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

const idParamSchema = z
  .object({
    id: z.string().trim().min(1, 'Appointment ID is required'),
  })
  .strict();

router.post(
  '/',
  validate({ body: bookAppointmentBodySchema }),
  appointmentController.bookAppointment
);
router.get(
  '/:id',
  validate({ params: idParamSchema }),
  appointmentController.getAppointment
);
router.patch(
  '/:id/cancel',
  validate({ params: idParamSchema }),
  appointmentController.cancelAppointment
);

export default router;
