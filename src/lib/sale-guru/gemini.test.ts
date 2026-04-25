import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { GEMINI_MODEL, generateSaleGuruScript } from "./gemini";

const validScript = {
  openingMessage: "Chao anh chi",
  spinQuestions: {
    situation: ["Tinh hinh hien tai cua anh chi la gi?"],
    problem: ["Van de lon nhat hien nay la gi?"],
    implication: ["Neu tiep tuc thi anh huong the nao?"],
    needPayoff: ["Neu xu ly duoc thi gia tri nhan duoc la gi?"],
  },
  objectionHandling: [
    {
      objection: "Gia cao",
      response: "Minh co the xem lai gia tri thu ve.",
      followUpQuestion: "Anh chi dang so sanh voi phuong an nao?",
    },
    {
      objection: "Can them thoi gian",
      response: "Minh thong nhat cac tieu chi ra quyet dinh truoc.",
      followUpQuestion: "Dieu kien nao giup anh chi quyet nhanh hon?",
    },
  ],
  nextSteps: ["Hen lich trao doi tiep theo"],
  personalizationNotes: ["Tap trung vao bai toan lead"],
  tone: "Tu van ro rang",
};

const originalFetch = globalThis.fetch;
const originalEnv = { ...process.env };

afterEach(() => {
  globalThis.fetch = originalFetch;
  process.env = { ...originalEnv };
});

test("generateSaleGuruScript calls Gemini API with only GEMINI_API_KEY and structured output", async () => {
  process.env = { GEMINI_API_KEY: "gemini-test-key" };

  let requestUrl = "";
  let requestInit: RequestInit | undefined;

  globalThis.fetch = async (url, init) => {
    requestUrl = String(url);
    requestInit = init;

    return new Response(
      JSON.stringify({
        modelVersion: "gemini-3.1-flash-lite-preview-001",
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify(validScript) }],
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const result = await generateSaleGuruScript({
    system: "System prompt",
    user: "User prompt",
  });

  assert.equal(
    requestUrl,
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent",
  );
  assert.equal((requestInit?.headers as Record<string, string>)["x-goog-api-key"], "gemini-test-key");
  assert.equal((requestInit?.headers as Record<string, string>).Authorization, undefined);

  const body = JSON.parse(String(requestInit?.body));
  assert.deepEqual(body.system_instruction, { parts: [{ text: "System prompt" }] });
  assert.deepEqual(body.contents, [
    { role: "user", parts: [{ text: "User prompt" }] },
  ]);
  assert.equal(body.generationConfig.responseMimeType, "application/json");
  assert.equal(body.generationConfig.responseJsonSchema.type, "object");
  assert.equal(result.model, "gemini-3.1-flash-lite-preview-001");
  assert.deepEqual(result.script, validScript);
});

test("generateSaleGuruScript reports malformed Gemini JSON as SaleGuruOutputFormatError", async () => {
  process.env = { GEMINI_API_KEY: "gemini-test-key" };

  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [{ text: "{\"openingMessage\":\"missing fields\"}" }],
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );

  await assert.rejects(
    generateSaleGuruScript({ system: "System prompt", user: "User prompt" }),
    { name: "SaleGuruOutputFormatError" },
  );
});

test("Gemini model is fixed to Gemini 3.1 Flash-Lite preview", () => {
  assert.equal(GEMINI_MODEL, "gemini-3.1-flash-lite-preview");
});
