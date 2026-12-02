import { sendSuccess } from '../../middleware/validation.js';
import * as appointmentService from '../appointments/appointmentService.js';
import * as patientService from './patientService.js';

export async function createPatient(req, res, next) {
  try {
    const { patient, created } = await patientService.registerPatient(req.body);
    return sendSuccess(res, { patient, created }, created ? 201 : 200);
  } catch (err) {
    return next(err);
  }
}

export async function lookupAppointmentsByPhone(req, res, next) {
  try {
    const { phone } = req.validated?.query || req.query;
    const data = await appointmentService.getAppointmentsByPhone(phone);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
