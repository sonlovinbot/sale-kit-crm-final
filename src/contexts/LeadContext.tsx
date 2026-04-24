"use client";

import React from "react";
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

import type { Lead } from "@/lib/leads/types";

type LeadContextType = {
  isModalOpen: boolean;
  editingLead: Lead | null;
  openModal: (lead?: Lead) => void;
  closeModal: () => void;
};

const LeadContext = createContext<LeadContextType | undefined>(undefined);

export function LeadProvider({ children }: { children: ReactNode }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const openModal = (lead?: Lead) => {
    setEditingLead(lead ?? null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingLead(null);
  };

  return (
    <LeadContext.Provider
      value={{
        isModalOpen,
        editingLead,
        openModal,
        closeModal,
      }}
    >
      {children}
    </LeadContext.Provider>
  );
}

export const useLeadModal = () => {
  const context = useContext(LeadContext);

  if (context === undefined) {
    throw new Error("useLeadModal must be used within a LeadProvider");
  }

  return context;
};
