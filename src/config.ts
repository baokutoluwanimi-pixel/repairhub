// Single source of truth for shared strings. Values match the PRD lifecycle.
export const CATEGORIES = [
  { id: "phones_tablets", label: "Phones & Tablets" },
  { id: "laptops_computers", label: "Laptops & Computers" },
  { id: "home_appliances", label: "Home Appliances" },
] as const;

export const SERVICE_MODES = [
  { id: "drop_off", label: "Drop off at workshop" },
  { id: "home_visit", label: "Technician visits me" },
] as const;

export const PART_GRADES = ["original", "compatible", "used"] as const;

// Job states in order. "awaiting_approval" and "cancelled" are off the main line.
export const JOB_STATES = [
  "booked",
  "diagnosed",
  "parts_ordered",
  "repairing",
  "awaiting_approval",
  "ready",
  "completed",
  "cancelled",
] as const;

export const JOB_STATE_LABELS: Record<(typeof JOB_STATES)[number], string> = {
  booked: "Booked",
  diagnosed: "Diagnosed",
  parts_ordered: "Parts ordered",
  repairing: "Repairing",
  awaiting_approval: "Awaiting your approval",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const LIMITS = {
  maxPhotos: 5,
  maxPhotoMB: 5,
  minWarrantyDays: 7,
  quoteWindowHours: 48,
  claimResponseHours: 24,
};
