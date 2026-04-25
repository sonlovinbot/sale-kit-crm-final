"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { useLeadModal } from "@/contexts/LeadContext";
import {
  useCreateLeadMutation,
  useUpdateLeadMutation,
} from "@/hooks/use-leads-query";
import { useProfilesQuery } from "@/hooks/use-profiles-query";
import { LEAD_STATUSES } from "@/lib/leads/types";
import type { LeadFormValues } from "@/lib/leads/types";
import { toOwnerOptions, type ProfileRow } from "@/lib/profiles/api";

const createDefaultFormValues = (profile: ProfileRow): LeadFormValues => ({
  name: "",
  company: "",
  phone: "",
  email: "",
  problem: "",
  currentState: "",
  source: "",
  status: "Mới",
  ownerId: profile.id,
  ownerName: profile.full_name,
  notes: "",
  expectedCloseDate: "",
});

const AddLeadModal = ({ profile }: { profile: ProfileRow }) => {
  const { isModalOpen, editingLead, closeModal } = useLeadModal();
  const { data: profiles = [], isPending: isProfilesPending } =
    useProfilesQuery({ enabled: profile.role === "leader" });
  const createLeadMutation = useCreateLeadMutation();
  const updateLeadMutation = useUpdateLeadMutation(editingLead?.id ?? "");
  const [formData, setFormData] = useState<LeadFormValues>(() =>
    createDefaultFormValues(profile),
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const canChooseOwner = profile.role === "leader";
  const fetchedOwnerOptions = toOwnerOptions(profiles);
  const baseOwnerOptions = canChooseOwner
    ? fetchedOwnerOptions.length > 0
      ? fetchedOwnerOptions
      : [{ label: profile.full_name, value: profile.id }]
    : [{ label: profile.full_name, value: profile.id }];
  const ownerOptions =
    editingLead?.ownerId &&
    !baseOwnerOptions.some((option) => option.value === editingLead.ownerId)
      ? [
          ...baseOwnerOptions,
          { label: editingLead.ownerName, value: editingLead.ownerId },
        ]
      : baseOwnerOptions;

  useEffect(() => {
    if (editingLead) {
      setFormData({
        name: editingLead.name,
        company: editingLead.company,
        phone: editingLead.phone,
        email: editingLead.email,
        problem: editingLead.problem,
        currentState: editingLead.currentState,
        source: editingLead.source,
        status: editingLead.status,
        ownerId: editingLead.ownerId,
        ownerName: editingLead.ownerName,
        notes: editingLead.notes,
        expectedCloseDate: editingLead.expectedCloseDate ?? "",
      });
      setSubmitError(null);
      return;
    }

    setFormData(createDefaultFormValues(profile));
    setSubmitError(null);
  }, [editingLead, isModalOpen, profile]);

  const isPending =
    createLeadMutation.isPending || updateLeadMutation.isPending;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    try {
      if (editingLead) {
        await updateLeadMutation.mutateAsync(formData);
      } else {
        await createLeadMutation.mutateAsync(formData);
      }

      closeModal();
    } catch {
      setSubmitError("Không thể lưu khách hàng. Vui lòng thử lại.");
      // Keep the modal open so the user can correct or retry.
    }
  };

  if (!isModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 p-5">
          <h3 className="text-lg font-bold">
            {editingLead ? "Sửa thông tin khách hàng" : "Thêm khách hàng mới"}
          </h3>
          <button
            onClick={closeModal}
            className="text-gray-400 hover:text-gray-600"
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="mb-1 block text-sm font-medium">
                Tên khách hàng *
              </label>
              <input
                required
                type="text"
                className="w-full rounded-lg border border-gray-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Nguyễn Văn A"
                disabled={isPending}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="mb-1 block text-sm font-medium">Công ty</label>
              <input
                type="text"
                className="w-full rounded-lg border border-gray-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.company}
                onChange={(e) =>
                  setFormData({ ...formData, company: e.target.value })
                }
                placeholder="Tên công ty"
                disabled={isPending}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="mb-1 block text-sm font-medium">
                Số điện thoại *
              </label>
              <input
                required
                type="text"
                className="w-full rounded-lg border border-gray-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                placeholder="090 123 4567"
                disabled={isPending}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="mb-1 block text-sm font-medium">Email</label>
              <input
                type="email"
                className="w-full rounded-lg border border-gray-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="khach@example.com"
                disabled={isPending}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="mb-1 block text-sm font-medium">Nguồn</label>
              <input
                type="text"
                className="w-full rounded-lg border border-gray-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.source}
                onChange={(e) =>
                  setFormData({ ...formData, source: e.target.value })
                }
                placeholder="Facebook, Website, Referral..."
                disabled={isPending}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Trạng thái
              </label>
              <select
                className="w-full rounded-lg border border-gray-200 bg-white p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.status}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    status: e.target.value as LeadFormValues["status"],
                  })
                }
                disabled={isPending}
              >
                {LEAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Người phụ trách
              </label>
              <select
                className="w-full rounded-lg border border-gray-200 bg-white p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.ownerId}
                onChange={(e) => {
                  const owner = ownerOptions.find(
                    (option) => option.value === e.target.value,
                  );

                  setFormData({
                    ...formData,
                    ownerId: e.target.value,
                    ownerName: owner?.label ?? formData.ownerName,
                  });
                }}
                disabled={isPending || isProfilesPending || !canChooseOwner}
              >
                {ownerOptions.map((owner) => (
                  <option key={owner.value} value={owner.value}>
                    {owner.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Ngày dự kiến chốt
            </label>
            <input
              type="date"
              className="w-full rounded-lg border border-gray-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50"
              value={formData.expectedCloseDate}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  expectedCloseDate: e.target.value,
                })
              }
              disabled={isPending}
            />
            <p className="mt-1 text-xs text-secondary">
              Dùng để dashboard cảnh báo deal sắp chốt trong 7 ngày.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Vấn đề đang gặp
              </label>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-gray-200 p-2.5 outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.problem}
                onChange={(e) =>
                  setFormData({ ...formData, problem: e.target.value })
                }
                placeholder="Khách đang gặp vấn đề gì?"
                disabled={isPending}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Thực trạng
              </label>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-gray-200 p-2.5 outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.currentState}
                onChange={(e) =>
                  setFormData({ ...formData, currentState: e.target.value })
                }
                placeholder="Hiện tại khách đang xử lý ra sao?"
                disabled={isPending}
              />
            </div>
          </div>
          <div className="pt-2">
            <label className="mb-1 block text-sm font-medium">
              Ghi chú nội bộ (Note){" "}
              <span className="text-xs font-normal italic text-secondary">
                Dữ liệu quan trọng cho AI phân tích
              </span>
            </label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-gray-200 p-2.5 outline-none focus:ring-2 focus:ring-primary/50"
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder="Mô tả nhu cầu, vấn đề (pain points), mức ngân sách dự kiến..."
              disabled={isPending}
            />
          </div>

          {submitError ? (
            <p className="text-sm text-red-600">{submitError}</p>
          ) : null}

          <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={closeModal}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium transition-colors hover:bg-gray-50"
              disabled={isPending}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isPending}
            >
              {isPending ? "Đang lưu..." : "Lưu lại"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLeadModal;
