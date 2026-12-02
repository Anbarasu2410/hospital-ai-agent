import { sendSuccess } from '../../middleware/validation.js';
import * as scheduleService from '../schedules/scheduleService.js';
import * as doctorService from './doctorService.js';

export async function listDoctors(req, res, next) {
  try {
    const { speciality, location } = req.validated?.query || req.query;
    const doctors = await doctorService.listDoctors({ speciality, location });
    return sendSuccess(res, { doctors });
  } catch (err) {
    return next(err);
  }
}

export async function getDoctor(req, res, next) {
  try {
    const { id } = req.validated?.params || req.params;
    const doctor = await doctorService.getDoctorById(id);
    return sendSuccess(res, { doctor });
  } catch (err) {
    return next(err);
  }
}

export async function getDoctorSlots(req, res, next) {
  try {
    const { id } = req.validated?.params || req.params;
    const { date } = req.validated?.query || req.query;
    const slots = await scheduleService.getAvailableSlots(id, date);
    return sendSuccess(res, slots);
  } catch (err) {
    return next(err);
  }
}
