import React from "react";

import { fireEvent, render, screen } from "@testing-library/react";

import { LeadProvider, useLeadModal } from "@/contexts/LeadContext";
import type { Lead } from "@/lib/leads/types";

function LeadModalProbe() {
  const { isModalOpen, editingLead, openModal, closeModal } = useLeadModal();

  const sampleLead: Lead = {
    id: "lead_1",
    name: "Acme Corp",
    company: "Acme",
    phone: "0901234567",
    status: "Đang liên hệ",
    notes: "Warm intro",
    ownerId: "profile_1",
    ownerName: "Lê Thu Thảo",
    lastContactAt: null,
    createdAt: "2026-04-20T09:00:00.000Z",
    updatedAt: "2026-04-21T12:00:00.000Z",
  };

  return (
    <div>
      <div data-testid="is-open">{String(isModalOpen)}</div>
      <div data-testid="editing-id">{editingLead?.id ?? "none"}</div>
      <button type="button" onClick={() => openModal(sampleLead)}>
        open-with-lead
      </button>
      <button type="button" onClick={() => openModal()}>
        open-empty
      </button>
      <button type="button" onClick={closeModal}>
        close
      </button>
    </div>
  );
}

describe("LeadProvider modal state", () => {
  it("opens and closes the modal while preserving the editing lead", () => {
    render(
      <LeadProvider>
        <LeadModalProbe />
      </LeadProvider>,
    );

    expect(screen.getByTestId("is-open")).toHaveTextContent("false");
    expect(screen.getByTestId("editing-id")).toHaveTextContent("none");

    fireEvent.click(screen.getByRole("button", { name: "open-with-lead" }));

    expect(screen.getByTestId("is-open")).toHaveTextContent("true");
    expect(screen.getByTestId("editing-id")).toHaveTextContent("lead_1");

    fireEvent.click(screen.getByRole("button", { name: "close" }));

    expect(screen.getByTestId("is-open")).toHaveTextContent("false");
    expect(screen.getByTestId("editing-id")).toHaveTextContent("none");

    fireEvent.click(screen.getByRole("button", { name: "open-empty" }));

    expect(screen.getByTestId("is-open")).toHaveTextContent("true");
    expect(screen.getByTestId("editing-id")).toHaveTextContent("none");
  });
});
