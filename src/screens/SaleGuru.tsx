"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AtSign,
  Brain,
  CheckCircle,
  ChevronDown,
  Copy,
  HelpCircle,
  Shield,
  Sparkles,
} from "lucide-react";

import { useLeadsQuery } from "@/hooks/use-leads-query";
import {
  useGenerateSaleGuruMutation,
  useSaleGuruGenerationsQuery,
} from "@/hooks/use-sale-guru-query";
import { formatLeadDate } from "@/lib/leads/presentation";
import { isSaleGuruContextThin } from "@/lib/sale-guru/prompt";
import {
  SALE_GURU_STAGES,
  type SaleGuruGeneration,
  type SaleGuruStage,
} from "@/lib/sale-guru/types";

const VISIBLE_SALE_GURU_STAGES = SALE_GURU_STAGES.filter(
  (stage) => stage !== "Tư vấn",
);

function formatGenerationDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function SaleGuru() {
  const { data: leads = [], isPending, isError, error } = useLeadsQuery();
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [selectedStage, setSelectedStage] =
    useState<SaleGuruStage>("Chăm sóc");
  const [activeGeneration, setActiveGeneration] =
    useState<SaleGuruGeneration | null>(null);
  const [copyFeedback, setCopyFeedback] = useState("");

  const selectedLead =
    leads.find((lead) => lead.id === selectedLeadId) ?? null;

  const {
    data: generations = [],
    isPending: isHistoryPending,
    isError: isHistoryError,
    error: historyError,
  } = useSaleGuruGenerationsQuery(selectedLeadId);
  const generateMutation = useGenerateSaleGuruMutation();

  useEffect(() => {
    if (leads.length === 0) {
      setSelectedLeadId("");
      return;
    }

    const selectedLeadExists = leads.some((lead) => lead.id === selectedLeadId);

    if (!selectedLeadId || !selectedLeadExists) {
      setSelectedLeadId(leads[0].id);
    }
  }, [leads, selectedLeadId]);

  useEffect(() => {
    setActiveGeneration((current) => {
      if (!selectedLeadId) {
        return null;
      }

      if (current && generations.some((generation) => generation.id === current.id)) {
        return current;
      }

      return generations[0] ?? null;
    });
  }, [generations, selectedLeadId]);

  useEffect(() => {
    if (!copyFeedback) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setCopyFeedback("");
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [copyFeedback]);

  async function handleGenerate() {
    if (!selectedLeadId) {
      return;
    }

    const generation = await generateMutation.mutateAsync({
      leadId: selectedLeadId,
      stage: selectedStage,
    });

    setActiveGeneration(generation);
  }

  async function handleCopy(value: string) {
    if (!navigator?.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(value);
    setCopyFeedback("Đã sao chép");
  }

  if (isPending) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="rounded-xl bg-surface-container-lowest p-6 text-sm text-on-surface-variant custom-shadow">
          Đang tải danh sách khách hàng cho Sale Guru...
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="rounded-xl bg-error-container p-6 text-sm text-on-error-container custom-shadow">
          {(error as Error)?.message || "Không tải được danh sách khách hàng."}
        </div>
      </div>
    );
  }

  const lowContext = selectedLead
    ? isSaleGuruContextThin({
        problem: selectedLead.problem,
        currentState: selectedLead.currentState,
        notes: selectedLead.notes,
      })
    : false;

  const mutationError = generateMutation.error as Error | null;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-primary-container/10 flex items-center justify-center text-primary-container">
          <Brain className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-2xl font-bold font-headline text-navy">
            Sale Guru AI
          </h2>
          <p className="text-sm text-on-surface-variant font-medium">
            Sinh kịch bản bán hàng cá nhân hóa từ dữ liệu lead đang có.
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_360px]">
        <section className="space-y-6">
          <div className="rounded-3xl bg-surface-container-low p-6 custom-shadow space-y-6">
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
                <span className="bg-secondary text-secondary-foreground w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                  1
                </span>
                <span>Chọn lead</span>
              </label>
              <div className="relative">
                <select
                  aria-label="Chọn lead"
                  className="w-full bg-surface-container-lowest border-b-2 border-outline-variant/20 focus:border-primary-container px-4 py-4 rounded-t-lg appearance-none outline-none font-medium text-on-surface transition-all"
                  value={selectedLeadId}
                  onChange={(event) => setSelectedLeadId(event.target.value)}
                  disabled={leads.length === 0}
                >
                  {leads.length === 0 ? (
                    <option value="">Chưa có khách hàng</option>
                  ) : (
                    leads.map((lead) => (
                      <option key={lead.id} value={lead.id}>
                        {lead.name} - {lead.company || "Cá nhân"}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant pointer-events-none" />
              </div>
            </div>

            <div className="space-y-4">
              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
                <span className="bg-secondary text-secondary-foreground w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                  2
                </span>
                <span>Chọn giai đoạn</span>
              </label>
              <div className="flex flex-wrap gap-3">
                {VISIBLE_SALE_GURU_STAGES.map((stage) => (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => setSelectedStage(stage)}
                    className={`px-5 py-2.5 rounded-full font-medium text-sm transition-all ${
                      selectedStage === stage
                        ? "bg-primary-container text-primary-foreground font-bold shadow-md"
                        : "bg-surface-container-highest text-on-surface hover:bg-primary-container/10 hover:text-primary-container"
                    }`}
                  >
                    {stage}
                  </button>
                ))}
              </div>
            </div>

            {selectedLead ? (
              <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-navy">
                      {selectedLead.name}
                      {selectedLead.company ? ` • ${selectedLead.company}` : ""}
                    </p>
                    <p className="text-sm text-on-surface-variant">
                      Sale phụ trách: {selectedLead.ownerName}
                    </p>
                  </div>
                  <span className="rounded-full bg-primary-container/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-primary-container">
                    {selectedLead.status}
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-2 text-sm">
                  <p className="text-on-surface-variant">
                    <span className="font-semibold text-on-surface">Vấn đề:</span>{" "}
                    {selectedLead.problem || "Chưa có"}
                  </p>
                  <p className="text-on-surface-variant">
                    <span className="font-semibold text-on-surface">Thực trạng:</span>{" "}
                    {selectedLead.currentState || "Chưa có"}
                  </p>
                  <p className="text-on-surface-variant">
                    <span className="font-semibold text-on-surface">Lần liên hệ cuối:</span>{" "}
                    {formatLeadDate(selectedLead.lastContactAt)}
                  </p>
                  <p className="text-on-surface-variant">
                    <span className="font-semibold text-on-surface">Dự kiến chốt:</span>{" "}
                    {formatLeadDate(selectedLead.expectedCloseDate)}
                  </p>
                </div>
                <p className="text-sm text-on-surface-variant">
                  <span className="font-semibold text-on-surface">Ghi chú:</span>{" "}
                  {selectedLead.notes || "Chưa có"}
                </p>
              </div>
            ) : null}

            {lowContext ? (
              <div className="rounded-2xl bg-error-container text-on-error-container p-4 text-sm flex items-start gap-3">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <p>
                  Dữ liệu lead còn mỏng. Kịch bản AI vẫn sinh được nhưng sẽ thiên
                  về hướng tổng quát hơn.
                </p>
              </div>
            ) : null}

            {mutationError ? (
              <div className="rounded-2xl bg-error-container text-on-error-container p-4 text-sm">
                {mutationError.message}
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleGenerate}
              disabled={!selectedLeadId || generateMutation.isPending}
              className="signature-gradient px-8 py-4 text-primary-foreground rounded-xl font-bold flex items-center gap-3 shadow-xl hover:scale-[1.01] active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              <Sparkles className="w-5 h-5" />
              <span>
                {generateMutation.isPending
                  ? "Đang sinh kịch bản..."
                  : "Sinh kịch bản"}
              </span>
            </button>
          </div>

          {leads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant/30 bg-surface-container-lowest p-6 text-sm text-on-surface-variant">
              Chưa có khách hàng nào để phân tích. Hãy thêm lead trước khi dùng
              Sale Guru.
            </div>
          ) : activeGeneration ? (
            <section className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-headline text-lg font-bold text-navy">
                    Kịch bản cho {activeGeneration.inputSnapshot.name}
                  </h3>
                  <p className="text-sm text-on-surface-variant">
                    {activeGeneration.stage} •{" "}
                    {formatGenerationDate(activeGeneration.createdAt)} •{" "}
                    {activeGeneration.model}
                  </p>
                </div>
                {copyFeedback ? (
                  <span className="text-xs font-semibold text-primary-container">
                    {copyFeedback}
                  </span>
                ) : null}
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <article className="rounded-2xl bg-surface-container-low p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm">
                      <AtSign className="w-4 h-4" />
                      <span>Mẫu mở đầu</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(activeGeneration.outputScript.openingMessage)
                      }
                      className="text-on-surface-variant hover:text-primary-container"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="mt-4 text-sm leading-7 text-on-surface">
                    {activeGeneration.outputScript.openingMessage}
                  </p>
                </article>

                <article className="rounded-2xl bg-surface-container-low p-6">
                  <div className="flex items-center gap-2 text-tertiary font-bold text-sm">
                    <HelpCircle className="w-4 h-4" />
                    <span>Câu hỏi SPIN</span>
                  </div>
                  <div className="mt-4 space-y-4 text-sm text-on-surface">
                    <div>
                      <p className="font-semibold">Situation</p>
                      <ul className="mt-2 space-y-1 text-on-surface-variant">
                        {activeGeneration.outputScript.spinQuestions.situation.map(
                          (item) => (
                            <li key={item}>• {item}</li>
                          ),
                        )}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold">Problem</p>
                      <ul className="mt-2 space-y-1 text-on-surface-variant">
                        {activeGeneration.outputScript.spinQuestions.problem.map(
                          (item) => (
                            <li key={item}>• {item}</li>
                          ),
                        )}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold">Implication</p>
                      <ul className="mt-2 space-y-1 text-on-surface-variant">
                        {activeGeneration.outputScript.spinQuestions.implication.map(
                          (item) => (
                            <li key={item}>• {item}</li>
                          ),
                        )}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold">Need-payoff</p>
                      <ul className="mt-2 space-y-1 text-on-surface-variant">
                        {activeGeneration.outputScript.spinQuestions.needPayoff.map(
                          (item) => (
                            <li key={item}>• {item}</li>
                          ),
                        )}
                      </ul>
                    </div>
                  </div>
                </article>

                <article className="rounded-2xl bg-surface-container-low p-6 md:col-span-2">
                  <div className="flex items-center gap-2 text-secondary font-bold text-sm">
                    <Shield className="w-4 h-4" />
                    <span>Xử lý từ chối</span>
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {activeGeneration.outputScript.objectionHandling.map((item) => (
                      <div
                        key={item.objection}
                        className="rounded-2xl bg-surface p-4 border border-outline-variant/20"
                      >
                        <p className="text-xs font-black uppercase tracking-wide text-on-surface-variant">
                          {item.objection}
                        </p>
                        <p className="mt-3 text-sm text-on-surface">
                          {item.response}
                        </p>
                        <p className="mt-3 text-sm text-primary-container font-medium">
                          {item.followUpQuestion}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="rounded-2xl bg-primary-container/5 p-6 border border-primary-container/10 md:col-span-2">
                  <div className="flex items-center gap-2 text-primary-container font-bold text-sm">
                    <CheckCircle className="w-4 h-4" />
                    <span>Gợi ý bước tiếp theo</span>
                  </div>
                  <ul className="mt-4 space-y-2 text-sm text-on-surface">
                    {activeGeneration.outputScript.nextSteps.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                  <div className="mt-5 rounded-xl bg-surface p-4 text-sm text-on-surface-variant">
                    <p className="font-semibold text-on-surface">Ghi chú cá nhân hóa</p>
                    <ul className="mt-2 space-y-1">
                      {activeGeneration.outputScript.personalizationNotes.map(
                        (item) => (
                          <li key={item}>• {item}</li>
                        ),
                      )}
                    </ul>
                  </div>
                </article>
              </div>
            </section>
          ) : (
            <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-6 text-sm text-on-surface-variant">
              Chọn lead, chọn giai đoạn rồi bấm <strong>Sinh kịch bản</strong> để
              nhận nội dung AI cá nhân hóa.
            </div>
          )}
        </section>

        <aside className="rounded-3xl bg-surface-container-low p-6 custom-shadow space-y-4 h-fit">
          <div>
            <h3 className="font-headline text-lg font-bold text-navy">
              Lịch sử sinh gần đây
            </h3>
            <p className="text-sm text-on-surface-variant">
              Mỗi lần sinh là một snapshot bất biến theo lead đang chọn.
            </p>
          </div>

          {isHistoryPending ? (
            <div className="rounded-2xl bg-surface-container-lowest p-4 text-sm text-on-surface-variant">
              Đang tải lịch sử kịch bản...
            </div>
          ) : isHistoryError ? (
            <div className="rounded-2xl bg-error-container p-4 text-sm text-on-error-container">
              {(historyError as Error)?.message || "Không tải được lịch sử."}
            </div>
          ) : generations.length === 0 ? (
            <div className="rounded-2xl bg-surface-container-lowest p-4 text-sm text-on-surface-variant">
              Lead này chưa có lần sinh nào.
            </div>
          ) : (
            <div className="space-y-3">
              {generations.map((generation) => {
                const isActive = activeGeneration?.id === generation.id;

                return (
                  <button
                    key={generation.id}
                    type="button"
                    onClick={() => setActiveGeneration(generation)}
                    className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                      isActive
                        ? "border-primary-container bg-primary-container/10"
                        : "border-outline-variant/20 bg-surface-container-lowest hover:bg-surface"
                    }`}
                  >
                    <p className="font-semibold text-on-surface">
                      {generation.stage}
                    </p>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      {formatGenerationDate(generation.createdAt)}
                    </p>
                    <p className="mt-2 text-xs text-on-surface-variant line-clamp-2">
                      {generation.outputScript.openingMessage}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default SaleGuru;
