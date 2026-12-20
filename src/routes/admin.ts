import { Router } from "express";
import { z } from "zod";
import { connectToDatabase } from "../config/db";
import {
  createAdminSessionToken,
  createCaptchaChallenge,
  requireAdmin,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  verifyAdminCredentials,
  verifyAdminSessionToken,
  verifyCaptchaChallenge,
} from "../lib/adminAuth";
import { AppointmentModel } from "../models/Appointment";
import { ContactMessageModel } from "../models/ContactMessage";
import { TreatmentInquiryModel } from "../models/TreatmentInquiry";

export const adminRouter = Router();

adminRouter.get("/captcha", (_req, res) => {
  res.json(createCaptchaChallenge());
});

adminRouter.get("/session", (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  res.json({ authenticated: verifyAdminSessionToken(token) });
});

adminRouter.post("/login", (req, res) => {
  const username = String(req.body?.username || "");
  const password = String(req.body?.password || "");
  const captchaAnswer = String(req.body?.captchaAnswer || "");
  const captchaToken = String(req.body?.captchaToken || "");

  if (!verifyCaptchaChallenge(captchaToken, captchaAnswer)) {
    res.status(400).json({
      ok: false,
      error: "Incorrect or expired security answer. Please try again.",
    });
    return;
  }

  if (!verifyAdminCredentials(username, password)) {
    res.status(401).json({
      ok: false,
      error: "Invalid username or password.",
    });
    return;
  }

  const token = createAdminSessionToken(username.trim());
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS,
  });
  res.json({ ok: true });
});

adminRouter.post("/logout", (_req, res) => {
  res.cookie(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.json({ ok: true });
});

adminRouter.get("/crm", requireAdmin, async (_req, res) => {
  try {
    await connectToDatabase();
    const [appointments, inquiries, contacts] = await Promise.all([
      AppointmentModel.find().sort({ createdAt: -1 }).lean(),
      TreatmentInquiryModel.find().sort({ createdAt: -1 }).lean(),
      ContactMessageModel.find().sort({ createdAt: -1 }).lean(),
    ]);
    res.json({ appointments, inquiries, contacts });
  } catch (error) {
    console.error("CRM fetch error:", error);
    res.status(500).json({ error: "Unable to load CRM data." });
  }
});

const adminCreateSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().email("Valid email is required").or(z.literal("")),
  phone: z.string().trim().min(7, "Valid phone number is required"),
  preferredDate: z.string().trim().min(1, "Date is required"),
  preferredTime: z.string().trim().optional().default(""),
  treatment: z.string().trim().min(1, "Treatment is required"),
  specialist: z.string().trim().optional().default("dr-priya-kaushik"),
  status: z
    .enum([
      "pending_approval",
      "called",
      "confirmed",
      "in_treatment",
      "completed",
      "cancelled",
    ])
    .optional()
    .default("confirmed"),
  salesNotes: z.string().trim().optional().default(""),
});

adminRouter.post("/appointments", requireAdmin, async (req, res) => {
  const parsed = adminCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Invalid booking data",
    });
    return;
  }

  try {
    await connectToDatabase();
    const created = await AppointmentModel.create({
      ...parsed.data,
      email: parsed.data.email || "walkin@dermatrustclinics.com",
      sourcePage: "/admin",
      createdBy: "admin",
    });
    res.status(201).json({ ok: true, appointment: created });
  } catch {
    res.status(500).json({ error: "Unable to create booking." });
  }
});

const updateSchema = z.object({
  preferredDate: z.string().trim().min(1).optional(),
  preferredTime: z.string().trim().optional(),
  treatment: z.string().trim().min(1).optional(),
  specialist: z.string().trim().min(1).optional(),
  status: z
    .enum([
      "pending_approval",
      "called",
      "confirmed",
      "in_treatment",
      "completed",
      "cancelled",
    ])
    .optional(),
  salesNotes: z.string().trim().optional(),
});

adminRouter.patch("/appointments/:id", requireAdmin, async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Invalid update",
    });
    return;
  }

  try {
    await connectToDatabase();
    const updated = await AppointmentModel.findByIdAndUpdate(
      req.params.id,
      { $set: parsed.data },
      { new: true }
    ).lean();

    if (!updated) {
      res.status(404).json({ error: "Booking not found" });
      return;
    }

    res.json({ ok: true, appointment: updated });
  } catch {
    res.status(500).json({ error: "Unable to update booking." });
  }
});

const leadStatusSchema = z.object({
  status: z.enum(["new", "contacted", "closed"]),
});

adminRouter.patch("/leads/:type/:id", requireAdmin, async (req, res) => {
  const parsed = leadStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const { type, id } = req.params;
  if (type !== "inquiry" && type !== "contact") {
    res.status(400).json({ error: "Invalid lead type" });
    return;
  }

  try {
    await connectToDatabase();
    const updated =
      type === "inquiry"
        ? await TreatmentInquiryModel.findByIdAndUpdate(
            id,
            { $set: { status: parsed.data.status } },
            { new: true }
          ).lean()
        : await ContactMessageModel.findByIdAndUpdate(
            id,
            { $set: { status: parsed.data.status } },
            { new: true }
          ).lean();

    if (!updated) {
      res.status(404).json({ error: "Lead not found" });
      return;
    }

    res.json({ ok: true, item: updated });
  } catch {
    res.status(500).json({ error: "Unable to update lead." });
  }
});
