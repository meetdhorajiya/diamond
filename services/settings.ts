import "server-only";

import { dbConnect } from "@/lib/mongodb";
import { SettingsModel } from "@/models";
import type { SettingsDoc } from "@/models";
import { mongoEnabled } from "@/lib/env";
import { DEFAULT_MAINTENANCE_MESSAGE, SITE_SETTINGS_KEY } from "@/lib/constants";
import type { SiteSettings } from "@/types";

/** Safe default: the storefront is live. Used when Mongo is off or a read fails. */
const DEFAULTS: SiteSettings = {
  maintenanceMode: false,
  maintenanceMessage: DEFAULT_MAINTENANCE_MESSAGE,
};

/** Map a settings document (or nothing) to the app DTO, filling in defaults. */
function toSiteSettings(doc: Partial<SettingsDoc> | null): SiteSettings {
  if (!doc) return DEFAULTS;
  const message = doc.maintenanceMessage?.trim();
  return {
    maintenanceMode: Boolean(doc.maintenanceMode),
    maintenanceMessage: message && message.length > 0 ? message : DEFAULT_MAINTENANCE_MESSAGE,
    updatedByName: doc.updatedByName || undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

/**
 * Read the global site settings (maintenance/freeze state).
 *
 * Never throws: when Mongo is disabled (demo mode) or the read fails, it returns
 * a live-store default so the storefront is never taken down by an unrelated
 * database hiccup. The freeze is a deliberate admin action, not an auto-trip.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  if (!mongoEnabled) return DEFAULTS;
  try {
    await dbConnect();
    const doc = (await SettingsModel.findOne({
      key: SITE_SETTINGS_KEY,
    }).lean()) as Partial<SettingsDoc> | null;
    return toSiteSettings(doc);
  } catch {
    return DEFAULTS;
  }
}

/** Convenience read used by enforcement points that only care about the flag. */
export async function isMaintenanceMode(): Promise<boolean> {
  return (await getSiteSettings()).maintenanceMode;
}

/**
 * Flip the maintenance ("freeze") switch (admin only). Upserts the singleton
 * settings document and returns the new state. Throws only on a genuine DB
 * failure so the caller can surface an error to the admin.
 */
export async function setMaintenanceMode(input: {
  maintenanceMode: boolean;
  maintenanceMessage?: string;
  updatedByName?: string;
}): Promise<SiteSettings> {
  await dbConnect();

  const update: Record<string, unknown> = {
    key: SITE_SETTINGS_KEY,
    maintenanceMode: input.maintenanceMode,
    updatedByName: input.updatedByName ?? "",
  };
  const trimmed = input.maintenanceMessage?.trim();
  if (trimmed !== undefined) {
    update.maintenanceMessage = trimmed;
  }

  const doc = (await SettingsModel.findOneAndUpdate({ key: SITE_SETTINGS_KEY }, update, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
  }).lean()) as Partial<SettingsDoc> | null;

  return toSiteSettings(doc);
}
