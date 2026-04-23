import type { Lead } from "@/lib/leads/types";
import type { SaleGuruInputSnapshot, SaleGuruStage } from "@/lib/sale-guru/types";

function getTrimmedLength(value: string) {
  return value.trim().length;
}

export function createSaleGuruInputSnapshot(
  lead: Lead,
  stage: SaleGuruStage,
): SaleGuruInputSnapshot {
  return {
    id: lead.id,
    name: lead.name,
    company: lead.company,
    phone: lead.phone,
    email: lead.email,
    problem: lead.problem,
    currentState: lead.currentState,
    notes: lead.notes,
    status: lead.status,
    lastContactAt: lead.lastContactAt,
    expectedCloseDate: lead.expectedCloseDate,
    ownerId: lead.ownerId,
    ownerName: lead.ownerName,
    selectedStage: stage,
  };
}

export function isSaleGuruContextThin(
  context: Pick<Lead, "problem" | "currentState" | "notes">,
) {
  const problemLength = getTrimmedLength(context.problem);
  const currentStateLength = getTrimmedLength(context.currentState);
  const notesLength = getTrimmedLength(context.notes);

  return problemLength === 0 && currentStateLength === 0 && notesLength < 20;
}
