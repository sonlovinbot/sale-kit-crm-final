"use client";

import { useRouter } from "next/navigation";
import { Search, UserPlus, Filter, Pencil, Trash2 } from "lucide-react";
import { useLeads } from "@/contexts/LeadContext";

const Leads = () => {
  const router = useRouter();
  const { leads, deleteLead, openModal } = useLeads();

  const handleDelete = (id: string) => {
    if (window.confirm("Bạn có chắc muốn xóa khách hàng này?")) {
      deleteLead(id);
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
        <div className="bg-surface-container-lowest p-5 rounded-xl custom-shadow flex flex-col lg:flex-row gap-4 items-center">
          <div className="w-full lg:w-1/3 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-outline" />
            <input
              className="w-full bg-surface-container-low border-none rounded-lg pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-container/30 transition-all text-sm"
              placeholder="Tìm tên, công ty hoặc số điện thoại..."
            />
          </div>
          <div className="flex flex-wrap items-center gap-4 w-full lg:w-2/3">
            <div className="flex-1 min-w-[150px]">
              <label className="text-[10px] font-bold text-outline uppercase tracking-tighter mb-1 block">Trạng thái</label>
              <select className="w-full bg-surface-container-low border-none rounded-lg py-2.5 text-sm font-medium text-on-surface focus:ring-0 focus:outline-none">
                <option>Tất cả trạng thái</option>
                <option>Mới</option>
                <option>Đang liên hệ</option>
                <option>Đã báo giá</option>
                <option>Đã chốt</option>
                <option>Thất bại</option>
              </select>
            </div>
            <div className="flex-1 min-w-[150px]">
              <label className="text-[10px] font-bold text-outline uppercase tracking-tighter mb-1 block">Người phụ trách</label>
              <select className="w-full bg-surface-container-low border-none rounded-lg py-2.5 text-sm font-medium text-on-surface focus:ring-0 focus:outline-none">
                <option>Tất cả nhân viên</option>
                <option>Lê Thu Thảo</option>
                <option>Nguyễn Minh</option>
                <option>Phạm Lan Anh</option>
              </select>
            </div>
            <button className="self-end px-5 py-2.5 text-secondary font-semibold text-sm flex items-center gap-2 hover:bg-secondary-container/10 rounded-lg transition-all">
              <Filter className="w-4 h-4" />
              Lọc thêm
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-surface-container-lowest rounded-xl custom-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-container-high">
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Tên</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Công ty</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Số điện thoại</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Trạng thái</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Người phụ trách</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest">Liên hệ cuối</th>
                  <th className="py-4 px-4 text-[11px] font-bold text-outline uppercase tracking-widest text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {leads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-on-surface-variant">Chưa có khách hàng nào.</td>
                  </tr>
                ) : leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-surface-container-low transition-colors group border-b border-surface-container">
                    <td className="py-4 px-4 font-semibold text-navy cursor-pointer hover:underline" onClick={() => router.push(`/leads/${lead.id}`)}>{lead.name}</td>
                    <td className="py-4 px-4 text-on-surface-variant">{lead.company}</td>
                    <td className="py-4 px-4 font-mono text-outline">{lead.phone}</td>
                    <td className="py-4 px-4">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${lead.statusClass}`}>{lead.status}</span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full ${lead.ownerColor}`} />
                        <span>{lead.owner}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-outline italic">{lead.lastContact}</td>
                    <td className="py-4 px-4">
                      <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openModal(lead)} className="p-1.5 hover:bg-surface-container-lowest rounded shadow-sm text-primary">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(lead.id)} className="p-1.5 hover:bg-surface-container-lowest rounded shadow-sm text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col md:flex-row items-center justify-between px-6 py-6 border-t border-outline-variant/10 gap-4">
            <div className="text-sm text-outline">
              Hiển thị {leads.length > 0 ? 1 : 0} - {leads.length} trên <span className="font-bold text-on-surface">{leads.length}</span> khách hàng
            </div>
          </div>
        </div>
    </div>
  );
};

export default Leads;
