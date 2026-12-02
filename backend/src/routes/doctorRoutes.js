import { Router } from 'express';
import { z } from 'zod';
import { dateSchema, validate } from '../middleware/validation.js';
import * as doctorController from '../modules/doctors/doctorController.js';

const router = Router();

const listDoctorsQuerySchema = z
  .object({
    speciality: z.string().trim().max(100).optional(),
    location: z.string().trim().max(100).optional(),
  })
  .strict();

const idParamSchema = z
  .object({
    id: z.string().trim().min(1, 'Doctor ID is required'),
  })
  .strict();

const slotsQuerySchema = z
  .object({
    date: dateSchema,
  })
  .strict();

router.get('/', validate({ query: listDoctorsQuerySchema }), doctorController.listDoctors);
router.get('/:id', validate({ params: idParamSchema }), doctorController.getDoctor);
router.get(
  '/:id/slots',
  validate({ params: idParamSchema, query: slotsQuerySchema }),
  doctorController.getDoctorSlots
);

export default router;
