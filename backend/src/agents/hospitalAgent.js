import Groq from 'groq-sdk';
import { AppError } from '../middleware/errorHandler.js';
import { executeTool, TOOL_DEFINITIONS } from './agentTools.js';
import { buildHospitalSystemPrompt } from './hospital-prompts.js';

const MAX_TOOL_ITERATIONS = 6;
const MAX_HISTORY_MESSAGES = 30;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const DEFAULT_GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

// In-memory session store: sessionId -> { messages, context, awaitingConfirmation, updatedAt }
const sessions = new Map();

let groqClient = null;

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_groq_key_here') {
    throw new AppError(
      500,
      'AI_CONFIG_ERROR',
      'GROQ_API_KEY is missing or still set to the placeholder value in backend/.env'
    );
  }
  if (!groqClient) {
    groqClient = new Groq({ apiKey });
  }
  return groqClient;
}

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now - session.updatedAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
}

function getOrCreateSession(sessionId) {
  pruneExpiredSessions();
  let session = sessions.get(sessionId);
  if (!session) {
    session = {
      messages: [],
      context: {},
      awaitingConfirmation: false,
      updatedAt: Date.now(),
    };
    sessions.set(sessionId, session);
  }
  session.updatedAt = Date.now();
  return session;
}

function isExplicitConfirmationMessage(message) {
  const normalized = String(message || '')
    .trim()
    .toLowerCase();
  if (!normalized) return false;

  // Reject negative/hesitant replies
  if (/\b(no|not|don't|dont|cancel that|never mind|wait|change)\b/i.test(normalized)) {
    return false;
  }

  return /^(yes|yeah|yep|yup|confirm|confirmed|ok|okay|sure|go ahead|proceed|book it|please book|yes please|yes confirm|do it|cancel it|yes cancel)\b/i.test(
    normalized
  ) || /\byes\b/i.test(normalized);
}

function looksLikeConfirmationPrompt(reply) {
  const text = String(reply || '').toLowerCase();
  return (
    text.includes('confirm') ||
    text.includes('reply yes') ||
    text.includes('say yes') ||
    text.includes('"yes"') ||
    text.includes('**yes**') ||
    text.includes('shall i book') ||
    text.includes('shall i cancel') ||
    text.includes('would you like me to book') ||
    text.includes('would you like me to cancel')
  );
}

function cleanReplyText(content) {
  return String(content || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();
}

function parseToolArgs(rawArguments) {
  if (!rawArguments) return {};
  if (typeof rawArguments === 'object') return rawArguments;
  try {
    return JSON.parse(rawArguments);
  } catch {
    return null;
  }
}

export async function runHospitalAgent({ sessionId, message }) {
  const groq = getGroqClient();
  const model = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
  const session = getOrCreateSession(sessionId);

  const isConfirmed =
    session.awaitingConfirmation && isExplicitConfirmationMessage(message);

  const systemPrompt = buildHospitalSystemPrompt(session.context);
  const turnMessages = [
    { role: 'system', content: systemPrompt },
    ...session.messages,
    { role: 'user', content: message },
  ];

  const uiData = {
    doctors: undefined,
    slots: undefined,
    appointments: undefined,
  };

  let finalReply = '';

  for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration += 1) {
    const completion = await groq.chat.completions.create({
      model,
      messages: turnMessages,
      tools: TOOL_DEFINITIONS,
      tool_choice: 'auto',
      temperature: 0.2,
    });

    const assistantMsg = completion?.choices?.[0]?.message;
    if (!assistantMsg) {
      throw new AppError(502, 'AI_EMPTY_RESPONSE', 'No response received from AI');
    }

    const toolCalls = Array.isArray(assistantMsg.tool_calls)
      ? assistantMsg.tool_calls
      : [];

    if (toolCalls.length === 0) {
      finalReply = cleanReplyText(assistantMsg.content);
      break;
    }

    turnMessages.push({
      role: 'assistant',
      content: assistantMsg.content || '',
      tool_calls: toolCalls,
    });

    for (const toolCall of toolCalls) {
      const toolName = toolCall.function?.name;
      const parsedArgs = parseToolArgs(toolCall.function?.arguments);

      let toolOutput;
      if (parsedArgs === null) {
        toolOutput = {
          result: {
            ok: false,
            error: 'INVALID_JSON_ARGS',
            message: 'Tool arguments were not valid JSON.',
          },
        };
      } else {
        toolOutput = await executeTool(toolName, parsedArgs, { isConfirmed });
      }

      if (toolOutput.artifacts) {
        const {
          doctors,
          slots,
          appointments,
          patient,
          verifiedPhone,
          lastDoctor,
          lastAppointment,
        } = toolOutput.artifacts;

        if (doctors) {
          uiData.doctors = doctors;
          if (doctors.length === 1) session.context.lastDoctor = doctors[0];
        }
        if (slots) {
          uiData.slots = slots;
        }
        if (appointments) {
          uiData.appointments = appointments;
        }
        if (patient) {
          session.context.patient = patient;
        }
        if (verifiedPhone) {
          session.context.verifiedPhone = verifiedPhone;
        }
        if (lastDoctor) {
          session.context.lastDoctor = lastDoctor;
        }
        if (lastAppointment) {
          session.context.lastAppointment = lastAppointment;
        }
      }

      turnMessages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolOutput.result),
      });
    }
  }

  if (!finalReply) {
    finalReply =
      'I reached the step limit while checking that for you. Could you please repeat or clarify what you need next?';
  }

  session.messages.push(
    { role: 'user', content: message },
    { role: 'assistant', content: finalReply }
  );

  if (session.messages.length > MAX_HISTORY_MESSAGES) {
    session.messages = session.messages.slice(-MAX_HISTORY_MESSAGES);
  }

  session.awaitingConfirmation = looksLikeConfirmationPrompt(finalReply);

  return {
    sessionId,
    reply: finalReply,
    ...(uiData.doctors ? { doctors: uiData.doctors } : {}),
    ...(uiData.slots ? { slots: uiData.slots } : {}),
    ...(uiData.appointments ? { appointments: uiData.appointments } : {}),
  };
}

export function clearSession(sessionId) {
  sessions.delete(sessionId);
}
