"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  listSaleGuruGenerationsByLead,
  requestSaleGuruGeneration,
} from "@/lib/sale-guru/api";
import type { SaleGuruStage } from "@/lib/sale-guru/types";

export const saleGuruKeys = {
  all: ["sale-guru-generations"] as const,
  byLead: (leadId: string) => ["sale-guru-generations", leadId] as const,
};

export function useSaleGuruGenerationsQuery(leadId: string) {
  return useQuery({
    queryKey: saleGuruKeys.byLead(leadId),
    queryFn: () => listSaleGuruGenerationsByLead(leadId),
    enabled: Boolean(leadId),
  });
}

export function useGenerateSaleGuruMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { leadId: string; stage: SaleGuruStage }) =>
      requestSaleGuruGeneration(input),
    onSuccess: async (generation) => {
      await queryClient.invalidateQueries({
        queryKey: saleGuruKeys.byLead(generation.leadId),
      });
    },
  });
}
