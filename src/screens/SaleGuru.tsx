"use client";

import React, { useEffect, useState } from "react";
import { Brain, Sparkles, AtSign, HelpCircle, Shield, CheckCircle, Copy, ChevronDown } from "lucide-react";
import { useLeadsQuery } from "@/hooks/use-leads-query";

const stages = ["Lần đầu tiếp cận", "Nuôi dưỡng", "Xử lý từ chối", "Tư vấn chuyên sâu", "Chốt đơn"];

const SaleGuru = () => {
  const { data: leads = [], isPending, isError, error } = useLeadsQuery();
  const [selectedLeadId, setSelectedLeadId] = useState<string>("");
  const [selectedStage, setSelectedStage] = useState("Nuôi dưỡng");
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (leads.length === 0) {
      if (selectedLeadId) {
        setSelectedLeadId("");
      }
      return;
    }

    const selectedLeadExists = leads.some((lead) => lead.id === selectedLeadId);

    if (!selectedLeadId || !selectedLeadExists) {
      setSelectedLeadId(leads[0].id);
    }
  }, [leads, selectedLeadId]);

  const selectedLead = leads.find(l => l.id === selectedLeadId);
  const notesLength = selectedLead?.notes ? selectedLead.notes.trim().length : 0;
  const isNotesInsufficient = notesLength < 10;

  // Whenever lead changes, reset results
  useEffect(() => {
    setShowResults(false);
  }, [selectedLeadId]);

  if (isPending) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="rounded-xl bg-surface-container-lowest p-6 text-sm text-on-surface-variant custom-shadow">
          Đang tải danh sách khách hàng cho Sale Guru...
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="rounded-xl bg-error-container p-6 text-sm text-on-error-container custom-shadow">
          {(error as Error)?.message || "Không tải được danh sách khách hàng."}
        </div>
      </div>
    );
  }

  const handleGenerate = () => {
    if (!selectedLead) {
      alert("Hệ thống chưa có khách hàng hoặc chưa chọn khách hàng. Vui lòng thêm ở phần Khách Hàng.");
      return;
    }
    setShowResults(true);
  };

  return (
    <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-xl bg-primary-container/10 flex items-center justify-center text-primary-container">
            <Brain className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-2xl font-bold font-headline text-navy">Sale Guru AI</h2>
            <p className="text-sm text-on-surface-variant font-medium">Trợ lý bán hàng thông minh (Phân tích Live)</p>
          </div>
        </div>

        <div className="space-y-10">
          {/* Step 1: Lead Selection */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
              <span className="bg-secondary text-secondary-foreground w-5 h-5 rounded-full flex items-center justify-center text-[10px]">1</span>
              <span>Chọn Lead tiềm năng</span>
            </label>
            <div className="relative">
              <select
                className="w-full bg-surface-container-low border-b-2 border-outline-variant/20 focus:border-primary-container px-4 py-4 rounded-t-lg appearance-none outline-none font-medium text-on-surface transition-all"
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                disabled={leads.length === 0}
              >
                {leads.length === 0 ? (
                  <option value="">Chưa có khách hàng (Vui lòng tạo trước)</option>
                ) : (
                  leads.map((l) => (
                    <option key={l.id} value={l.id}>{l.name} - {l.company || "Cá nhân"}</option>
                  ))
                )}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant pointer-events-none" />
            </div>
            
            {/* Context awareness tip */}
            {selectedLead && (
              <div className="text-sm mt-2 p-3 bg-surface-container-lowest rounded-lg border border-outline-variant/20">
                <p className="font-bold text-navy mb-1">Ghi chú hiện tại của {selectedLead.name}:</p>
                <p className="text-on-surface-variant italic">{selectedLead.notes || "(Trống)"}</p>
                {isNotesInsufficient && (
                  <p className="text-error font-medium mt-1 text-xs">⚠️ Ghi chú quá ngắn, AI có thể không phân tích được chính xác 100%.</p>
                )}
              </div>
            )}
          </div>

          {/* Step 2: Stage Selection */}
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
              <span className="bg-secondary text-secondary-foreground w-5 h-5 rounded-full flex items-center justify-center text-[10px]">2</span>
              <span>Giai đoạn bán hàng mong muốn</span>
            </label>
            <div className="flex flex-wrap gap-3">
              {stages.map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedStage(s)}
                  className={`px-5 py-2.5 rounded-full font-medium text-sm transition-all ${
                    selectedStage === s
                      ? "bg-primary-container text-primary-foreground font-bold shadow-md"
                      : "bg-surface-container-highest text-on-surface hover:bg-primary-container/10 hover:text-primary-container"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* CTA */}
          <button
            onClick={handleGenerate}
            disabled={leads.length === 0}
            className="signature-gradient px-10 py-4 text-primary-foreground rounded-xl font-bold flex items-center gap-3 shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
          >
            <Sparkles className="w-5 h-5" />
            <span>Phân tích & Thấy thần chú AI</span>
          </button>

          {/* Results */}
          {leads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant/30 bg-surface-container-lowest p-6 text-sm text-on-surface-variant">
              Chưa có khách hàng nào để phân tích. Hãy thêm lead trước khi dùng Sale Guru.
            </div>
          ) : showResults && selectedLead && (
            <div className="pt-6 border-t border-outline-variant/10 space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-lg font-bold text-navy">Kịch bản dựa trên "{selectedLead.name}"</h3>
                <span className="px-3 py-1 bg-tertiary-fixed text-tertiary text-[10px] font-bold uppercase rounded-full tracking-tighter">Live Generated</span>
              </div>

              {isNotesInsufficient && (
                <div className="p-4 mb-4 rounded-xl bg-error-container text-on-error-container text-sm">
                  <span className="font-bold">Lưu ý từ AI:</span> Vì dữ liệu "Ghi chú" của khách hàng này khá sơ sài, kịch bản dưới đây mang tính chung chung. Để kịch bản "sát thương" cao hơn, vui lòng thêm pain points vào ghi chú của khách hàng.
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Email template */}
                <div className="bg-surface-container-low rounded-2xl p-6 group">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm">
                      <AtSign className="w-4 h-4" />
                      <span>Mẫu email / tin nhắn mở đầu</span>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-on-surface-variant italic">
                    "Chào {selectedLead.name}, em thấy {selectedLead.company ? `bên ${selectedLead.company}` : "anh/chị"} đang trong giai đoạn {selectedStage.toLowerCase()}. Với nhu cầu hiện tại ({selectedLead.notes ? "anh/chị có chia sẻ là " + selectedLead.notes.substring(0, 50) + "..." : "cần tối ưu hóa"}), em tin rằng giải pháp bên em sẽ giải quyết dứt điểm rào cản này..."
                  </p>
                </div>

                {/* SPIN Questions */}
                <div className="bg-surface-container-low rounded-2xl p-6 group">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-tertiary font-bold text-sm">
                      <HelpCircle className="w-4 h-4" />
                      <span>Câu hỏi khơi gợi (Dựa vào ghi chú)</span>
                    </div>
                  </div>
                  <ul className="text-sm space-y-2 text-on-surface-variant font-medium list-disc pl-4">
                    <li>Gần đây {selectedLead.name} thấy khó khăn lớn nhất trong việc này là gì?</li>
                    <li>Nếu trì hoãn thêm 3 tháng nữa, ảnh hưởng tới ngân sách sẽ ra sao?</li>
                  </ul>
                </div>

                {/* Objection Handling */}
                <div className="md:col-span-2 bg-surface-container-lowest rounded-2xl p-8 custom-shadow border border-outline-variant/10">
                  <div className="flex items-center gap-2 text-secondary font-bold text-sm mb-6">
                    <Shield className="w-4 h-4" />
                    <span>Chiến lược xử lý từ chối ({selectedStage})</span>
                  </div>
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className={`space-y-2 p-4 bg-surface rounded-xl border-l-4 border-primary-container group`}>
                      <span className="text-[10px] font-black text-on-surface-variant uppercase">Giới hạn ngân sách</span>
                      <p className="text-xs text-on-surface font-medium">Nhấn mạnh giá trị lâu dài và khả năng cắt giảm lãng phí tài nguyên hiện tại.</p>
                    </div>
                    <div className={`space-y-2 p-4 bg-surface rounded-xl border-l-4 border-secondary group`}>
                      <span className="text-[10px] font-black text-on-surface-variant uppercase">So sánh đối thủ</span>
                      <p className="text-xs text-on-surface font-medium">Làm nổi bật tính chuyên biệt và dịch vụ hỗ trợ riêng 1-1 cho {selectedLead.company || "anh/chị"}.</p>
                    </div>
                    <div className={`space-y-2 p-4 bg-surface rounded-xl border-l-4 border-tertiary group`}>
                      <span className="text-[10px] font-black text-on-surface-variant uppercase">Chưa sẵn sàng quyết định</span>
                      <p className="text-xs text-on-surface font-medium">Đề xuất chạy thử nghiệm pilot 2 tuần không rủi ro.</p>
                    </div>
                  </div>
                </div>

                {/* Next Action */}
                <div className="md:col-span-2 bg-primary-container/5 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between border border-primary-container/10">
                  <div className="flex items-center gap-4 mb-4 md:mb-0">
                    <div className="w-10 h-10 rounded-full bg-primary-container text-primary-foreground flex items-center justify-center">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-primary-container uppercase tracking-widest">Hành động chốt ngay</p>
                      <p className="text-sm font-semibold text-on-surface">Gọi số <span className="text-primary font-bold">{selectedLead.phone}</span> để mời tham gia Demo trực tiếp lúc 14:00 ngày mai.</p>
                    </div>
                  </div>
                  <button className="bg-primary-container text-primary-foreground px-6 py-2.5 rounded-lg text-sm font-bold shadow-lg flex items-center gap-2 hover:scale-105 transition-transform">
                    <Copy className="w-4 h-4" /> Sao chép hành động
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
    </div>
  );
};

export default SaleGuru;
