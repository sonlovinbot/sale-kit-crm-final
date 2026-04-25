import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/lib/leads/types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const FOLLOW_UP_OVERDUE_DAYS = 7;
const CLOSING_SOON_DAYS = 7;

const closingPipelineStatuses = new Set<LeadStatus>([
  "Đang tiếp cận",
  "Đã báo giá",
]);

const activeFollowUpStatuses = new Set<LeadStatus>([
  "Mới",
  "Đang tiếp cận",
  "Đã báo giá",
]);

export type StaleFollowUpLead = {
  lead: Lead;
  daysSinceFollowUp: number;
};

export type MiniCrmDashboardMetrics = {
  totalLeads: number;
  statusCounts: Record<LeadStatus, number>;
  closingSoonLeads: Lead[];
  staleFollowUpLeads: StaleFollowUpLead[];
};

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateAtLocalStart(value: string | null) {
  if (!value) {
    return null;
  }

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return startOfLocalDay(parsedDate);
}

function daysBetween(from: Date, to: Date) {
  return Math.floor(
    (startOfLocalDay(to).getTime() - startOfLocalDay(from).getTime()) /
      MS_PER_DAY,
  );
}

export function getMiniCrmDashboardMetrics(
  leads: Lead[],
  now = new Date(),
): MiniCrmDashboardMetrics {
  const today = startOfLocalDay(now);
  const statusCounts = LEAD_STATUSES.reduce(
    (counts, status) => ({
      ...counts,
      [status]: 0,
    }),
    {} as Record<LeadStatus, number>,
  );

  for (const lead of leads) {
    statusCounts[lead.status] += 1;
  }

  const closingSoonLeads = leads
    .filter((lead) => {
      if (!closingPipelineStatuses.has(lead.status)) {
        return false;
      }

      const closeDate = parseDateAtLocalStart(lead.expectedCloseDate);

      if (!closeDate) {
        return false;
      }

      const daysUntilClose = daysBetween(today, closeDate);

      return daysUntilClose >= 0 && daysUntilClose <= CLOSING_SOON_DAYS;
    })
    .sort((a, b) =>
      (a.expectedCloseDate ?? "").localeCompare(b.expectedCloseDate ?? ""),
    );

  const staleFollowUpLeads = leads
    .flatMap((lead): StaleFollowUpLead[] => {
      if (!activeFollowUpStatuses.has(lead.status)) {
        return [];
      }

      const followUpReference =
        parseDateAtLocalStart(lead.lastContactAt) ??
        parseDateAtLocalStart(lead.createdAt);

      if (!followUpReference) {
        return [];
      }

      const daysSinceFollowUp = daysBetween(followUpReference, today);

      if (daysSinceFollowUp <= FOLLOW_UP_OVERDUE_DAYS) {
        return [];
      }

      return [{ lead, daysSinceFollowUp }];
    })
    .sort((a, b) => b.daysSinceFollowUp - a.daysSinceFollowUp);

  return {
    totalLeads: leads.length,
    statusCounts,
    closingSoonLeads,
    staleFollowUpLeads,
  };
}
