"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus, Filter, Pencil, Trash2, PhoneCall } from "lucide-react";
import {
  useDeleteLeadMutation,
  useLeadsQuery,
  useMarkLeadContactedNowMutation,
  useUpdateLeadStatusMutation,
} from "@/hooks/use-leads-query";
import { useProfilesQuery } from "@/hooks/use-profiles-query";
import { useLeadModal } from "@/contexts/LeadContext";
import { useSessionProfile } from "@/contexts/ProfileContext";
import {
  formatLeadDate,
  formatLeadLastContact,
  getLeadStatusClass,
} from "@/lib/leads/presentation";
import { LEAD_STATUSES } from "@/lib/leads/types";
import type { Lead, LeadStatus } from "@/lib/leads/types";
import { toOwnerOptions, type OwnerOption } from "@/lib/profiles/api";

function getOwnerInitials(ownerName: string) {
  const parts = ownerName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "??";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function mergeOwnerOptions(profiles: OwnerOption[], leads: Lead[]) {
  const ownerMap = new Map(profiles.map((owner) => [owner.value, owner]));

  for (const lead of leads) {
    if (!ownerMap.has(lead.ownerId)) {
      ownerMap.set(lead.ownerId, {
        label: lead.ownerName,
        value: lead.ownerId,
      });
    }
  }

  return [...ownerMap.values()].sort((a, b) =>
    a.label.localeCompare(b.label, "vi"),
  );
}

function toDateInputValue(value: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isDateWithinRange(value: string | null, from: string, to: string) {
  if (!from && !to) {
    return true;
  }

  const dateValue = toDateInputValue(value);

  if (!dateValue) {
    return false;
  }

  return (!from || dateValue >= from) && (!to || dateValue <= to);
}

const Leads = () => {
  const router = useRouter();
  const profile = useSessionProfile();
  const { data: leads = [], isPending, isError, error } = useLeadsQuery();
  const isLeader = profile.role === "leader";
  const { data: profiles = [], isPending: isProfilesPending } =
    useProfilesQuery({ enabled: isLeader });
  const deleteLeadMutation = useDeleteLeadMutation();
  const updateLeadStatusMutation = useUpdateLeadStatusMutation();
  const markLeadContactedNowMutation = useMarkLeadContactedNowMutation();
  const { openModal } = useLeadModal();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [createdFromFilter, setCreatedFromFilter] = useState("");
  const [createdToFilter, setCreatedToFilter] = useState("");
  const [lastContactFromFilter, setLastContactFromFilter] = useState("");
  const [lastContactToFilter, setLastContactToFilter] = useState("");

  const ownerOptions = useMemo(
    () => mergeOwnerOptions(toOwnerOptions(profiles), leads),
    [profiles, leads],
  );

  const sourceOptions = useMemo(() => {
    const sources = new Set(
      leads
        .map((lead) => lead.source.trim())
        .filter((source) => source.length > 0),
    );

    return [...sources].sort((a, b) => a.localeCompare(b, "vi"));
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return leads.filter((lead) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        lead.name.toLowerCase().includes(normalizedSearch);
      const matchesStatus =
        statusFilter === "all" || lead.status === statusFilter;
      const matchesOwner =
        !isLeader || ownerFilter === "all" || lead.ownerId === ownerFilter;
      const matchesSource =
        sourceFilter === "all" || lead.source.trim() === sourceFilter;
      const matchesCreatedAt = isDateWithinRange(
        lead.createdAt,
        createdFromFilter,
        createdToFilter,
      );
      const matchesLastContactAt = isDateWithinRange(
        lead.lastContactAt,
        lastContactFromFilter,
        lastContactToFilter,
      );

      return (
        matchesSearch &&
        matchesStatus &&
        matchesOwner &&
        matchesSource &&
        matchesCreatedAt &&
        matchesLastContactAt
      );
    });
  }, [
    createdFromFilter,
    createdToFilter,
    isLeader,
    lastContactFromFilter,
    lastContactToFilter,
    leads,
    ownerFilter,
    searchTerm,
    sourceFilter,
    statusFilter,
  ]);

  const hasActiveFilters =
    searchTerm.trim().length > 0 ||
    statusFilter !== "all" ||
    sourceFilter !== "all" ||
    createdFromFilter !== "" ||
    createdToFilter !== "" ||
    lastContactFromFilter !== "" ||
    lastContactToFilter !== "" ||
    (isLeader && ownerFilter !== "all");

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setOwnerFilter("all");
    setSourceFilter("all");
    setCreatedFromFilter("");
    setCreatedToFilter("");
    setLastContactFromFilter("");
    setLastContactToFilter("");
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Bạn có chắc muốn xóa khách hàng này?")) {
      deleteLeadMutation.mutate(id);
    }
  };

  return (
    <div className="max-w-7xl mx-auto w-full space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <nav className="flex items-center gap-2 text-xs font-label font-medium text-outline uppercase tracking-wider mb-2">
              <span>CRM</span>
              <span>›</span>
              <span className="text-primary-container">Khách hàng</span>
            </nav>
            <h2 className="text-4xl font-headline font-bold text-navy">Danh sách khách hàng</h2>
          </div>
          <button
            onClick={() => openModal()}
            className="signature-gradient text-primary-foreground px-6 py-3 rounded-lg font-bold shadow-lg flex items-center justify-center gap-2 hover:shadow-xl active:scale-95 transition-all"
          >
            <UserPlus className="w-5 h-5" />
            <span>+ Thêm khách hàng</span>
          </button>
        </div>

        {/* Filters */}
        <div className="space-y-5 rounded-xl bg-surface-container-lowest p-5 custom-shadow">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
              <input
                className="w-full rounded-lg border-none bg-surface-container-low py-3 pl-12 pr-4 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-container/30"
                placeholder="Tìm theo tên khách..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <div className="lg:col-span-2">
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-tighter text-outline">Trạng thái</label>
              <select
                className="w-full rounded-lg border-none bg-surface-container-low py-2.5 text-sm font-medium text-on-surface focus:outline-none focus:ring-0"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as LeadStatus | "all")
                }
              >
                <option value="all">Tất cả trạng thái</option>
                {LEAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            {isLeader ? (
              <div className="lg:col-span-3">
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-tighter text-outline">Sale phụ trách</label>
                <select
                  className="w-full rounded-lg border-none bg-surface-container-low py-2.5 text-sm font-medium text-on-surface focus:outline-none focus:ring-0"
                  value={ownerFilter}
                  onChange={(event) => setOwnerFilter(event.target.value)}
                  disabled={isProfilesPending}
                >
                  <option value="all">Tất cả nhân viên</option>
                  {ownerOptions.map((owner) => (
                    <option key={owner.value} value={owner.value}>
                      {owner.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className={isLeader ? "lg:col-span-2" : "lg:col-span-4"}>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-tighter text-outline">Nguồn</label>
              <select
                className="w-full rounded-lg border-none bg-surface-container-low py-2.5 text-sm font-medium text-on-surface focus:outline-none focus:ring-0"
                value={sourceFilter}
                onChange={(event) => setSourceFilter(event.target.value)}
              >
                <option value="all">Tất cả nguồn</option>
                {sourceOptions.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="self-end rounded-lg px-5 py-2.5 text-sm font-semibold text-secondary transition-all hover:bg-secondary-container/10 disabled:cursor-not-allowed disabled:opacity-50 lg:col-span-1"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
            >
              <span className="inline-flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Xóa
              </span>
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-tighter text-outline">Ngày tạo từ</label>
              <input
                type="date"
                className="w-full rounded-lg border-none bg-surface-container-low px-3 py-2.5 text-sm font-medium text-on-surface focus:outline-none focus:ring-0"
                value={createdFromFilter}
                onChange={(event) => setCreatedFromFilter(event.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-tighter text-outline">Ngày tạo đến</label>
              <input
                type="date"
                className="w-full rounded-lg border-none bg-surface-container-low px-3 py-2.5 text-sm font-medium text-on-surface focus:outline-none focus:ring-0"
                value={createdToFilter}
                onChange={(event) => setCreatedToFilter(event.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-tighter text-outline">Liên hệ từ</label>
              <input
                type="date"
                className="w-full rounded-lg border-none bg-surface-container-low px-3 py-2.5 text-sm font-medium text-on-surface focus:outline-none focus:ring-0"
                value={lastContactFromFilter}
                onChange={(event) =>
                  setLastContactFromFilter(event.target.value)
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-tighter text-outline">Liên hệ đến</label>
              <input
                type="date"
                className="w-full rounded-lg border-none bg-surface-container-low px-3 py-2.5 text-sm font-medium text-on-surface focus:outline-none focus:ring-0"
                value={lastContactToFilter}
                onChange={(event) => setLastContactToFilter(event.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-surface-container-lowest rounded-xl custom-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-container-high">
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Tên khách</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Công ty</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">SĐT</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Email</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Vấn đề</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Thực trạng</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Nguồn</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Trạng thái</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Sale phụ trách</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Ngày tạo</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Liên hệ cuối</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Dự kiến chốt</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {isPending ? (
                  <tr>
                    <td colSpan={13} className="py-8 text-center text-on-surface-variant">Đang tải danh sách khách hàng...</td>
                  </tr>
                ) : isError ? (
                  <tr>
                    <td colSpan={13} className="py-8 text-center text-red-600">
                      {(error as Error)?.message || "Không tải được danh sách khách hàng."}
                    </td>
                  </tr>
                ) : filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-8 text-center text-on-surface-variant">
                      {leads.length === 0
                        ? "Chưa có khách hàng nào."
                        : "Không có khách hàng phù hợp với bộ lọc."}
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-surface-container-low transition-colors group border-b border-surface-container">
                      <td className="min-w-44 py-4 px-4 font-semibold text-navy cursor-pointer hover:underline" onClick={() => router.push(`/leads/${lead.id}`)}>{lead.name}</td>
                      <td className="min-w-36 py-4 px-4 text-on-surface-variant">{lead.company || "Chưa cập nhật"}</td>
                      <td className="min-w-32 py-4 px-4 font-mono text-outline">{lead.phone}</td>
                      <td className="min-w-44 py-4 px-4 text-on-surface-variant">{lead.email || "Chưa cập nhật"}</td>
                      <td className="min-w-56 py-4 px-4 text-on-surface-variant">
                        <span className="line-clamp-2" title={lead.problem}>
                          {lead.problem || "Chưa cập nhật"}
                        </span>
                      </td>
                      <td className="min-w-56 py-4 px-4 text-on-surface-variant">
                        <span className="line-clamp-2" title={lead.currentState}>
                          {lead.currentState || "Chưa cập nhật"}
                        </span>
                      </td>
                      <td className="min-w-32 py-4 px-4 text-on-surface-variant">{lead.source || "Chưa cập nhật"}</td>
                      <td className="py-4 px-4">
                        <select
                          className={`rounded-full border-none px-3 py-1 text-[11px] font-bold outline-none ${getLeadStatusClass(lead.status)}`}
                          value={lead.status}
                          onChange={(event) =>
                            updateLeadStatusMutation.mutate({
                              id: lead.id,
                              status: event.target.value as LeadStatus,
                            })
                          }
                          disabled={updateLeadStatusMutation.isPending}
                          aria-label={`Đổi trạng thái ${lead.name}`}
                        >
                          {LEAD_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="min-w-40 py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-container-high text-[10px] font-bold text-navy">
                            {getOwnerInitials(lead.ownerName)}
                          </div>
                          <span>{lead.ownerName}</span>
                        </div>
                      </td>
                      <td className="min-w-32 py-4 px-4 text-outline">{formatLeadDate(lead.createdAt)}</td>
                      <td className="py-4 px-4 text-outline italic">{formatLeadLastContact(lead.lastContactAt)}</td>
                      <td className="min-w-32 py-4 px-4 text-outline">{formatLeadDate(lead.expectedCloseDate)}</td>
                      <td className="py-4 px-4">
                        <div className="flex justify-center gap-2 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() =>
                              markLeadContactedNowMutation.mutate(lead.id)
                            }
                            className="p-1.5 rounded shadow-sm text-green-600 hover:bg-surface-container-lowest disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={markLeadContactedNowMutation.isPending}
                            title="Đã liên hệ hôm nay"
                            aria-label={`Cập nhật đã liên hệ hôm nay cho ${lead.name}`}
                          >
                            <PhoneCall className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => openModal(lead)} className="p-1.5 rounded shadow-sm text-primary hover:bg-surface-container-lowest" aria-label={`Sửa ${lead.name}`}>
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => handleDelete(lead.id)} className="p-1.5 rounded shadow-sm text-red-500 hover:bg-surface-container-lowest" aria-label={`Xóa ${lead.name}`}>
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col md:flex-row items-center justify-between px-6 py-6 border-t border-outline-variant/10 gap-4">
            <div className="text-sm text-outline">
              Hiển thị {filteredLeads.length > 0 ? 1 : 0} - {filteredLeads.length} trên <span className="font-bold text-on-surface">{leads.length}</span> khách hàng
            </div>
          </div>
        </div>
    </div>
  );
};

export default Leads;
