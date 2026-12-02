import { Router } from 'express';
import { z } from 'zod';
import { phoneSchema, validate } from '../middleware/validation.js';
import * as appointmentController from '../modules/appointments/appointmentController.js';
import * as patientController from '../modules/patients/patientController.js';

const router = Router();

const createPatientBodySchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    phone: phoneSchema,
    age: z.coerce.number().int().min(0).max(120).optional(),
  })
  .strict();

const idParamSchema = z
  .object({
    id: z.string().trim().min(1, 'Patient ID is required'),
  })
  .strict();

const lookupQuerySchema = z
  .object({
    phone: phoneSchema,
  })
  .strict();

router.get(
  '/lookup',
  validate({ query: lookupQuerySchema }),
  patientController.lookupAppointmentsByPhone
);
router.post(
  '/',
  validate({ body: createPatientBodySchema }),
  patientController.createPatient
);
router.get(
  '/:id/appointments',
  validate({ params: idParamSchema }),
  appointmentController.getPatientAppointments
);

export default router;
