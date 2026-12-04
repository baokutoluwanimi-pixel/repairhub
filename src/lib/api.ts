import { storage } from "@/lib/storage";
import { mockJobs, mockNotifications, mockQuotes, mockRequest } from "@/mockData";
import { AppNotification, CategoryId, ChangeDecision, Claim, Job, PartLine, PaymentMethod, Quote, RepairRequest, Role, ServiceMode, User } from "@/types";

// Leave EXPO_PUBLIC_API_URL empty (in .env) to run on mock data.
// When Backend sends the base URL, put it in .env and restart with: npx expo start -c
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "";
export const USE_MOCK = BASE_URL === "";

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const wait = (ms = 600) => new Promise((r) => setTimeout(r, ms));

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await storage.get("token");
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/api/v1${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...((init.headers as object) ?? {}),
      },
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "Something went wrong", data?.fields);
  return data as T;
}

export type NewRequestInput = {
  category: CategoryId;
  brand: string;
  model: string;
  description: string;
  serviceMode: ServiceMode;
  area: string;
  preferredTime?: string;
  photos: string[]; // local URIs, uploaded one at a time
};

export type QuoteInput = {
  diagnosisFee: number;
  labour: number;
  parts: PartLine[];
  durationDays: number;
  warrantyDays: number;
};

