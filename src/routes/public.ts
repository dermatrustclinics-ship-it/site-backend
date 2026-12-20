import { Router, type Request, type Response } from "express";
import type { ZodType } from "zod";
import { connectToDatabase } from "../config/db";
import { AppointmentModel } from "../models/Appointment";
import { ContactMessageModel } from "../models/ContactMessage";
import { TreatmentInquiryModel } from "../models/TreatmentInquiry";
import {
  appointmentSchema,
  contactSchema,
  inquirySchema,
} from "../validations/forms";

export const publicRouter = Router();

async function handleSubmission<T>(
  req: Request,
  res: Response,
  schema: ZodType<T>,
  persist: (data: T) => Promise<string>,
  successMessage: string
) {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    res.status(400).json({
      success: false,
      message: "Please check the highlighted fields and try again.",
      errors: fieldErrors,
    });
    return;
  }

  try {
    await connectToDatabase();
    const id = await persist(parsed.data);
    res.status(201).json({ success: true, message: successMessage, id });
  } catch (error) {
    console.error("Database submission error:", error);
    res.status(503).json({
      success: false,
      message:
        "We could not save your request right now. Please try again or call +91 93030 37070.",
    });
  }
}

publicRouter.post("/appointments", async (req, res) => {
  await handleSubmission(
    req,
    res,
    appointmentSchema,
    async (data) => {
      const doc = await AppointmentModel.create({
        ...data,
        status: "pending_approval",
        createdBy: "website",
      });
      return String(doc._id);
    },
    "Appointment request received! Our team will call you shortly to confirm your date and time."
  );
});

publicRouter.post("/contact", async (req, res) => {
  await handleSubmission(
    req,
    res,
    contactSchema,
    async (data) => {
      const doc = await ContactMessageModel.create(data);
      return String(doc._id);
    },
    "Thank you! Your message has been received. Our team will get back to you soon."
  );
});

publicRouter.post("/inquiries", async (req, res) => {
  await handleSubmission(
    req,
    res,
    inquirySchema,
    async (data) => {
      const doc = await TreatmentInquiryModel.create(data);
      return String(doc._id);
    },
    "Thank you! Your treatment enquiry has been received. Our team will call you shortly."
  );
});
