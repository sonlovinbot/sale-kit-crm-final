export type LeadStatus =
  | "Mới"
  | "Đang liên hệ"
  | "Đã báo giá"
  | "Đã chốt"
  | "Thất bại";

export type Lead = {
  id: string;
  name: string;
  company: string;
  phone: string;
  status: LeadStatus;
  notes: string;
  ownerId: string | null;
  ownerName: string;
  lastContactAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LeadFormValues = {
  name: string;
  company: string;
  phone: string;
  status: LeadStatus;
  notes: string;
  ownerId: string;
  ownerName: string;
};
