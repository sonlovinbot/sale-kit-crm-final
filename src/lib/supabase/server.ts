import { cookies } from "next/headers";

import { createServerClient } from "@supabase/ssr";

import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { supabaseUrl, supabaseAnonKey } = getSupabaseEnv();

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookies) {
        // Try to persist refreshed cookies when this store is mutable; server components can ignore failures.
        try {
          const mutableCookieStore = cookieStore as typeof cookieStore & {
            set?: (
              name: string,
              value: string,
              options?: {
                path?: string;
                expires?: Date;
                maxAge?: number;
                domain?: string;
                secure?: boolean;
                httpOnly?: boolean;
                sameSite?: "lax" | "strict" | "none";
                priority?: "low" | "medium" | "high";
              },
            ) => void;
          };

          cookies.forEach(({ name, value, options }) => {
            if (options.maxAge === 0) {
              mutableCookieStore.set?.(name, "", {
                ...options,
                maxAge: 0,
                expires: new Date(0),
              });
            } else {
              mutableCookieStore.set?.(name, value, options);
            }
          });
        } catch {
          // Readonly request cookies from Server Components cannot be mutated.
        }
      },
    },
  });
}
