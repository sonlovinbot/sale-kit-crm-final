export type LeadStatus =
  | "Mới"
  | "Đang tiếp cận"
  | "Đã báo giá"
  | "Chốt"
  | "Mất";

export const LEAD_STATUSES: readonly LeadStatus[] = [
  "Mới",
  "Đang tiếp cận",
  "Đã báo giá",
  "Chốt",
  "Mất",
] as const;

export type Lead = {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  problem: string;
  currentState: string;
  source: string;
  status: LeadStatus;
  notes: string;
  ownerId: string;
  ownerName: string;
  lastContactAt: string | null;
  expectedCloseDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LeadFormValues = {
  name: string;
  company: string;
  phone: string;
  email: string;
  problem: string;
  currentState: string;
  source: string;
  status: LeadStatus;
  notes: string;
  ownerId: string;
  ownerName: string;
  expectedCloseDate: string;
};