// Endpoint paths below are guesses until Backend shares /api-docs. Fix them there, nowhere else.
export const api = {
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    if (USE_MOCK) {
      await wait();
      if (!email || !password) throw new ApiError(400, "Enter your email and password");
      // Mock rule: an email starting with "tech" signs in as a technician.
      const role: Role = email.toLowerCase().startsWith("tech") ? "technician" : "customer";
      return {
        token: "mock-token",
        user: { id: "u1", role, name: role === "technician" ? "Emeka" : "Tunde", email, phone: "08000000000" },
      };
    }
    return http("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  },

  async register(input: { name: string; email: string; phone: string; password: string; role: Role }) {
    if (USE_MOCK) {
      await wait();
      return {
        token: "mock-token",
        user: { id: "u1", role: input.role, name: input.name, email: input.email, phone: input.phone } as User,
      };
    }
    return http<{ token: string; user: User }>("/auth/register", { method: "POST", body: JSON.stringify(input) });
  },

  async createRequest(input: NewRequestInput): Promise<RepairRequest> {
    if (USE_MOCK) {
      await wait(900);
      return { ...mockRequest, ...input, status: "open", quoteCount: 0 };
    }
    // TODO: create the request, then upload each photo one at a time (multipart) and attach it.
    const { photos, ...body } = input;
    return http("/requests", { method: "POST", body: JSON.stringify(body) });
  },

  async getRequest(id: string): Promise<RepairRequest> {
    if (USE_MOCK) {
      await wait(300);
      return mockRequest;
    }
    return http(`/requests/${id}`);
  },

  async getQuotes(requestId: string): Promise<Quote[]> {
    if (USE_MOCK) {
      await wait();
      return mockQuotes;
    }
    return http(`/requests/${requestId}/quotes`);
  },

  async acceptQuote(quoteId: string): Promise<{ jobId: string }> {
    if (USE_MOCK) {
      await wait();
      return { jobId: "job_1" };
    }
    return http(`/quotes/${quoteId}/accept`, { method: "POST" });
  },

  async getQuote(quoteId: string): Promise<Quote> {
    if (USE_MOCK) {
      await wait(300);
      const q = mockQuotes.find((x) => x.id === quoteId);
      if (!q) throw new ApiError(404, "Quote not found");
      return q;
    }
    return http(`/quotes/${quoteId}`);
  },

  async getMyJobs(): Promise<Job[]> {
    if (USE_MOCK) {
      await wait(400);
      return Object.values(mockJobs).map((j) => ({ ...j }));
    }
    return http("/jobs");
  },

  async getJob(jobId: string): Promise<Job> {
    if (USE_MOCK) {
      await wait(400);
      const j = mockJobs[jobId];
      if (!j) throw new ApiError(404, "Repair not found");
      return { ...j };
    }
    return http(`/jobs/${jobId}`);
  },

  // The customer's answer to a technician's change request. Approve, carry on with the original scope, or reject (job is cancelled, diagnosis fee owed).
  async respondToChange(jobId: string, decision: ChangeDecision): Promise<Job> {
    if (USE_MOCK) {
      await wait(700);
      const j = mockJobs[jobId];
      if (!j || !j.changeRequest) throw new ApiError(409, "There is no change waiting for your decision");
      const at = new Date().toISOString();
      if (decision === "reject") {
        j.state = "cancelled";
        j.events = [...j.events, { state: "cancelled", at, note: "You rejected the extra work." }];
      } else {
        if (decision === "approve") j.finalTotal = j.changeRequest.newTotal;
        j.state = "repairing";
        j.events = [...j.events, { state: "repairing", at }];
      }
      j.changeRequest = undefined;
      return { ...j };
    }
    return http(`/jobs/${jobId}/change-request`, { method: "POST", body: JSON.stringify({ decision }) });
  },

  // Customer confirms the repair is done and records how they paid. Moves the job to "completed" and starts the warranty.
  async confirmJob(jobId: string, method: PaymentMethod): Promise<Job> {
    if (USE_MOCK) {
      await wait(700);
      const j = mockJobs[jobId];
      if (!j || j.state !== "ready") throw new ApiError(409, "This repair isn't ready to confirm");
      const now = new Date();
      j.state = "completed";
      j.paymentMethod = method;
      j.finalTotal = j.finalTotal ?? j.quote.total;
      j.completedAt = now.toISOString();
      j.warrantyEndsAt = new Date(now.getTime() + j.quote.warrantyDays * 86_400_000).toISOString();
      j.events = [...j.events, { state: "completed", at: now.toISOString() }];
      return { ...j };
    }
    return http(`/jobs/${jobId}/confirm`, { method: "POST", body: JSON.stringify({ paymentMethod: method }) });
  },

  // Send a Ready job back to the technician. Allowed once per job.
  async sendBackJob(jobId: string, reason: string): Promise<Job> {
    if (USE_MOCK) {
      await wait(700);
      const j = mockJobs[jobId];
      if (!j || j.state !== "ready") throw new ApiError(409, "This repair can't be sent back right now");
      if (j.sentBack) throw new ApiError(409, "This repair has already been sent back once");
      j.state = "repairing";
      j.sentBack = true;
      j.events = [...j.events, { state: "repairing", at: new Date().toISOString(), note: `Sent back: ${reason}` }];
      return { ...j };
    }
    return http(`/jobs/${jobId}/send-back`, { method: "POST", body: JSON.stringify({ reason }) });
  },

  // Warranty claim. The technician has 24h to respond, then an admin steps in.
  async createClaim(jobId: string, description: string, photos: string[]): Promise<Claim> {
    if (USE_MOCK) {
      await wait(900);
      const now = Date.now();
      return {
        id: "claim_" + now, jobId, description, photos, status: "open",
        createdAt: new Date(now).toISOString(),
        respondBy: new Date(now + 24 * 3600_000).toISOString(),
      };
    }
    // TODO: create the claim, then upload each photo one at a time (multipart), same as repair requests.
    return http(`/jobs/${jobId}/claims`, { method: "POST", body: JSON.stringify({ description }) });
  },

  async getNotifications(): Promise<AppNotification[]> {
    if (USE_MOCK) {
      await wait(300);
      return mockNotifications.map((n) => ({ ...n }));
    }
    return http("/notifications");
  },

  async markNotificationRead(id: string): Promise<void> {
    if (USE_MOCK) {
      const n = mockNotifications.find((x) => x.id === id);
      if (n) n.read = true;
      return;
    }
    await http(`/notifications/${id}/read`, { method: "POST" });
  },

  async getIncomingRequests(): Promise<RepairRequest[]> {
    if (USE_MOCK) {
      await wait();
      return [mockRequest];
    }
    return http("/technician/requests");
  },

  async submitQuote(requestId: string, input: QuoteInput): Promise<void> {
    if (USE_MOCK) {
      await wait();
      return;
    }
    await http(`/requests/${requestId}/quotes`, { method: "POST", body: JSON.stringify(input) });
  },
};
