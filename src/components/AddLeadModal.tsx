"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useLeads } from "@/contexts/LeadContext";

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

const AddLeadModal = () => {
  const { isModalOpen, editingLead, closeModal, addLead, updateLead } = useLeads();

  const [formData, setFormData] = useState({
    name: "",
    company: "",
    phone: "",
    status: "Mới",
    owner: "Lê Thu Thảo",
    notes: ""
  });

  useEffect(() => {
    if (editingLead) {
      setFormData({
        name: editingLead.name,
        company: editingLead.company,
        phone: editingLead.phone,
        status: editingLead.status,
        owner: editingLead.owner,
        notes: editingLead.notes || ""
      });
    } else {
      setFormData({
        name: "",
        company: "",
        phone: "",
        status: "Mới",
        owner: "Lê Thu Thảo",
        notes: ""
      });
    }
  }, [editingLead, isModalOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingLead) {
      updateLead(editingLead.id, {
        ...formData,
        statusClass: getStatusClass(formData.status),
        ownerColor: getOwnerColor(formData.owner)
      });
    } else {
      addLead({
        ...formData,
        statusClass: getStatusClass(formData.status),
        ownerColor: getOwnerColor(formData.owner),
        lastContact: "Vừa xong"
      });
    }
    closeModal();
  };

  if (!isModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-5 border-b border-gray-100 shrink-0">
          <h3 className="font-bold text-lg">{editingLead ? "Sửa thông tin khách hàng" : "Thêm khách hàng mới"}</h3>
          <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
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
            <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">Hủy</button>
            <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 transition-colors">Lưu lại</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLeadModal;
