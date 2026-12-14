import { API_URL, ApiBooking, formatKes } from "./api";

export { formatKes, API_URL };

export function getStaffToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("dakesliv_staff_token");
}

export type StaffRole = "owner" | "unit_manager" | "front_desk";

export type StaffAccount = {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  businessUnit: { id: string; name: string; slug: string } | null;
};

export type AdminBooking = ApiBooking & {
  channel: string;
  user: { id: string; phone: string; name: string };
};

export type PendingInvoice = {
  id: string;
  status: string;
  vatAmount: string;
  issuedAt: string;
  payment: {
    amount: string;
    booking: AdminBooking;
  };
};

/** Thin wrapper adding the staff Bearer token, distinct from the customer apiFetch. */
export async function staffApiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStaffToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("STAFF_SESSION_EXPIRED");
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed (${res.status})`);
  }
  const _cl = res.headers.get("content-length");
  if (res.status === 204 || _cl === "0") return undefined as T;
  const _text = await res.text();
  if (!_text) return undefined as T;
  try { return JSON.parse(_text) as T; } catch { return _text as unknown as T; }
}


// ---------- Hygiene (§7.1) ----------
export type HygieneLog = {
  id: string;
  bookingId: string;
  bladesUsed: number;
  sterilised: boolean;
  sealedCases: boolean;
  freshTowels: boolean;
  preVisitCheck: boolean;
  notes: string | null;
  createdAt: string;
};

export type HygieneRow = {
  booking: AdminBooking;
  hygieneLog: HygieneLog | null;
  overdue: boolean;
};

export type HygieneSummary = {
  total: number;
  signed: number;
  pending: number;
  overdue: number;
};

export const hygieneApi = {
  listToday: () => staffApiFetch<HygieneRow[]>('/hygiene/today'),
  summary: () => staffApiFetch<HygieneSummary>('/hygiene/summary'),
  signOff: (payload: {
    bookingId: string;
    bladesUsed: number;
    sterilised: boolean;
    sealedCases: boolean;
    freshTowels: boolean;
    preVisitCheck: boolean;
    notes?: string;
  }) =>
    staffApiFetch<HygieneLog>('/hygiene', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

// ---------- Equipment (§7.3) ----------
export type Equipment = {
  id: string;
  name: string;
  type: 'clipper' | 'trimmer' | 'steriliser' | 'razor' | 'other';
  purchasedAt: string | null;
  lastServicedAt: string | null;
  nextServiceAt: string | null;
  isBackup: boolean;
  isActive: boolean;
  notes: string | null;
  daysUntilService: number | null;
  status: 'ok' | 'due' | 'overdue';
};

export type EquipmentSummary = {
  total: number;
  overdue: number;
  due: number;
  ok: number;
  hasBackup: boolean;
};

export const equipmentApi = {
  list: () => staffApiFetch<Equipment[]>('/equipment'),
  summary: () => staffApiFetch<EquipmentSummary>('/equipment/summary'),
  create: (payload: { name: string; type: string; purchasedAt?: string; isBackup?: boolean; notes?: string }) =>
    staffApiFetch<Equipment>('/equipment', { method: 'POST', body: JSON.stringify(payload) }),
  markServiced: (id: string) => staffApiFetch<Equipment>(`/equipment/${id}/serviced`, { method: 'PATCH' }),
  unservice: (id: string) => staffApiFetch<Equipment>(`/equipment/${id}/unserviced`, { method: 'PATCH' }),  retire: (id: string) => staffApiFetch<Equipment>(`/equipment/${id}/retire`, { method: 'PATCH' }),
};

// ---------- Costs (§4.1, §4.2) ----------
export type CostEntry = {
  id: string;
  category: 'startup' | 'recurring';
  item: string;
  amount: string;
  frequency: 'one_time' | 'weekly' | 'monthly' | 'annual';
  notes: string | null;
  createdAt: string;
};

export type CostSummary = {
  startupCount: number;
  recurringCount: number;
  startupTotal: string;
  monthlyRecurring: string;
  quarterlyRecurring: string;
  annualRecurring: string;
};

export const costsApi = {
  list: (category?: 'startup' | 'recurring') =>
    staffApiFetch<CostEntry[]>(`/costs${category ? `?category=${category}` : ''}`),
  summary: () => staffApiFetch<CostSummary>('/costs/summary'),
  create: (payload: { category: string; item: string; amount: number; frequency: string; notes?: string }) =>
    staffApiFetch<CostEntry>('/costs', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: string, patch: { item?: string; amount?: number; frequency?: string; notes?: string }) =>
    staffApiFetch<CostEntry>(`/costs/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  remove: (id: string) => staffApiFetch<void>(`/costs/${id}`, { method: 'DELETE' }),
};

// ---------- Recurring bookings (§3f) ----------
export type RecurringBooking = AdminBooking & {
  recurring: boolean;
  recurrenceRule: string | null;
};

export const recurringApi = {
  list: () => staffApiFetch<RecurringBooking[]>('/bookings/recurring'),
  setRecurring: (id: string, recurring: boolean, recurrenceRule?: string) =>
    staffApiFetch<RecurringBooking>(`/bookings/${id}/recurring`, {
      method: 'PATCH',
      body: JSON.stringify({ recurring, recurrenceRule }),
    }),
};