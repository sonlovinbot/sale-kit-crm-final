"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  PhoneCall,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";

import {
  useLeadsQuery,
  useMarkLeadContactedNowMutation,
} from "@/hooks/use-leads-query";
import { useSessionProfile } from "@/contexts/ProfileContext";
import { getMiniCrmDashboardMetrics } from "@/lib/dashboard/metrics";
import {
  formatLeadDate,
  formatLeadLastContact,
  getLeadStatusClass,
} from "@/lib/leads/presentation";
import { LEAD_STATUSES, type Lead } from "@/lib/leads/types";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "??";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getDaysUntilClose(lead: Lead) {
  if (!lead.expectedCloseDate) {
    return null;
  }

  const today = new Date();
  const closeDate = new Date(`${lead.expectedCloseDate}T00:00:00`);
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const diff = closeDate.getTime() - todayStart.getTime();

  return Math.round(diff / (24 * 60 * 60 * 1000));
}

const Dashboard = () => {
  const profile = useSessionProfile();
  const { data: leads = [], isPending, isError, error } = useLeadsQuery();
  const markLeadContactedNowMutation = useMarkLeadContactedNowMutation();
  const metrics = useMemo(() => getMiniCrmDashboardMetrics(leads), [leads]);
  const closedLeads = metrics.statusCounts["Chốt"];
  const conversionRate =
    metrics.totalLeads > 0
      ? Math.round((closedLeads / metrics.totalLeads) * 100)
      : 0;
  const dashboardScope =
    profile.role === "leader"
      ? "Dữ liệu toàn team theo phân quyền leader."
      : "Dữ liệu lead bạn đang phụ trách.";

  const kpiData = [
    {
      label: "Tổng lead",
      value: metrics.totalLeads.toString(),
      helper: dashboardScope,
      icon: Users,
      className: "border-navy bg-surface-container-lowest",
    },
    {
      label: "Deal sắp chốt",
      value: metrics.closingSoonLeads.length.toString(),
      helper: "Trong 7 ngày tới",
      icon: CalendarClock,
      className: "border-primary bg-primary-fixed/50",
    },
    {
      label: "Quá hạn follow-up",
      value: metrics.staleFollowUpLeads.length.toString(),
      helper: "Quá 7 ngày chưa liên hệ",
      icon: AlertTriangle,
      className:
        metrics.staleFollowUpLeads.length > 0
          ? "border-error bg-error-container"
          : "border-gray-200 bg-surface-container-lowest",
    },
    {
      label: "Tỷ lệ chốt",
      value: `${conversionRate}%`,
      helper: `${closedLeads} lead đã chốt`,
      icon: TrendingUp,
      className: "border-green-500 bg-green-50",
    },
  ];

  const maxStatusCount = Math.max(...Object.values(metrics.statusCounts), 1);
  const closingSoonLeads = metrics.closingSoonLeads.slice(0, 5);
  const staleFollowUpLeads = metrics.staleFollowUpLeads.slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
            Mini CRM Dashboard
          </p>
          <h2 className="font-headline text-4xl font-bold tracking-tight text-on-surface md:text-5xl">
            Tổng quan pipeline
          </h2>
          <p className="max-w-2xl text-on-surface-variant">
            Theo dõi phân bổ trạng thái, deal cần chốt sớm và lead cần
            follow-up để không bỏ sót cơ hội.
          </p>
        </div>
        <Link
          href="/leads"
          className="inline-flex items-center justify-center rounded-lg bg-surface-container-low px-4 py-2 text-sm font-bold text-on-surface-variant transition-all hover:bg-surface-container-high"
        >
          Xem danh sách lead
        </Link>
      </section>

      {isPending ? (
        <div className="rounded-xl bg-surface-container-lowest p-6 text-sm text-on-surface-variant custom-shadow">
          Đang tải dữ liệu dashboard...
        </div>
      ) : isError ? (
        <div className="rounded-xl bg-error-container p-6 text-sm text-on-error-container custom-shadow">
          {(error as Error)?.message || "Không tải được dữ liệu dashboard."}
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {kpiData.map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-xl border-b-4 p-6 custom-shadow ${kpi.className}`}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="rounded-xl bg-white/70 p-3 text-navy shadow-sm">
                <kpi.icon className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-white/70 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-secondary">
                Live
              </span>
            </div>
            <p className="text-sm font-semibold text-on-surface-variant">
              {kpi.label}
            </p>
            <h3 className="mt-1 font-headline text-4xl font-bold text-on-surface">
              {kpi.value}
            </h3>
            <p className="mt-3 text-xs font-medium text-on-surface-variant">
              {kpi.helper}
            </p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="rounded-xl bg-surface-container-lowest p-6 custom-shadow lg:col-span-5">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-headline text-xl font-bold text-on-surface">
                Lead theo trạng thái
              </h3>
              <p className="text-sm text-on-surface-variant">
                Tổng số lead đang được Supabase trả về theo RLS.
              </p>
            </div>
            <Target className="h-5 w-5 text-primary" />
          </div>

          <div className="space-y-4">
            {LEAD_STATUSES.map((status) => {
              const count = metrics.statusCounts[status];
              const percentage = Math.round((count / maxStatusCount) * 100);

              return (
                <div key={status}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${getLeadStatusClass(status)}`}
                    >
                      {status}
                    </span>
                    <span className="text-sm font-bold text-on-surface">
                      {count}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                    <div
                      className="h-full rounded-full bg-navy transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl bg-surface-container-lowest custom-shadow lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-outline-variant/10 p-6">
            <div>
              <h3 className="font-headline text-xl font-bold text-on-surface">
                Deal sắp chốt trong 7 ngày
              </h3>
              <p className="text-sm text-on-surface-variant">
                Dựa trên ngày dự kiến chốt của lead đang trong pipeline.
              </p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          </div>

          <div className="divide-y divide-surface-container">
            {closingSoonLeads.length === 0 ? (
              <div className="p-8 text-center text-sm text-on-surface-variant">
                Chưa có deal nào có ngày dự kiến chốt trong 7 ngày tới.
              </div>
            ) : (
              closingSoonLeads.map((lead) => {
                const daysUntilClose = getDaysUntilClose(lead);

                return (
                  <Link
                    key={lead.id}
                    href={`/leads/${lead.id}`}
                    className="flex flex-col gap-4 p-5 transition-colors hover:bg-surface-container-low md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy font-headline text-sm font-bold text-primary-foreground">
                        {getInitials(lead.name)}
                      </div>
                      <div>
                        <p className="font-bold text-on-surface">
                          {lead.name}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {lead.company || "Chưa cập nhật công ty"} ·{" "}
                          {lead.ownerName}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 md:justify-end">
                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${getLeadStatusClass(lead.status)}`}
                      >
                        {lead.status}
                      </span>
                      <span className="text-xs font-semibold text-on-surface-variant">
                        {formatLeadDate(lead.expectedCloseDate)}
                      </span>
                      {daysUntilClose !== null ? (
                        <span className="rounded-full bg-primary-fixed px-3 py-1 text-[10px] font-bold text-primary">
                          còn {daysUntilClose} ngày
                        </span>
                      ) : null}
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-surface-container-lowest custom-shadow">
        <div className="flex flex-col justify-between gap-3 border-b border-outline-variant/10 p-6 md:flex-row md:items-center">
          <div>
            <h3 className="font-headline text-xl font-bold text-on-surface">
              Cảnh báo lead quá 7 ngày chưa follow-up
            </h3>
            <p className="text-sm text-on-surface-variant">
              Nếu chưa có lịch sử liên hệ, hệ thống dùng ngày tạo lead làm mốc.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-error-container px-4 py-2 text-xs font-bold text-on-error-container">
            <Clock3 className="h-4 w-4" />
            {metrics.staleFollowUpLeads.length} cần xử lý
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-surface-container-high">
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-outline">
                  Khách hàng
                </th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-outline">
                  Trạng thái
                </th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-outline">
                  Sale phụ trách
                </th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-outline">
                  Liên hệ cuối
                </th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-outline">
                  Quá hạn
                </th>
                <th className="px-5 py-3 text-center text-[10px] font-bold uppercase tracking-widest text-outline">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {staleFollowUpLeads.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-on-surface-variant"
                  >
                    Không có lead quá hạn follow-up.
                  </td>
                </tr>
              ) : (
                staleFollowUpLeads.map(({ lead, daysSinceFollowUp }) => (
                  <tr
                    key={lead.id}
                    className="transition-colors hover:bg-surface-container-low"
                  >
                    <td className="min-w-56 px-5 py-4">
                      <Link
                        href={`/leads/${lead.id}`}
                        className="font-bold text-navy hover:underline"
                      >
                        {lead.name}
                      </Link>
                      <p className="text-xs text-on-surface-variant">
                        {lead.company || "Chưa cập nhật công ty"}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${getLeadStatusClass(lead.status)}`}
                      >
                        {lead.status}
                      </span>
                    </td>
                    <td className="min-w-40 px-5 py-4 text-on-surface-variant">
                      {lead.ownerName}
                    </td>
                    <td className="min-w-36 px-5 py-4 text-on-surface-variant">
                      {formatLeadLastContact(lead.lastContactAt)}
                    </td>
                    <td className="min-w-28 px-5 py-4 font-bold text-error">
                      {daysSinceFollowUp} ngày
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-center">
                        <button
                          type="button"
                          className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs font-bold text-green-700 transition-colors hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-50"
                          onClick={() =>
                            markLeadContactedNowMutation.mutate(lead.id)
                          }
                          disabled={markLeadContactedNowMutation.isPending}
                        >
                          <PhoneCall className="h-4 w-4" />
                          Đã liên hệ
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
