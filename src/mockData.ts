import { AppNotification, Claim, Job, Quote, RepairRequest } from "./types";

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

const days = (d: number) => hours(d * 24);

// One job per interesting state so every progress / record screen can be seen in mock mode.
// job_1 diagnosed · job_2 awaiting your approval · job_5 ready (confirm + send back) · job_3 completed, warranty active · job_4 completed, warranty expired.
export const mockJobs: Record<string, Job> = {
  job_1: {
    id: "job_1",
    requestId: "req_1",
    device: "Samsung Galaxy A14",
    state: "diagnosed",
    quote: mockQuotes[1],
    scheduledAt: hours(2),
    serviceMode: "drop_off",
    events: [
      { state: "booked", at: hours(-5) },
      { state: "diagnosed", at: hours(-1), note: "Screen cracked, board fine." },
    ],
  },
  job_2: {
    id: "job_2",
    requestId: "req_2",
    device: "HP Pavilion 15",
    state: "awaiting_approval",
    quote: mockQuotes[0],
    scheduledAt: hours(-30),
    serviceMode: "home_visit",
    events: [
      { state: "booked", at: hours(-30) },
      { state: "diagnosed", at: hours(-26), note: "Screen needs replacing, as quoted." },
      { state: "repairing", at: hours(-3) },
    ],
    changeRequest: {
      description: "The display connector on the board is also damaged and has to be replaced for the new screen to work.",
      lines: [{ name: "Display connector", grade: "compatible", cost: 6500 }],
      extraCost: 6500,
      newTotal: mockQuotes[0].total + 6500,
      originalScopePossible: true,
      requestedAt: hours(-1),
    },
  },
  job_5: {
    id: "job_5",
    requestId: "req_5",
    device: "Lenovo IdeaPad 3",
    state: "ready",
    quote: mockQuotes[0],
    scheduledAt: days(-3),
    serviceMode: "drop_off",
    events: [
      { state: "booked", at: days(-3) },
      { state: "diagnosed", at: days(-3), note: "Battery worn out, board fine." },
      { state: "repairing", at: days(-2) },
      { state: "ready", at: hours(-2), note: "New battery fitted. Charges and holds power." },
    ],
  },
  job_3: {
    id: "job_3",
    requestId: "req_3",
    device: "Tecno Spark 10",
    state: "completed",
    quote: mockQuotes[1],
    scheduledAt: days(-4),
    serviceMode: "drop_off",
    events: [
      { state: "booked", at: days(-4) },
      { state: "diagnosed", at: days(-4), note: "Screen cracked, board fine." },
      { state: "repairing", at: days(-3) },
      { state: "ready", at: days(-3), note: "New screen fitted and tested." },
      { state: "completed", at: days(-3) },
    ],
    finalTotal: mockQuotes[1].total,
    completedAt: days(-3),
    warrantyEndsAt: days(11), // 14-day warranty, 11 days left
  },
  job_4: {
    id: "job_4",
    requestId: "req_4",
    device: "Infinix Hot 11",
    state: "completed",
    quote: mockQuotes[2],
    scheduledAt: days(-40),
    serviceMode: "drop_off",
    events: [
      { state: "booked", at: days(-40) },
      { state: "completed", at: days(-38), note: "Used screen fitted." },
    ],
    finalTotal: mockQuotes[2].total,
    completedAt: days(-38),
    warrantyEndsAt: days(-31), // 7-day warranty, ended
  },
};

// Mutable on purpose: tapping a notification marks it read in mock mode.
export const mockNotifications: AppNotification[] = [
  { id: "n1", title: "New quote", body: "Ahmad S. sent a quote of ₦45,000 for your Galaxy A14.", at: hours(-1), read: false, target: { screen: "quotes", id: "req_1" } },
  { id: "n2", title: "Extra work found", body: "Your HP Pavilion 15 needs a decision from you.", at: hours(-2), read: false, target: { screen: "progress", id: "job_2" } },
  { id: "n3", title: "Your repair is ready", body: "Your Lenovo IdeaPad 3 is ready. Confirm to finish.", at: hours(-3), read: false, target: { screen: "progress", id: "job_5" } },
  { id: "n4", title: "Repair completed", body: "Your Tecno Spark 10 repair record is saved.", at: days(-3), read: true, target: { screen: "record", id: "job_3" } },
];

// Contact details are revealed on booking. Same fake details for every mock job.
Object.values(mockJobs).forEach((j) => {
  j.contact = {
    phone: "0803 123 4567",
    workshopAddress: j.serviceMode === "drop_off" ? "12 Allen Avenue, Ikeja, Lagos" : undefined,
  };
});

// One claim per job in mock mode, filled in when the customer raises a claim.
export const mockClaims: Record<string, Claim> = {};

// Used to put the demo request back to "quoted" whenever a new request is created, so the flow can be re-tested.
export const resetMockRequest = () =>
  Object.assign(mockRequest, { status: "quoted", closedReason: undefined, quoteDeadline: hours(40), quoteCount: 3 } as Partial<RepairRequest>);
