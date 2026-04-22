export type Database = {
  public: {
    Tables: {
      leads: {
        Row: {
          id: string;
          name: string;
          company: string;
          phone: string;
          status: string;
          notes: string;
          owner_name: string;
          last_contact_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          company?: string;
          phone: string;
          status: string;
          notes?: string;
          owner_name: string;
          last_contact_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leads"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
