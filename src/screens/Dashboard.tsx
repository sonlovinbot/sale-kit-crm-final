"use client";

import React from "react";
import { Users, FileText, Handshake, AlertTriangle, Calendar, Download } from "lucide-react";
import { useLeadsQuery } from "@/hooks/use-leads-query";
import { formatLeadLastContact, getLeadStatusClass } from "@/lib/leads/presentation";

const Dashboard = () => {
  const { data: leads = [], isPending, isError, error } = useLeadsQuery();

  const totalLeads = leads.length;
  const processingLeads = leads.filter(l => l.status === "Đang liên hệ" || l.status === "Đã báo giá").length;
  const closingLeads = leads.filter(l => l.status === "Đã chốt").length;
  const newLeads = leads.filter(l => l.status === "Mới").length;

  const kpiData = [
    {
      label: "Tổng khách hàng",
      value: totalLeads.toString(),
      badge: "Tất cả",
      badgeClass: "text-green-600 bg-green-50",
      icon: Users,
      iconBg: "bg-secondary/10 text-secondary",
      borderColor: "border-navy",
    },
    {
      label: "Đang xử lý / Báo giá",
      value: processingLeads.toString(),
      badge: "Đang follow",
      badgeClass: "text-on-surface-variant bg-surface-container",
      icon: FileText,
      iconBg: "bg-tertiary/10 text-tertiary",
      borderColor: "border-tertiary",
    },
    {
      label: "Đã chốt",
      value: closingLeads.toString(),
      badge: "Thành công",
      badgeClass: "text-primary bg-primary-fixed",
      icon: Handshake,
      iconBg: "bg-primary/10 text-primary",
      borderColor: "border-primary",
    },
    {
      label: "Khách hàng mới",
      value: newLeads.toString(),
      badge: "Cần tiếp cận",
      badgeClass: newLeads > 0 ? "text-error bg-error-foreground/50" : "text-gray-500 bg-gray-100",
      icon: AlertTriangle,
      iconBg: newLeads > 0 ? "bg-error text-error-foreground" : "bg-gray-200 text-gray-500",
      borderColor: newLeads > 0 ? "border-error" : "border-gray-200",
      cardBg: newLeads > 0 ? "bg-error-container" : "bg-surface-container-lowest",
      labelClass: newLeads > 0 ? "font-bold text-on-error-container" : "text-on-surface-variant",
      valueClass: newLeads > 0 ? "text-on-error-container" : "text-on-surface",
    },
  ];

  const deals = leads.filter(l => l.status === "Đã chốt").map(l => ({
    initials: l.name.slice(0, 2).toUpperCase(),
    bg: "bg-surface-container-high",
    name: l.name,
    person: l.ownerName,
    value: "Đang cập nhật...",
    status: l.status,
    statusClass: getLeadStatusClass(l.status),
    date: formatLeadLastContact(l.lastContactAt),
  }));

  const activities = leads.slice(0, 4).map(l => ({
    name: l.ownerName,
    action: `Đã cập nhật trạng thái (${l.status}) cho`,
    target: l.name,
    time: formatLeadLastContact(l.lastContactAt),
    color: "border-primary",
    isAI: false
  }));

  if (activities.length > 0) {
    activities.unshift({
      name: "Sale Guru AI",
      action: `Đã sẵn sàng phân tích ${leads.length} leads trong hệ thống`,
      target: "",
      time: "Vừa xong",
      color: "border-outline-variant",
      isAI: true
    });
  }

  return (
    <div className="space-y-10 max-w-7xl mx-auto">
        {/* Welcome */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-primary font-bold tracking-widest text-[10px] uppercase">BẢNG ĐIỀU KHIỂN CHIẾN LƯỢC</p>
            <h2 className="text-4xl md:text-5xl font-bold font-headline text-on-surface tracking-tight">Chào buổi sáng, Minh!</h2>
            <p className="text-on-surface-variant text-lg">Hệ thống đã sẵn sàng cho dữ liệu mới.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button className="bg-surface-container-low px-4 py-2 rounded-lg font-medium text-on-surface-variant flex items-center gap-2 hover:bg-surface-container-high transition-all">
              <Calendar className="w-4 h-4" /> 7 ngày qua
            </button>
            <button className="bg-surface-container-low px-4 py-2 rounded-lg font-medium text-on-surface-variant flex items-center gap-2 hover:bg-surface-container-high transition-all">
              <Download className="w-4 h-4" /> Xuất báo cáo
            </button>
          </div>
        </section>

        {isPending ? (
          <div className="rounded-xl bg-surface-container-lowest p-6 text-sm text-on-surface-variant custom-shadow">
            Đang tải dữ liệu leads...
          </div>
        ) : isError ? (
          <div className="rounded-xl bg-error-container p-6 text-sm text-on-error-container custom-shadow">
            {(error as Error)?.message || "Không tải được dữ liệu leads."}
          </div>
        ) : null}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {kpiData.map((kpi) => (
            <div
              key={kpi.label}
              className={`${kpi.cardBg || "bg-surface-container-lowest"} p-6 rounded-xl custom-shadow border-b-4 ${kpi.borderColor}`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`p-2 rounded-lg ${kpi.iconBg}`}>
                  <kpi.icon className="w-5 h-5" />
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded ${kpi.badgeClass}`}>{kpi.badge}</span>
              </div>
              <p className={`text-sm font-medium mb-1 ${kpi.labelClass || "text-on-surface-variant"}`}>{kpi.label}</p>
              <h3 className={`text-3xl font-bold font-headline ${kpi.valueClass || "text-on-surface"}`}>{kpi.value}</h3>
            </div>
          ))}
        </section>

        {/* Main Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Deals Table */}
          <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl custom-shadow overflow-hidden">
            <div className="p-6 flex justify-between items-center">
              <h3 className="text-xl font-bold font-headline text-on-surface">Khách hàng Đã Chốt</h3>
              <a className="text-sm font-bold text-primary hover:underline cursor-pointer">Xem tất cả</a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-high">
                    <th className="px-6 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Khách hàng</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Giá trị (Tạm tính)</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Trạng thái</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Ngày chốt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container">
                  {deals.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant">
                        Chưa có khách hàng nào được chốt.
                      </td>
                    </tr>
                  ) : deals.map((deal) => (
                    <tr key={deal.name} className="hover:bg-surface-container-low transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full ${deal.bg} flex items-center justify-center font-bold text-xs`}>
                             {deal.initials}
                           </div>
                           <div>
                             <p className="text-sm font-bold text-on-surface">{deal.name}</p>
                             <p className="text-xs text-on-surface-variant">{deal.person}</p>
                           </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-on-surface">{deal.value}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${deal.statusClass}`}>{deal.status}</span>
                      </td>
                      <td className="px-6 py-4 text-xs text-on-surface-variant">{deal.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-surface-container-lowest rounded-xl custom-shadow p-6">
              <h3 className="text-xl font-bold font-headline text-on-surface mb-6">Hoạt động đội ngũ gần đây</h3>
              <div className="relative space-y-8">
                {activities.length === 0 ? (
                  <div className="py-4 text-center text-sm text-on-surface-variant">Chưa có hoạt động nào. Hãy thêm khách hàng mới!</div>
                ) : (
                  <div className="before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-primary/50 before:to-transparent">
                    {activities.map((a, i) => (
                      <div key={i} className="relative flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className={`z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-lowest border-2 ${a.color} shadow-sm`}>
                            {a.isAI ? (
                              <span className="text-outline text-sm">✨</span>
                            ) : (
                              <span className="font-bold text-xs text-on-surface">{a.name.charAt(0)}</span>
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-on-surface">{a.name}</p>
                            <p className="text-xs text-on-surface-variant">
                              {a.action} {a.target && <strong>{a.target}</strong>}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-medium text-on-surface-variant whitespace-nowrap">{a.time}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button disabled={activities.length === 0} className="w-full mt-8 py-3 text-sm font-bold text-navy bg-surface-container rounded-lg hover:bg-surface-container-high transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                Xem tất cả hoạt động
              </button>
            </div>

            {/* Promo Card */}
            <div className="relative overflow-hidden rounded-xl bg-navy p-6 text-primary-foreground custom-shadow">
              <div className="relative z-10 space-y-3">
                <h4 className="text-lg font-bold font-headline">Bạn muốn tăng tốc doanh số?</h4>
                <p className="text-xs text-secondary-fixed leading-relaxed">Sử dụng AI Insight để phân tích các ghi chú từ khách hàng và tạo kịch bản chốt đơn.</p>
                <button onClick={() => window.location.href='/sale-guru'} className="mt-2 bg-surface-container-lowest text-navy font-bold px-4 py-2 rounded-lg text-sm flex items-center gap-2">
                  Khám phá AI →
                </button>
              </div>
              <div className="absolute -right-4 -bottom-4 opacity-10 text-8xl">🧠</div>
            </div>
          </div>
        </section>
    </div>
  );
};

export default Dashboard;
