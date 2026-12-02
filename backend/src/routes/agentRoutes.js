import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middleware/validation.js';
import { chatWithAgent } from '../agents/agentController.js';

const router = Router();

const agentChatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many chat requests. Please wait a moment and try again.',
      },
    });
  },
});

const chatBodySchema = z
  .object({
    sessionId: z.string().trim().min(1, 'sessionId is required').max(100),
    message: z.string().trim().min(1, 'message cannot be empty').max(1000),
  })
  .strict();

router.post(
  '/chat',
  agentChatLimiter,
  validate({ body: chatBodySchema }),
  chatWithAgent
);

export default router;
