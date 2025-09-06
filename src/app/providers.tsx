"use client";

import React, { useState, useEffect } from "react";
import {
  QueryClient,
  QueryClientProvider,
  QueryCache,
  MutationCache,
} from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { UserDataProvider } from "@/contexts/UserDataContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { performanceMonitor } from "@/lib/monitoring/performance";

import { logger } from '../lib/logger/production-logger';
// Simple Providers without monorepo dependencies
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 메모리 최적화: 캐시 시간 단축
            staleTime: 2 * 60 * 1000, // 2분 (기존 5분)
            gcTime: 5 * 60 * 1000, // 5분 (기존 10분)
            retry: 1,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false, // 재연결시 리페치 비활성화
            notifyOnChangeProps: "all", // 필요한 props만 추적
          },
          mutations: {
            retry: 0,
            gcTime: 2 * 60 * 1000, // 뮤테이션 GC 시간 설정
          },
        },
        // 메모리 관리 향상을 위한 캐시 설정
        queryCache: new QueryCache({
          onError: (error, query) => {
            logger.error("Query error:", error);
            // 실패한 쿼리 즉시 메모리에서 제거
            queryClient.removeQueries({ queryKey: query.queryKey });
          },
        }),
        mutationCache: new MutationCache({
          onError: (error) => {
            logger.error("Mutation error:", error);
          },
        }),
      }),
  );

  // 성능 모니터링 초기화 - 일시적으로 비활성화
  useEffect(() => {
    // performanceMonitor.startBatchReporting();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <UserDataProvider>{children}</UserDataProvider>
      </LanguageProvider>
      {process.env.NODE_ENV === "development" && <ReactQueryDevtools />}
    </QueryClientProvider>
  );
}
