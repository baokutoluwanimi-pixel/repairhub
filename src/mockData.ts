import { Job, Quote, RepairRequest } from "./types";

const hours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

export const mockRequest: RepairRequest = {
  id: "req_1",
  category: "phones_tablets",
  brand: "Samsung",
  model: "Galaxy A14",
  description: "Cracked screen, touch still works.",
  photos: [],
  serviceMode: "drop_off",
  area: "Ajah, Lagos",
  preferredTime: hours(24),
  status: "quoted",
  quoteDeadline: hours(40),
  quoteCount: 3,
};

const q = (
  id: string, name: string, jobs: number, diag: number, labour: number,
  grade: "original" | "compatible" | "used", cost: number, days: number, warranty: number
): Quote => ({
  id, requestId: "req_1",
  technician: { id: "t_" + id, name, identityVerified: true, completedJobs: jobs },
  diagnosisFee: diag, labour,
  parts: [{ name: "Screen assembly", grade, cost }],
  durationDays: days, warrantyDays: warranty,
  total: diag + labour + cost,
});

export const mockQuotes: Quote[] = [
  q("q1", "Ahmad S.", 126, 2000, 5000, "original", 38000, 2, 30),
  q("q2", "David K.", 98, 1500, 4000, "compatible", 18000, 1, 14),
  q("q3", "Mutiu A.", 0, 1000, 3500, "used", 9000, 1, 7),
];

export const mockJob: Job = {
  id: "job_1",
  requestId: "req_1",
  state: "diagnosed",
  quote: mockQuotes[1],
  scheduledAt: hours(2),
  serviceMode: "drop_off",
  events: [
    { state: "booked", at: hours(-5) },
    { state: "diagnosed", at: hours(-1), note: "Screen cracked, board fine." },
  ],
};
