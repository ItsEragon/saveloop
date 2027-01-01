"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { loadDashboardExtrasAction, loadSectionsDataAction } from "@/app/(sections)/actions";
import type { DashboardExtras, SectionsBootstrapData } from "@/lib/types";

export const SECTIONS_QUERY_KEY = ["savings-sections"] as const;
export const SECTIONS_EXTRAS_QUERY_KEY = ["savings-dashboard-extras"] as const;

const EMPTY_EXTRAS: DashboardExtras = {
  challenges: [],
  deletion: { scheduled: false, purgeAfter: null },
  acknowledged: [],
  updatedAt: 0,
};

const SectionsDataContext = createContext<SectionsBootstrapData | null>(null);

export default function SavingsProvider({
  initialData,
  children,
}: {
  initialData: SectionsBootstrapData;
  children: ReactNode;
}) {
  const [queryClient] = useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 30_000,
          gcTime: 5 * 60_000,
          refetchOnWindowFocus: true,
          refetchOnReconnect: true,
          retry: 1,
        },
      },
    });
    client.setQueryData(SECTIONS_QUERY_KEY, initialData);
    return client;
  });
  const previousUpdatedAtRef = useRef(initialData.updatedAt);

  useEffect(() => {
    // Server refresh (router.refresh after mutations) pushes fresh bootstrap
    // data into the shared cache without remounting the section shell.
    queryClient.setQueryData(SECTIONS_QUERY_KEY, initialData);
    if (previousUpdatedAtRef.current !== initialData.updatedAt) {
      previousUpdatedAtRef.current = initialData.updatedAt;
      queryClient.invalidateQueries({ queryKey: SECTIONS_EXTRAS_QUERY_KEY });
    }
  }, [initialData, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <SectionsDataContext.Provider value={initialData}>{children}</SectionsDataContext.Provider>
    </QueryClientProvider>
  );
}

export function useSavingsBootstrap(): SectionsBootstrapData {
  const initial = useContext(SectionsDataContext);
  const query = useQuery<SectionsBootstrapData>({
    queryKey: SECTIONS_QUERY_KEY,
    queryFn: () => loadSectionsDataAction(),
    staleTime: 30_000,
  });
  if (query.data) return query.data;
  if (initial) return initial;
  throw new Error("SavingsProvider is missing section data");
}

export function useDashboardExtras(): DashboardExtras & { ready: boolean } {
  const query = useQuery<DashboardExtras>({
    queryKey: SECTIONS_EXTRAS_QUERY_KEY,
    queryFn: () => loadDashboardExtrasAction(),
    staleTime: 30_000,
  });
  return { ...(query.data ?? EMPTY_EXTRAS), ready: query.isFetched };
}
