import { z } from 'zod';
import { dateSchema, phoneSchema, timeSchema } from '../middleware/validation.js';
import * as appointmentService from '../modules/appointments/appointmentService.js';
import * as doctorService from '../modules/doctors/doctorService.js';
import * as patientService from '../modules/patients/patientService.js';
import * as scheduleService from '../modules/schedules/scheduleService.js';

export const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'search_doctors',
      description:
        'Search active hospital doctors filtered optionally by speciality (e.g. Cardiology, Orthopedics, Dermatology, Pediatrics) and/or city location (e.g. Madurai, Chennai, Coimbatore).',
      parameters: {
        type: 'object',
        properties: {
          speciality: {
            type: 'string',
            description: 'Medical speciality or department name',
          },
          location: {
            type: 'string',
            description: 'City or hospital branch location',
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_doctor_details',
      description:
        'Get detailed profile and weekly schedule for a specific doctor by doctorId.',
      parameters: {
        type: 'object',
        properties: {
          doctorId: {
            type: 'string',
            description: 'Doctor ID such as DOC-101',
          },
        },
        required: ['doctorId'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_available_slots',
      description:
        'Check real available appointment time slots for a doctor on a given date (YYYY-MM-DD).',
      parameters: {
        type: 'object',
        properties: {
          doctorId: {
            type: 'string',
            description: 'Doctor ID such as DOC-101',
          },
          date: {
            type: 'string',
            description: 'Target appointment date in YYYY-MM-DD format',
          },
        },
        required: ['doctorId', 'date'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'register_patient',
      description:
        'Register a patient or retrieve an existing patient record by phone number. Must be called before booking.',
      parameters: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'Patient full name',
          },
          phone: {
            type: 'string',
            description: 'Patient phone number (7 to 15 digits)',
          },
          age: {
            type: 'number',
            description: 'Optional patient age in years',
          },
        },
        required: ['name', 'phone'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'book_appointment',
      description:
        'Book an appointment slot for a registered patient. ONLY call after showing a complete summary to the user and receiving explicit "yes" confirmation.',
      parameters: {
        type: 'object',
        properties: {
          patientId: {
            type: 'string',
            description: 'Registered patient ID such as PAT-1001',
          },
          doctorId: {
            type: 'string',
            description: 'Doctor ID such as DOC-101',
          },
          date: {
            type: 'string',
            description: 'Appointment date in YYYY-MM-DD format',
          },
          time: {
            type: 'string',
            description: 'Appointment time in HH:mm (24h) format',
          },
          reason: {
            type: 'string',
            description: 'Optional brief non-sensitive visit reason',
          },
        },
        required: ['patientId', 'doctorId', 'date', 'time'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_my_appointments',
      description:
        'Look up appointments for a patient using their verified phone number.',
      parameters: {
        type: 'object',
        properties: {
          phone: {
            type: 'string',
            description: 'Patient phone number for verification',
          },
        },
        required: ['phone'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'cancel_appointment',
      description:
        'Cancel an existing appointment by appointmentId. ONLY call after showing the appointment summary and receiving explicit "yes" confirmation.',
      parameters: {
        type: 'object',
        properties: {
          appointmentId: {
            type: 'string',
            description: 'Appointment ID such as APT-1001',
          },
        },
        required: ['appointmentId'],
        additionalProperties: false,
      },
    },
  },
];

const toolSchemas = {
  search_doctors: z
    .object({
      speciality: z.string().trim().max(100).optional(),
      location: z.string().trim().max(100).optional(),
    })
    .strict(),

  get_doctor_details: z
    .object({
      doctorId: z.string().trim().min(1),
    })
    .strict(),

  get_available_slots: z
    .object({
      doctorId: z.string().trim().min(1),
      date: dateSchema,
    })
    .strict(),

  register_patient: z
    .object({
      name: z.string().trim().min(2).max(100),
      phone: phoneSchema,
      age: z.coerce.number().int().min(0).max(120).optional(),
    })
    .strict(),

  book_appointment: z
    .object({
      patientId: z.string().trim().min(1),
      doctorId: z.string().trim().min(1),
      date: dateSchema,
      time: timeSchema,
      reason: z.string().trim().max(300).optional(),
    })
    .strict(),

  get_my_appointments: z
    .object({
      phone: phoneSchema,
    })
    .strict(),

  cancel_appointment: z
    .object({
      appointmentId: z.string().trim().min(1),
    })
    .strict(),
};

const toolHandlers = {
  async search_doctors(args) {
    const doctors = await doctorService.listDoctors(args);
    return {
      result: { ok: true, count: doctors.length, doctors },
      artifacts: { doctors },
    };
  },

  async get_doctor_details({ doctorId }) {
    const doctor = await doctorService.getDoctorById(doctorId);
    return {
      result: { ok: true, doctor },
      artifacts: { doctors: [doctor], lastDoctor: doctor },
    };
  },

  async get_available_slots({ doctorId, date }) {
    const slots = await scheduleService.getAvailableSlots(doctorId, date);
    return {
      result: { ok: true, ...slots },
      artifacts: { slots },
    };
  },

  async register_patient({ name, phone, age }) {
    const { patient, created } = await patientService.registerPatient({
      name,
      phone,
      age,
    });
    return {
      result: { ok: true, created, patient },
      artifacts: { patient, verifiedPhone: patient.phone },
    };
  },

  async book_appointment(args, context) {
    if (!context?.isConfirmed) {
      return {
        result: {
          ok: false,
          error: 'CONFIRMATION_REQUIRED',
          message:
            'Explicit user confirmation ("yes") after showing the booking summary is required before calling book_appointment.',
        },
      };
    }

    const appointment = await appointmentService.bookAppointment(args);
    return {
      result: { ok: true, appointment },
      artifacts: {
        appointments: [appointment],
        lastAppointment: appointment,
      },
    };
  },

  async get_my_appointments({ phone }) {
    const { patient, appointments } =
      await appointmentService.getAppointmentsByPhone(phone);
    return {
      result: {
        ok: true,
        patient: {
          patient_id: patient.patient_id,
          name: patient.name,
          phone: patient.phone,
        },
        count: appointments.length,
        appointments,
      },
      artifacts: {
        patient,
        verifiedPhone: patient.phone,
        appointments,
        lastAppointment: appointments[0] || null,
      },
    };
  },

  async cancel_appointment({ appointmentId }, context) {
    if (!context?.isConfirmed) {
      return {
        result: {
          ok: false,
          error: 'CONFIRMATION_REQUIRED',
          message:
            'Explicit user confirmation ("yes") after showing the appointment summary is required before calling cancel_appointment.',
        },
      };
    }

    const appointment = await appointmentService.cancelAppointment(appointmentId);
    return {
      result: { ok: true, appointment },
      artifacts: {
        appointments: [appointment],
        lastAppointment: appointment,
      },
    };
  },
};

export async function executeTool(toolName, rawArgs, context = {}) {
  const schema = toolSchemas[toolName];
  const handler = toolHandlers[toolName];

  if (!schema || !handler) {
    return {
      result: {
        ok: false,
        error: 'UNKNOWN_TOOL',
        message: `Tool "${toolName}" is not whitelisted.`,
      },
    };
  }

  let parsedArgs;
  try {
    parsedArgs = schema.parse(rawArgs ?? {});
  } catch (err) {
    const message =
      err?.issues?.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') ||
      'Invalid tool arguments';
    return {
      result: {
        ok: false,
        error: 'INVALID_TOOL_ARGS',
        message,
      },
    };
  }

  try {
    return await handler(parsedArgs, context);
  } catch (err) {
    return {
      result: {
        ok: false,
        error: err?.code || 'TOOL_EXECUTION_ERROR',
        message: err?.message || 'Failed to execute tool',
      },
    };
  }
}
