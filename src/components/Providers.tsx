"use client";

import { ReactNode, useState } from "react";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LeadProvider } from "@/contexts/LeadContext";

export default function Providers({ children }: { children: ReactNode }) {
  // Create the QueryClient lazily inside state so a new one isn't produced on
  // every render (and on every navigation). This mirrors the App.tsx behavior
  // where the client was module-level.
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
      >
        <TooltipProvider>
          <LeadProvider>
            <Toaster />
            <Sonner />
            {children}
          </LeadProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
