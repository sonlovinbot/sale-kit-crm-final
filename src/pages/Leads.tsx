import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Search, UserPlus, Filter, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Pencil, Eye, Trash2, X } from "lucide-react";
import { useLeads, Lead } from "@/contexts/LeadContext";

const Leads = () => {
  const navigate = useNavigate();
  const { leads, addLead, updateLead, deleteLead } = useLeads();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    company: "",
    phone: "",
    status: "Mới",
    owner: "Lê Thu Thảo",
    notes: ""
  });

  const handleDelete = (id: string) => {
    if (window.confirm("Bạn có chắc muốn xóa khách hàng này?")) {
      deleteLead(id);
    }
  };

  const handleEdit = (lead: Lead) => {
    setEditingLeadId(lead.id);
    setFormData({
      name: lead.name,
      company: lead.company,
      phone: lead.phone,
      status: lead.status,
      owner: lead.owner,
      notes: lead.notes || ""
    });
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setEditingLeadId(null);
    setFormData({
      name: "",
      company: "",
      phone: "",
      status: "Mới",
      owner: "Lê Thu Thảo",
      notes: ""
    });
    setIsModalOpen(true);
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case "Mới": return "bg-tertiary-fixed text-tertiary";
      case "Đang liên hệ": return "bg-purple-100 text-purple-700";
      case "Đã báo giá": return "bg-primary-fixed text-primary";
      case "Đã chốt": return "bg-green-100 text-green-700";
      case "Thất bại": return "bg-gray-100 text-gray-600";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  const getOwnerColor = (owner: string) => {
    switch (owner) {
      case "Lê Thu Thảo": return "bg-primary-fixed-dim";
      case "Nguyễn Minh": return "bg-secondary-fixed";
      case "Phạm Lan Anh": return "bg-tertiary-fixed";
      default: return "bg-primary-fixed-dim";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingLeadId) {
      // Update
      updateLead(editingLeadId, {
        ...formData,
        statusClass: getStatusClass(formData.status),
        ownerColor: getOwnerColor(formData.owner)
      });
    } else {
      // Create
      addLead({
        ...formData,
        statusClass: getStatusClass(formData.status),
        ownerColor: getOwnerColor(formData.owner),
        lastContact: "Vừa xong"
      });
    }
    setIsModalOpen(false);
  };

  return (
    <AppLayout>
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
            onClick={handleCreate}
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
                    <td className="py-4 px-4 font-semibold text-navy cursor-pointer hover:underline" onClick={() => navigate(`/leads/${lead.id}`)}>{lead.name}</td>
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
                        <button onClick={() => handleEdit(lead)} className="p-1.5 hover:bg-surface-container-lowest rounded shadow-sm text-primary">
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

        {/* Modal form */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex justify-between items-center p-5 border-b border-gray-100 shrink-0">
                <h3 className="font-bold text-lg">{editingLeadId ? "Sửa thông tin khách hàng" : "Thêm khách hàng mới"}</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-5 flex-1 overflow-y-auto space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium mb-1">Tên khách hàng *</label>
                    <input required type="text" className="w-full border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Nguyễn Văn A" />
                  </div>
                  <div className="col-span-2 md:col-span-1">
                    <label className="block text-sm font-medium mb-1">Công ty</label>
                    <input type="text" className="w-full border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50" value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} placeholder="Tên công ty" />
                  </div>
                  <div className="col-span-2 md:col-span-1">
                    <label className="block text-sm font-medium mb-1">Số điện thoại *</label>
                    <input required type="text" className="w-full border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="090 123 4567" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Trạng thái</label>
                    <select className="w-full border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 bg-white" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                      <option>Mới</option>
                      <option>Đang liên hệ</option>
                      <option>Đã báo giá</option>
                      <option>Đã chốt</option>
                      <option>Thất bại</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Người phụ trách</label>
                    <select className="w-full border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 bg-white" value={formData.owner} onChange={e => setFormData({...formData, owner: e.target.value})}>
                      <option>Lê Thu Thảo</option>
                      <option>Nguyễn Minh</option>
                      <option>Phạm Lan Anh</option>
                    </select>
                  </div>
                </div>
                <div className="pt-2">
                  <label className="block text-sm font-medium mb-1">Ghi chú (Note) * <span className="text-xs text-secondary italic font-normal">Dữ liệu quan trọng cho AI phân tích</span></label>
                  <textarea required rows={3} className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-primary/50" value={formData.notes || ""} onChange={e => setFormData({...formData, notes: e.target.value})} placeholder="Mô tả nhu cầu, vấn đề (pain points), mức ngân sách dự kiến..." />
                </div>
                
                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">Hủy</button>
                  <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 transition-colors">Lưu lại</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Leads;
