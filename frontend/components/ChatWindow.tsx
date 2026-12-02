'use client';

import {
  AlertCircle,
  CalendarPlus,
  CalendarSearch,
  RotateCcw,
  Send,
  Stethoscope,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, sendChatMessage } from '@/services/api';
import type {
  Appointment,
  ChatMessageItem,
  Doctor,
  SlotAvailability,
} from '@/types/hospital';
import ChatMessage from './ChatMessage';
import TypingIndicator from './TypingIndicator';

const SESSION_STORAGE_KEY = 'hospital_ai_session_id';

const QUICK_ACTIONS = [
  {
    label: 'Find a doctor',
    prompt: 'Show me available doctors and specialities',
    icon: Stethoscope,
  },
  {
    label: 'Book an appointment',
    prompt: 'I want to book an appointment with a cardiologist in Madurai',
    icon: CalendarPlus,
  },
  {
    label: 'View my appointments',
    prompt: 'I want to view my appointments',
    icon: CalendarSearch,
  },
];

function createWelcomeMessage(): ChatMessageItem {
  return {
    id: 'welcome',
    role: 'assistant',
    content:
      'Hello! I am the CityCare Hospital AI Assistant. I can help you find doctors, check real-time appointment slots, book a visit, or view and cancel your appointments. How can I assist you today?',
    timestamp: '',
  };
}

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sess-${crypto.randomUUID()}`;
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    createWelcomeMessage(),
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sessionIdRef = useRef<string>('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) {
      sessionIdRef.current = existing;
    } else {
      const nextId = generateSessionId();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, nextId);
      sessionIdRef.current = nextId;
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      let activeSessionId = sessionIdRef.current;
      if (!activeSessionId) {
        activeSessionId =
          window.sessionStorage.getItem(SESSION_STORAGE_KEY) ||
          generateSessionId();
        sessionIdRef.current = activeSessionId;
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, activeSessionId);
      }

      setErrorMsg(null);
      const userMsg: ChatMessageItem = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsLoading(true);

      try {
        const data = await sendChatMessage(activeSessionId, trimmed);
        const assistantMsg: ChatMessageItem = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toISOString(),
          doctors: data.doctors,
          slots: data.slots,
          appointments: data.appointments,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const friendlyMessage =
          err instanceof ApiError
            ? err.message
            : 'Something went wrong while contacting the assistant. Please try again.';

        setErrorMsg(friendlyMessage);
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: 'assistant',
            content: friendlyMessage,
            timestamp: new Date().toISOString(),
            isError: true,
          },
        ]);
      } finally {
        setIsLoading(false);
        inputRef.current?.focus();
      }
    },
    [isLoading]
  );

  function handleResetChat() {
    if (isLoading) return;
    const nextId = generateSessionId();
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, nextId);
    sessionIdRef.current = nextId;
    setMessages([createWelcomeMessage()]);
    setErrorMsg(null);
    setInput('');
    inputRef.current?.focus();
  }

  function handleSelectDoctor(doctor: Doctor) {
    sendMessage(`Check available slots for ${doctor.name} tomorrow`);
  }

  function handleSelectSlot(time: string, slots: SlotAvailability) {
    sendMessage(
      `I would like to book the ${time} slot with ${slots.doctor_name} on ${slots.date}`
    );
  }

  function handleCancelAppointment(appointment: Appointment) {
    sendMessage(`Cancel appointment ${appointment.appointment_id}`);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <section
      aria-label="Hospital AI Appointment Chat"
      className="flex h-[calc(100vh-7.5rem)] min-h-[480px] flex-col overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-sm sm:h-[calc(100vh-8.5rem)]"
    >
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]" aria-hidden="true" />
          <div>
            <h1 className="text-base font-semibold text-[var(--text)] sm:text-lg">
              Appointment Assistant
            </h1>
            <p className="text-xs text-[var(--muted)]">
              Live hospital schedules • Powered by AI
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetChat}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          New chat
        </button>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--background)]/70 px-4 py-2.5 sm:px-6">
        <span className="text-xs font-medium text-[var(--muted)]">Quick actions:</span>
        {QUICK_ACTIONS.map(({ label, prompt, icon: Icon }) => (
          <button
            key={label}
            type="button"
            disabled={isLoading}
            onClick={() => sendMessage(prompt)}
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text)] shadow-xs transition-colors hover:border-[var(--primary)] hover:text-[var(--primary-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <Icon className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* Message List */}
      <div className="flex-1 space-y-4 overflow-y-auto bg-[var(--background)]/40 px-4 py-4 sm:px-6 sm:py-6">
        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            onSelectDoctor={handleSelectDoctor}
            onSelectSlot={handleSelectSlot}
            onCancelAppointment={handleCancelAppointment}
            isBusy={isLoading}
          />
        ))}

        {isLoading && (
          <TypingIndicator label="Checking hospital records and Google Sheet..." />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Error Strip */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 border-t border-[var(--error)]/25 bg-[var(--error)]/8 px-4 py-2 text-xs text-red-700 sm:px-6"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-3 sm:gap-3 sm:px-6 sm:py-4"
      >
        <label htmlFor="chat-message-input" className="sr-only">
          Type your appointment message
        </label>
        <input
          id="chat-message-input"
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder="Ask for a doctor, check tomorrow's slots, or view appointments..."
          className="flex-1 rounded-[12px] border border-[var(--border)] bg-[var(--background)] px-4 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label="Send message"
          className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[var(--primary-dark)] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </section>
  );
}
