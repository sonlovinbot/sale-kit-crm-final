import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

import type { Lead, LeadFormValues, LeadStatus } from "./types";
import { LEAD_STATUSES } from "./types";

type LeadRow = Database["public"]["Tables"]["leads"]["Row"];
type LeadInsertPayload = Database["public"]["Tables"]["leads"]["Insert"];
type LeadUpdatePayload = Database["public"]["Tables"]["leads"]["Update"];

function getLeadTable() {
  return getSupabaseBrowserClient().from("leads");
}

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

function assertLeadStatus(value: string): asserts value is LeadStatus {
  if (!LEAD_STATUSES.includes(value as LeadStatus)) {
    throw new Error(`Unsupported lead status: ${value}`);
  }
}

export function mapLeadRowToLead(row: LeadRow): Lead {
  assertLeadStatus(row.status);

  return {
    id: row.id,
    name: row.name,
    company: row.company,
    phone: row.phone,
    email: row.email,
    problem: row.problem,
    currentState: row.current_state,
    source: row.source,
    status: row.status,
    notes: row.notes,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    lastContactAt: row.last_contact_at,
    expectedCloseDate: row.expected_close_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toLeadInsertPayload(values: LeadFormValues): LeadInsertPayload {
  return {
    name: values.name,
    company: values.company,
    phone: values.phone,
    email: values.email,
    problem: values.problem,
    current_state: values.currentState,
    source: values.source,
    status: values.status,
    notes: values.notes,
    owner_id: values.ownerId,
    owner_name: values.ownerName,
    last_contact_at: null,
    expected_close_date: values.expectedCloseDate || null,
  };
}

export function toLeadUpdatePayload(values: LeadFormValues): LeadUpdatePayload {
  return {
    name: values.name,
    company: values.company,
    phone: values.phone,
    email: values.email,
    problem: values.problem,
    current_state: values.currentState,
    source: values.source,
    status: values.status,
    notes: values.notes,
    owner_id: values.ownerId,
    owner_name: values.ownerName,
    expected_close_date: values.expectedCloseDate || null,
  };
}

export async function listLeads() {
  const { data, error } = await getLeadTable()
    .select("*")
    .order("updated_at", { ascending: false });

  throwIfError(error);

  return (data ?? []).map(mapLeadRowToLead);
}

export async function getLeadById(id: string) {
  const { data, error } = await getLeadTable()
    .select("*")
    .eq("id", id)
    .single();

  throwIfError(error);

  return mapLeadRowToLead(data);
}

export async function createLead(values: LeadFormValues) {
  const { data, error } = await getLeadTable()
    .insert(toLeadInsertPayload(values))
    .select("*")
    .single();

  throwIfError(error);

  return mapLeadRowToLead(data);
}

export async function updateLead(id: string, values: LeadFormValues) {
  const { data, error } = await getLeadTable()
    .update(toLeadUpdatePayload(values))
    .eq("id", id)
    .select("*")
    .single();

  throwIfError(error);

  return mapLeadRowToLead(data);
}

export async function updateLeadStatus(id: string, status: LeadStatus) {
  const { data, error } = await getLeadTable()
    .update({
      status,
      last_contact_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  throwIfError(error);

  return mapLeadRowToLead(data);
}

export async function markLeadContactedNow(id: string) {
  const { data, error } = await getLeadTable()
    .update({
      last_contact_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  throwIfError(error);

  return mapLeadRowToLead(data);
}

export async function deleteLead(id: string) {
  const { data, error } = await getLeadTable()
    .delete()
    .eq("id", id)
    .select("id")
    .single();

  throwIfError(error);

  return data.id;
}
