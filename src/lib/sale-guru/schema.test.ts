import { describe, expect, it } from "vitest";

import { saleGuruScriptSchema } from "@/lib/sale-guru/schema";

describe("saleGuruScriptSchema", () => {
  it("accepts a valid normalized script", () => {
    expect(() =>
      saleGuruScriptSchema.parse({
        openingMessage:
          "Chào anh Nam, em thấy bên ACME đang cần chuẩn hóa pipeline.",
        spinQuestions: {
          situation: ["Hiện tại team đang xử lý lead bằng cách nào?"],
          problem: ["Điểm nghẽn lớn nhất trong follow-up là gì?"],
          implication: [
            "Nếu tiếp tục như hiện tại thì tỷ lệ rơi lead ảnh hưởng ra sao?",
          ],
          needPayoff: [
            "Nếu team có quy trình rõ hơn thì ưu tiên đầu tiên sẽ là gì?",
          ],
        },
        objectionHandling: [
          {
            objection: "Bên anh chưa ưu tiên lúc này.",
            response:
              "Mình có thể bắt đầu bằng một bước nhỏ để giảm rủi ro thay đổi.",
            followUpQuestion:
              "Nếu chỉ thử trên một nhóm nhỏ thì anh thấy vướng nhất ở đâu?",
          },
          {
            objection: "Ngân sách đang bị siết.",
            response:
              "Có thể ưu tiên use case mang lại hiệu quả nhanh để giảm áp lực chi phí.",
            followUpQuestion:
              "Nếu chỉ chọn một điểm nghẽn để xử lý trước thì anh ưu tiên phần nào?",
          },
        ],
        nextSteps: ["Hẹn lịch gọi 20 phút trong tuần này."],
        personalizationNotes: ["Dựa trên problem và currentState của lead."],
        tone: "consultative",
      }),
    ).not.toThrow();
  });

  it("rejects malformed objection items", () => {
    expect(() =>
      saleGuruScriptSchema.parse({
        openingMessage: "x",
        spinQuestions: {
          situation: ["a"],
          problem: ["b"],
          implication: ["c"],
          needPayoff: ["d"],
        },
        objectionHandling: [{ objection: "Thiếu field" }],
        nextSteps: ["e"],
        personalizationNotes: ["f"],
        tone: "warm",
      }),
    ).toThrow();
  });
});
