import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

import type { Lead, LeadFormValues, LeadStatus } from "./types";

type LeadRow = Database["public"]["Tables"]["leads"]["Row"];
type LeadInsertPayload = Database["public"]["Tables"]["leads"]["Insert"];
type LeadUpdatePayload = Database["public"]["Tables"]["leads"]["Update"];

const LEAD_STATUSES: ReadonlyArray<LeadStatus> = [
  "Mới",
  "Đang liên hệ",
  "Đã báo giá",
  "Đã chốt",
  "Thất bại",
];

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
    status: row.status,
    notes: row.notes,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    lastContactAt: row.last_contact_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toLeadInsertPayload(values: LeadFormValues): LeadInsertPayload {
  return {
    name: values.name,
    company: values.company,
    phone: values.phone,
    status: values.status,
    notes: values.notes,
    owner_id: values.ownerId,
    owner_name: values.ownerName,
    last_contact_at: new Date().toISOString(),
  };
}

export function toLeadUpdatePayload(values: LeadFormValues): LeadUpdatePayload {
  return {
    name: values.name,
    company: values.company,
    phone: values.phone,
    status: values.status,
    notes: values.notes,
    owner_id: values.ownerId,
    owner_name: values.ownerName,
    last_contact_at: new Date().toISOString(),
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

export async function deleteLead(id: string) {
  const { data, error } = await getLeadTable()
    .delete()
    .eq("id", id)
    .select("id")
    .single();

  throwIfError(error);

  return data.id;
}
