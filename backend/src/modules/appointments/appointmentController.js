import { sendSuccess } from '../../middleware/validation.js';
import * as appointmentService from './appointmentService.js';

export async function bookAppointment(req, res, next) {
  try {
    const appointment = await appointmentService.bookAppointment(req.body);
    return sendSuccess(res, { appointment }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getAppointment(req, res, next) {
  try {
    const appointment = await appointmentService.getAppointmentById(
      req.params.id
    );
    return sendSuccess(res, { appointment });
  } catch (err) {
    return next(err);
  }
}

export async function getPatientAppointments(req, res, next) {
  try {
    const appointments = await appointmentService.getAppointmentsByPatientId(
      req.params.id
    );
    return sendSuccess(res, { appointments });
  } catch (err) {
    return next(err);
  }
}

export async function cancelAppointment(req, res, next) {
  try {
    const appointment = await appointmentService.cancelAppointment(req.params.id);
    return sendSuccess(res, { appointment });
  } catch (err) {
    return next(err);
  }
}
