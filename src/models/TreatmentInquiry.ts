import mongoose, { Schema, type Model } from "mongoose";

export interface ITreatmentInquiry {
  fullName: string;
  phone: string;
  email: string;
  concern: string;
  message: string;
  treatmentPage: string;
  status: "new" | "contacted" | "closed";
  createdAt: Date;
  updatedAt: Date;
}

const TreatmentInquirySchema = new Schema<ITreatmentInquiry>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    concern: { type: String, required: true, trim: true },
    message: { type: String, default: "", trim: true },
    treatmentPage: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["new", "contacted", "closed"],
      default: "new",
    },
  },
  { timestamps: true, collection: "treatment_inquiries" }
);

export const TreatmentInquiryModel: Model<ITreatmentInquiry> =
  mongoose.models.TreatmentInquiry ||
  mongoose.model<ITreatmentInquiry>(
    "TreatmentInquiry",
    TreatmentInquirySchema
  );
