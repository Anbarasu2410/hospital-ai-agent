import { sendSuccess } from '../../middleware/validation.js';
import * as adminService from './adminService.js';

export async function login(req, res, next) {
  try {
    const data = await adminService.login(req.body);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function getDashboard(_req, res, next) {
  try {
    const data = await adminService.getDashboard();
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function createDoctor(req, res, next) {
  try {
    const doctor = await adminService.createDoctor(req.body);
    return sendSuccess(res, { doctor }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateDoctor(req, res, next) {
  try {
    const { id } = req.validated?.params || req.params;
    const doctor = await adminService.updateDoctor(id, req.body);
    return sendSuccess(res, { doctor });
  } catch (err) {
    return next(err);
  }
}

export async function deleteDoctor(req, res, next) {
  try {
    const { id } = req.validated?.params || req.params;
    const doctor = await adminService.deactivateDoctor(id);
    return sendSuccess(res, { doctor });
  } catch (err) {
    return next(err);
  }
}

export async function upsertSchedule(req, res, next) {
  try {
    const { schedule, updated } = await adminService.upsertSchedule(req.body);
    return sendSuccess(res, { schedule, updated }, updated ? 200 : 201);
  } catch (err) {
    return next(err);
  }
}

export async function listAppointments(req, res, next) {
  try {
    const query = req.validated?.query || req.query;
    const appointments = await adminService.listAppointments(query);
    return sendSuccess(res, { appointments });
  } catch (err) {
    return next(err);
  }
}

export async function updateAppointmentStatus(req, res, next) {
  try {
    const { id } = req.validated?.params || req.params;
    const appointment = await adminService.updateAppointmentStatus(
      id,
      req.body.status
    );
    return sendSuccess(res, { appointment });
  } catch (err) {
    return next(err);
  }
}
