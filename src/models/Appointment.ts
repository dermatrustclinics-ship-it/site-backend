import mongoose, { Schema, type Model } from "mongoose";

export type AppointmentStatus =
  | "pending_approval"
  | "called"
  | "confirmed"
  | "in_treatment"
  | "completed"
  | "cancelled";

export interface IAppointment {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredDate: string;
  preferredTime: string;
  treatment: string;
  specialist: string;
  sourcePage: string;
  status: AppointmentStatus;
  salesNotes: string;
  createdBy: "website" | "admin";
  createdAt: Date;
  updatedAt: Date;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    preferredDate: { type: String, required: true, trim: true },
    preferredTime: { type: String, default: "", trim: true },
    treatment: { type: String, required: true, trim: true },
    specialist: { type: String, required: true, trim: true },
    sourcePage: { type: String, default: "/", trim: true },
    status: {
      type: String,
      enum: [
        "pending_approval",
        "called",
        "confirmed",
        "in_treatment",
        "completed",
        "cancelled",
      ],
      default: "pending_approval",
    },
    salesNotes: { type: String, default: "", trim: true },
    createdBy: {
      type: String,
      enum: ["website", "admin"],
      default: "website",
    },
  },
  { timestamps: true, collection: "appointments" }
);

export const AppointmentModel: Model<IAppointment> =
  mongoose.models.Appointment ||
  mongoose.model<IAppointment>("Appointment", AppointmentSchema);
