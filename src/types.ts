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

export type Job = {
  id: string;
  requestId: string;
  state: JobState;
  quote: Quote;
  scheduledAt: string;
  serviceMode: ServiceMode;
  events: { state: JobState; at: string; note?: string; photos?: string[] }[];
  warrantyEndsAt?: string;
};
