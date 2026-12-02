import { sendSuccess } from '../middleware/validation.js';
import { runHospitalAgent } from './hospitalAgent.js';

export async function chatWithAgent(req, res, next) {
  try {
    const { sessionId, message } = req.validated?.body || req.body;
    const result = await runHospitalAgent({ sessionId, message });
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
