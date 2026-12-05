import { CATEGORIES, JOB_STATES, PART_GRADES, SERVICE_MODES } from "./config";

export type Role = "customer" | "technician" | "admin";
export type CategoryId = (typeof CATEGORIES)[number]["id"];
export type ServiceMode = (typeof SERVICE_MODES)[number]["id"];
export type PartGrade = (typeof PART_GRADES)[number];
export type JobState = (typeof JOB_STATES)[number];

export type RequestStatus = "open" | "quoted" | "closed";
export type ClosedReason = "accepted" | "rejected" | "expired" | "cancelled";
export type VerificationStatus = "pending" | "verified" | "rejected";

export type User = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
};

export type RepairRequest = {
  id: string;
  category: CategoryId;
  brand: string;
  model: string;
  description: string;
  photos: string[];
  serviceMode: ServiceMode;
  area: string;
  preferredTime?: string; // ISO, optional (the design uses Area instead)
  status: RequestStatus;
  closedReason?: ClosedReason;
  quoteDeadline: string; // ISO, 48h after creation
  quoteCount: number;
};

export type PartLine = { name: string; grade: PartGrade; cost: number };

export type Quote = {
  id: string;
  requestId: string;
  technician: {
    id: string;
    name: string;
    identityVerified: boolean;
    completedJobs: number;
  };
  diagnosisFee: number;
  labour: number;
  parts: PartLine[];
  durationDays: number;
  warrantyDays: number;
  total: number; // computed by the server, never typed
};

// Raised by the technician mid-repair. The job is frozen until the customer decides.
export type ChangeRequest = {
  description: string; // the reason
  lines: PartLine[]; // the new line items being added
  extraCost: number;
  newTotal: number; // computed by the server
  originalScopePossible: boolean; // only when the technician says the original job can still be done
  requestedAt: string;
};

export type ChangeDecision = "approve" | "original_scope" | "reject";

export type Job = {
  id: string;
  requestId: string;
  device: string; // e.g. "Samsung Galaxy A14" (ask Backend to include this on the job)
  state: JobState;
  quote: Quote;
  scheduledAt: string;
  serviceMode: ServiceMode;
  events: { state: JobState; at: string; note?: string; photos?: string[] }[];
  changeRequest?: ChangeRequest; // present only while state is "awaiting_approval"
  finalTotal?: number; // quote total plus any approved extra work
  contact?: { phone: string; workshopAddress?: string }; // revealed to both sides on booking, never before
  partsUsed?: PartLine[]; // recorded by the technician at Ready (falls back to the quote's parts)
  readyPhotos?: string[]; // at least one photo is attached at Ready
  sentBack?: boolean; // the customer may send a job back from Ready once only
  paymentMethod?: PaymentMethod;
  completedAt?: string;
  warrantyEndsAt?: string;
};

// Payment is only recorded, never processed (no gateway in the MVP).
export type PaymentMethod = "cash" | "transfer";

export type ClaimStatus = "open" | "technician_responded" | "escalated" | "resolved";

export type Claim = {
  id: string;
  jobId: string;
  description: string;
  photos: string[];
  status: ClaimStatus;
  createdAt: string;
  respondBy: string; // 24h after creation; after that an admin steps in
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  // Where tapping it goes. Backend decides the exact shape; this is our guess.
  target?: { screen: "quotes" | "progress" | "record"; id: string };
};
