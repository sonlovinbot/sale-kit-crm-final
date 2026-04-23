type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      ai_script_generations: {
        Row: {
          id: string;
          lead_id: string;
          stage: "Tiếp cận" | "Chăm sóc" | "Xử lý từ chối" | "Tư vấn" | "Chốt";
          prompt_version: string;
          input_snapshot: Json;
          output_script: Json;
          model: string;
          provider: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          lead_id: string;
          stage: "Tiếp cận" | "Chăm sóc" | "Xử lý từ chối" | "Tư vấn" | "Chốt";
          prompt_version?: string;
          input_snapshot: Json;
          output_script: Json;
          model: string;
          provider?: string;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_script_generations"]["Insert"]>;
        Relationships: [];
      };
      leads: {
        Row: {
          id: string;
          name: string;
          company: string;
          phone: string;
          email: string;
          problem: string;
          current_state: string;
          source: string;
          status: string;
          notes: string;
          owner_id: string;
          owner_name: string;
          last_contact_at: string | null;
          expected_close_date: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          company?: string;
          phone: string;
          email?: string;
          problem?: string;
          current_state?: string;
          source?: string;
          status: string;
          notes?: string;
          owner_id: string;
          owner_name: string;
          last_contact_at?: string | null;
          expected_close_date?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leads"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: "leader" | "sales";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: "leader" | "sales";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
