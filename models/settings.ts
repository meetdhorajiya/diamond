import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

/**
 * Global, site-wide settings. A single ("site") document holds operational
 * switches that live outside the catalog/content models — currently the
 * emergency maintenance ("freeze") flag the admin flips to take the storefront
 * offline during a tech failure.
 */
export interface SettingsDoc {
  _id: Types.ObjectId;
  key: string; // singleton — always "site"
  maintenanceMode: boolean;
  maintenanceMessage: string;
  updatedByName: string; // admin who last flipped the switch (audit trail)
  createdAt: Date;
  updatedAt: Date;
}

const settingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "site" },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: { type: String, default: "" },
    updatedByName: { type: String, default: "" },
  },
  { timestamps: true },
);

export const SettingsModel = model("Settings", settingsSchema, "settings");
