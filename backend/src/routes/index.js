import { Router } from 'express';
import { sendSuccess } from '../middleware/validation.js';
import adminRoutes from './adminRoutes.js';
import agentRoutes from './agentRoutes.js';
import appointmentRoutes from './appointmentRoutes.js';
import doctorRoutes from './doctorRoutes.js';
import patientRoutes from './patientRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  return sendSuccess(res, {
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

router.use('/agent', agentRoutes);
router.use('/admin', adminRoutes);
router.use('/doctors', doctorRoutes);
router.use('/patients', patientRoutes);
router.use('/appointments', appointmentRoutes);

export default router;
