import { z } from "zod";

const phoneRegex = /^[0-9+\-\s()]{7,20}$/;

export const appointmentSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(80, "First name is too long"),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(80, "Last name is too long"),
  email: z.string().trim().email("Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid phone number"),
  preferredDate: z
    .string()
    .trim()
    .min(1, "Preferred appointment date is required"),
  preferredTime: z.string().trim().optional().default(""),
  treatment: z.string().trim().min(1, "Please select a treatment"),
  specialist: z.string().trim().min(1, "Please choose a specialist"),
  sourcePage: z.string().trim().optional().default("/"),
});

export const contactSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(80, "First name is too long"),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(80, "Last name is too long"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid phone number"),
  email: z.string().trim().email("Please enter a valid email address"),
  message: z
    .string()
    .trim()
    .min(1, "Please enter your message")
    .max(2000, "Message must be under 2000 characters"),
});

export const inquirySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required")
    .max(120, "Name is too long"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid phone number"),
  email: z.string().trim().email("Please enter a valid email address"),
  concern: z.string().trim().min(1, "Please select your skin concern"),
  message: z
    .string()
    .trim()
    .max(2000, "Message must be under 2000 characters")
    .optional()
    .default(""),
  treatmentPage: z
    .string()
    .trim()
    .min(1, "Treatment page is required")
    .max(120),
});
