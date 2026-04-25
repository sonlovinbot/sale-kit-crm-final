"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createLead,
  deleteLead,
  getLeadById,
  listLeads,
  markLeadContactedNow,
  updateLead,
  updateLeadStatus,
} from "@/lib/leads/api";
import type { LeadFormValues, LeadStatus } from "@/lib/leads/types";

export const leadsKeys = {
  all: ["leads"] as const,
  detail: (id: string) => ["leads", id] as const,
};

export function useLeadsQuery() {
  return useQuery({
    queryKey: leadsKeys.all,
    queryFn: listLeads,
  });
}

export function useLeadQuery(id: string) {
  return useQuery({
    queryKey: leadsKeys.detail(id),
    queryFn: () => getLeadById(id),
    enabled: Boolean(id),
  });
}

export function useCreateLeadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: LeadFormValues) => createLead(values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsKeys.all });
    },
  });
}

export function useUpdateLeadMutation(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: LeadFormValues) => updateLead(id, values),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: leadsKeys.all }),
        queryClient.invalidateQueries({ queryKey: leadsKeys.detail(id) }),
      ]);
    },
  });
}

export function useUpdateLeadStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeadStatus }) =>
      updateLeadStatus(id, status),
    onSuccess: async (lead) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: leadsKeys.all }),
        queryClient.invalidateQueries({ queryKey: leadsKeys.detail(lead.id) }),
      ]);
    },
  });
}

export function useMarkLeadContactedNowMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markLeadContactedNow(id),
    onSuccess: async (lead) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: leadsKeys.all }),
        queryClient.invalidateQueries({ queryKey: leadsKeys.detail(lead.id) }),
      ]);
    },
  });
}

export function useDeleteLeadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteLead(id),
    onSuccess: async (_data, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: leadsKeys.all }),
        queryClient.invalidateQueries({ queryKey: leadsKeys.detail(id) }),
      ]);
    },
  });
}
