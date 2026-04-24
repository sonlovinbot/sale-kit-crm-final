import { createSaleGuruInputSnapshot, isSaleGuruContextThin } from "@/lib/sale-guru/context";
import type { Lead } from "@/lib/leads/types";
import type { SaleGuruInputSnapshot, SaleGuruPrompt, SaleGuruStage } from "@/lib/sale-guru/types";

export { createSaleGuruInputSnapshot, isSaleGuruContextThin };

function formatMaybeValue(value: string | null) {
  if (!value) {
    return "Chưa có";
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : "Chưa có";
}

export function buildSaleGuruPrompt(snapshot: SaleGuruInputSnapshot): SaleGuruPrompt {
  const thinContext = isSaleGuruContextThin(snapshot);

  return {
    system: [
      "Bạn là một trợ lý sales B2B/B2C thực chiến cho đội sales Việt Nam.",
      "Viết bằng tiếng Việt tự nhiên, cụ thể, ngắn gọn nhưng hữu dụng.",
      "Chỉ được dùng dữ liệu trong context được cung cấp, không bịa thêm thông tin doanh nghiệp hoặc nhu cầu chưa có.",
      "Phải trả về JSON hợp lệ, không markdown, không prose ngoài JSON.",
      "JSON phải có các key: openingMessage, spinQuestions, objectionHandling, nextSteps, personalizationNotes, tone.",
      "spinQuestions phải gồm situation, problem, implication, needPayoff; mỗi key là mảng string.",
      "objectionHandling phải có từ 2 đến 3 mục; mỗi mục gồm objection, response, followUpQuestion.",
      "nextSteps là mảng gợi ý hành động tiếp theo thực tế cho sale.",
      "Nếu dữ liệu mỏng, hãy giữ nội dung trung tính và ghi rõ trong personalizationNotes rằng dữ liệu cá nhân hóa còn hạn chế.",
    ].join(" "),
    user: JSON.stringify(
      {
        lead: {
          id: snapshot.id,
          name: snapshot.name,
          company: formatMaybeValue(snapshot.company),
          phone: formatMaybeValue(snapshot.phone),
          email: formatMaybeValue(snapshot.email),
          problem: formatMaybeValue(snapshot.problem),
          currentState: formatMaybeValue(snapshot.currentState),
          notes: formatMaybeValue(snapshot.notes),
          status: snapshot.status,
          lastContactAt: snapshot.lastContactAt,
          expectedCloseDate: snapshot.expectedCloseDate,
          ownerName: snapshot.ownerName,
        },
        selectedStage: snapshot.selectedStage,
        contextQuality: thinContext ? "low" : "good",
        outputRequirements: {
          openingMessage: "string",
          spinQuestions: {
            situation: ["string"],
            problem: ["string"],
            implication: ["string"],
            needPayoff: ["string"],
          },
          objectionHandling: [
            {
              objection: "string",
              response: "string",
              followUpQuestion: "string",
            },
          ],
          nextSteps: ["string"],
          personalizationNotes: ["string"],
          tone: "string",
        },
      },
      null,
      2,
    ),
  };
}

export function buildSaleGuruPromptFromLead(lead: Lead, stage: SaleGuruStage) {
  return buildSaleGuruPrompt(createSaleGuruInputSnapshot(lead, stage));
}
