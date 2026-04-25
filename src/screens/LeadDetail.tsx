"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { Phone, Mail, Facebook, Pencil, Users, PhoneCall, MailIcon, AlertCircle, Info, Star, PlusCircle, CalendarClock } from "lucide-react";
import { useLeadQuery } from "@/hooks/use-leads-query";
import { formatLeadDate, formatLeadLastContact, getLeadStatusClass } from "@/lib/leads/presentation";

const LeadDetail = () => {
  const params = useParams<{ id?: string | string[] }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id ?? "";
  const router = useRouter();
  const { data: lead, isPending, isError } = useLeadQuery(id);

  if (isPending) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-navy">Đang tải khách hàng</h2>
        <p className="text-secondary mb-6">Dữ liệu đang được lấy từ hệ thống. Vui lòng chờ trong giây lát.</p>
      </div>
    );
  }

  if (isError || !lead) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
          <h2 className="text-2xl font-bold text-navy">Không tìm thấy khách hàng</h2>
          <p className="text-secondary mb-6">
            Dữ liệu có thể chưa được lưu hoặc đã bị xóa. Vui lòng quay lại danh sách.
          </p>
          <button 
            onClick={() => router.push("/leads")}
            className="px-6 py-2 bg-primary text-white rounded-lg"
          >
            Quay lại danh sách
          </button>
      </div>
    );
  }

  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="max-w-7xl mx-auto">
        {/* Breadcrumb + CTA */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <nav className="flex items-center gap-2 text-sm font-medium">
            <span className="text-secondary/60 cursor-pointer hover:underline" onClick={() => router.push("/leads")}>Khách hàng</span>
            <span className="text-on-surface-variant/40">›</span>
            <span className="text-navy font-bold">{lead.name}</span>
          </nav>
          <button
            onClick={() => router.push("/sale-guru")}
            className="signature-gradient text-primary-foreground px-6 py-2.5 rounded-lg font-headline font-bold text-sm flex items-center gap-2 shadow-lg hover:shadow-xl transition-all active:scale-95"
          >
            <span>🧠</span>
            Mở Sale Guru AI
          </button>
        </div>

        <div className="grid grid-cols-12 gap-8 items-start">
          {/* Left: Profile */}
          <section className="col-span-12 lg:col-span-4 space-y-6">
            <div className="bg-surface-container-lowest p-6 rounded-xl custom-shadow relative">
              <div className="absolute top-6 right-6">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${getLeadStatusClass(lead.status)}`}>{lead.status}</span>
              </div>
              <div className="flex flex-col items-center text-center mb-8 pt-4">
                <div className="relative mb-4">
                  <div className="w-24 h-24 rounded-2xl shadow-md bg-navy flex items-center justify-center text-primary-foreground text-3xl font-bold font-headline">
                    {getInitials(lead.name)}
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-green-500 w-6 h-6 rounded-full border-4 border-surface-container-lowest" />
                </div>
                <h2 className="text-2xl font-bold text-on-surface font-headline mb-1">{lead.name}</h2>
                <p className="text-secondary font-medium">{lead.company}</p>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-surface-container-low flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center text-navy">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-secondary uppercase tracking-tighter opacity-60">Số điện thoại</p>
                    <p className="text-sm font-semibold text-on-surface">{lead.phone}</p>
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-surface-container-low flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center text-navy">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-secondary uppercase tracking-tighter opacity-60">Email</p>
                    <p className="text-sm font-semibold text-on-surface">{lead.email || "Chưa cập nhật"}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="bg-surface-container-low p-4 rounded-lg">
                    <p className="text-[10px] font-bold text-secondary uppercase tracking-tighter opacity-60 mb-1">Nguồn</p>
                    <div className="flex items-center gap-2">
                      <Facebook className="w-4 h-4 text-blue-600" />
                      <span className="text-sm font-semibold">{lead.source || "Chưa cập nhật"}</span>
                    </div>
                  </div>
                  <div className="bg-surface-container-low p-4 rounded-lg">
                    <p className="text-[10px] font-bold text-secondary uppercase tracking-tighter opacity-60 mb-1">Phụ trách</p>
                    <div className="flex items-center gap-2">
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-container-high text-[9px] font-bold text-navy">
                        {getInitials(lead.ownerName)}
                      </div>
                      <span className="text-sm font-semibold truncate" title={lead.ownerName}>{lead.ownerName}</span>
                    </div>
                  </div>
                  <div className="col-span-2 bg-surface-container-low p-4 rounded-lg">
                    <p className="text-[10px] font-bold text-secondary uppercase tracking-tighter opacity-60 mb-1">Ngày dự kiến chốt</p>
                    <div className="flex items-center gap-2">
                      <CalendarClock className="w-4 h-4 text-primary" />
                      <span className="text-sm font-semibold">{formatLeadDate(lead.expectedCloseDate)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-outline-variant/10">
                <button 
                  onClick={() => router.push("/leads")}
                  className="w-full py-3 rounded-lg border-2 border-primary text-primary font-bold hover:bg-primary-fixed/30 transition-colors"
                >
                  Quay lại danh sách
                </button>
              </div>
            </div>

            {/* Tags */}
            <div className="bg-surface-container-lowest p-6 rounded-xl custom-shadow">
              <h3 className="font-headline font-bold text-sm text-secondary mb-4 uppercase tracking-wider">Phân loại</h3>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-tertiary-fixed text-tertiary text-xs font-bold rounded-full">Đồng bộ</span>
                <span className="px-3 py-1 bg-surface-container-high text-on-surface-variant text-xs font-bold rounded-full cursor-pointer">+ Thêm tag</span>
              </div>
            </div>
          </section>

          {/* Right: Workspace */}
          <section className="col-span-12 lg:col-span-8 space-y-8">
            {/* Tabs */}
            <div className="flex gap-8 border-b border-outline-variant/20 px-2">
              <button className="pb-4 text-primary border-b-2 border-primary font-bold text-sm flex items-center gap-2">
                📊 Tổng quan
              </button>
              <button className="pb-4 text-secondary/60 hover:text-secondary font-medium text-sm flex items-center gap-2">
                🕐 Lịch sử tương tác
              </button>
              <button className="pb-4 text-secondary/60 hover:text-secondary font-medium text-sm flex items-center gap-2">
                📝 Ghi chú
              </button>
            </div>

            {/* Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Pain Points */}
              <div className="md:col-span-2 bg-surface-container-lowest p-6 rounded-2xl custom-shadow border-l-4 border-error">
                <div className="flex items-center gap-3 mb-4">
                  <AlertCircle className="w-5 h-5 text-error" />
                    <h3 className="font-headline font-bold text-lg">Vấn đề đang gặp</h3>
                </div>
                <div className="p-4 bg-surface-container-low rounded-xl">
                  <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-wrap">
                    {lead.problem || "Chưa cập nhật vấn đề khách hàng đang gặp."}
                  </p>
                </div>
              </div>

              <div className="md:col-span-2 bg-surface-container-lowest p-6 rounded-2xl custom-shadow border-l-4 border-primary">
                <div className="flex items-center gap-3 mb-4">
                  <Info className="w-5 h-5 text-primary" />
                  <h3 className="font-headline font-bold text-lg">Thực trạng</h3>
                </div>
                <div className="p-4 bg-surface-container-low rounded-xl">
                  <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-wrap">
                    {lead.currentState || "Chưa cập nhật thực trạng hiện tại."}
                  </p>
                </div>
              </div>

              {/* Goals - Full Width */}
              <div className="md:col-span-2 bg-navy p-6 rounded-2xl shadow-xl text-primary-foreground overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full -mr-16 -mt-16 blur-3xl" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <Star className="w-5 h-5 text-primary-fixed" />
                    <h3 className="font-headline font-bold text-lg">Mục tiêu mong muốn</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white/10 backdrop-blur-md p-3 rounded-lg border border-white/5">
                      <p className="text-[10px] font-bold text-primary-fixed uppercase tracking-widest mb-1">Mục tiêu 1</p>
                      <p className="text-xs font-medium">{lead.notes || "Cập nhật sau"}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Timeline */}
            <div className="bg-surface-container-low/50 rounded-2xl p-8 border border-outline-variant/10">
              <div className="flex justify-between items-center mb-8">
                <h3 className="font-headline font-bold text-xl text-navy">Hoạt động gần đây</h3>
                <button className="text-sm font-bold text-primary flex items-center gap-1 hover:underline">
                  <PlusCircle className="w-4 h-4" /> Thêm tương tác
                </button>
              </div>

              <div className="space-y-8 relative before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-outline-variant/20">
                {/* Auto entry for newly synced lead */}
                <div className="relative pl-10">
                  <div className="absolute left-0 top-0 w-6 h-6 rounded-full bg-primary flex items-center justify-center z-10 border-4 border-background">
                    <Users className="w-3 h-3 text-primary-foreground" />
                  </div>
                  <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm">
                    <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-on-surface">Đồng bộ khách hàng vào hệ thống</h4>
                      <span className="text-xs text-secondary/60">Tạo ngày {formatLeadDate(lead.createdAt)}</span>
                    </div>
                      <p className="text-sm text-on-surface-variant leading-relaxed mb-3">
                      Khách hàng được cập nhật trực tiếp vào cơ sở dữ liệu hệ thống.
                    </p>
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded">THÀNH CÔNG</span>
                  </div>
                </div>

              </div>

              <div className="mt-8 flex justify-center">
                <button className="px-6 py-2 text-sm font-bold text-secondary border border-outline-variant/20 rounded-lg hover:bg-surface-container transition-all uppercase tracking-wider">
                  Xem toàn bộ lịch sử
                </button>
              </div>
            </div>
          </section>
        </div>
    </div>
  );
};

export default LeadDetail;
