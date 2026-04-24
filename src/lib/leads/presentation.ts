import { formatDistanceToNowStrict } from "date-fns";
import { vi } from "date-fns/locale";

import type { LeadStatus } from "@/lib/leads/types";

export const PHASE_ONE_OWNER_OPTIONS = [
  "Lê Thu Thảo",
  "Nguyễn Minh",
  "Phạm Lan Anh",
] as const;

export function getLeadStatusClass(status: LeadStatus) {
  switch (status) {
    case "Mới":
      return "bg-tertiary-fixed text-tertiary";
    case "Đang liên hệ":
      return "bg-purple-100 text-purple-700";
    case "Đã báo giá":
      return "bg-primary-fixed text-primary";
    case "Đã chốt":
      return "bg-green-100 text-green-700";
    case "Thất bại":
    default:
      return "bg-gray-100 text-gray-600";
  }
}

export function formatLeadLastContact(value: string | null) {
  if (!value) {
    return "Chưa cập nhật";
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Chưa cập nhật";
  }

  return formatDistanceToNowStrict(parsedDate, {
    addSuffix: true,
    locale: vi,
  });
}
