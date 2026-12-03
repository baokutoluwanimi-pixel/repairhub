import { mockQuotes, mockRequest } from "@/mockData";
import { CategoryId, PartLine, Quote, RepairRequest, Role, ServiceMode, User } from "@/types";
import * as SecureStore from "expo-secure-store";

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
  const token = await SecureStore.getItemAsync("token");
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
