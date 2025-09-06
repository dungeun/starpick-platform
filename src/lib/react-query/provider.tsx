"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";

export function ReactQueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 캐시 시간: 5분
            staleTime: 5 * 60 * 1000,
            // 가비지 컬렉션 시간: 10분
            gcTime: 10 * 60 * 1000,
            // 재시도 횟수
            retry: 1,
            // 포커스시 리페치 비활성화 (성능 최적화)
            refetchOnWindowFocus: false,
          },
          mutations: {
            // 뮤테이션 재시도 비활성화
            retry: 0,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === "development" && <ReactQueryDevtools />}
    </QueryClientProvider>
  );
}
