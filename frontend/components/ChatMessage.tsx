'use client';

import clsx from 'clsx';
import { Bot, User } from 'lucide-react';
import type {
  Appointment,
  ChatMessageItem,
  Doctor,
  SlotAvailability,
} from '@/types/hospital';
import AppointmentCard from './AppointmentCard';
import DoctorCard from './DoctorCard';
import SlotSelector from './SlotSelector';

interface ChatMessageProps {
  message: ChatMessageItem;
  onSelectDoctor?: (doctor: Doctor) => void;
  onSelectSlot?: (time: string, slots: SlotAvailability) => void;
  onCancelAppointment?: (appointment: Appointment) => void;
  isBusy?: boolean;
}

function renderFormattedText(content: string) {
  const parts = content.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export default function ChatMessage({
  message,
  onSelectDoctor,
  onSelectSlot,
  onCancelAppointment,
  isBusy = false,
}: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div
      className={clsx(
        'flex items-start gap-3',
        isUser ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      <div
        className={clsx(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          isUser
            ? 'bg-[var(--primary-dark)] text-white'
            : 'bg-[var(--secondary)]/15 text-[var(--primary-dark)]'
        )}
        aria-hidden="true"
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      <div
        className={clsx(
          'flex max-w-[85%] flex-col gap-3 sm:max-w-[78%]',
          isUser ? 'items-end' : 'items-start'
        )}
      >
        <div
          className={clsx(
            'rounded-[18px] px-4 py-3 text-sm leading-6 shadow-sm sm:text-base sm:leading-6',
            isUser
              ? 'bg-[var(--primary-dark)] text-white'
              : message.isError
                ? 'border border-[var(--error)]/40 bg-[var(--error)]/8 text-red-800'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
          )}
        >
          <p className="whitespace-pre-wrap break-words">
            {renderFormattedText(message.content)}
          </p>
        </div>

        {!isUser && message.doctors && message.doctors.length > 0 && (
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
            {message.doctors.map((doctor) => (
              <DoctorCard
                key={doctor.doctor_id}
                doctor={doctor}
                onSelectDoctor={onSelectDoctor}
                disabled={isBusy}
              />
            ))}
          </div>
        )}

        {!isUser && message.slots && (
          <div className="w-full">
            <SlotSelector
              slots={message.slots}
              onSelectSlot={(time, slots) => onSelectSlot?.(time, slots)}
              disabled={isBusy}
            />
          </div>
        )}

        {!isUser && message.appointments && message.appointments.length > 0 && (
          <div className="grid w-full grid-cols-1 gap-3">
            {message.appointments.map((apt) => (
              <AppointmentCard
                key={apt.appointment_id}
                appointment={apt}
                onCancel={onCancelAppointment}
                disabled={isBusy}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
