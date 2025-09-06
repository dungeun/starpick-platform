import { NextRequest, NextResponse } from "next/server";

import { logger } from '../../../../lib/logger/production-logger';
interface PerformanceMetrics {
  timestamp: number;
  type: "page-load" | "api-call" | "error" | "user-action";
  name: string;
  duration?: number;
  success?: boolean;
  error?: string;
  metadata?: Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  try {
    const { metrics }: { metrics: PerformanceMetrics[] } = await request.json();

    // 개발 환경에서는 콘솔에 로그
    if (process.env.NODE_ENV === "development") {
      logger.info("📊 Received performance metrics:", metrics);

      // 에러 메트릭 강조
      const errors = metrics.filter((m) => m.type === "error");
      if (errors.length > 0) {
        logger.error("🚨 Error metrics:", errors);
      }

      // 느린 API 호출 강조
      const slowApis = metrics.filter(
        (m) => m.type === "api-call" && m.duration && m.duration > 1000,
      );
      if (slowApis.length > 0) {
        logger.warn("🐌 Slow API calls:", slowApis);
      }

      // Web Vitals 메트릭 표시
      const webVitals = metrics.filter((m) =>
        ["LCP", "FID", "CLS"].includes(m.name),
      );
      if (webVitals.length > 0) {
        logger.info("📈 Web Vitals:", webVitals);
      }
    }

    // 프로덕션에서는 실제 모니터링 서비스로 전송
    if (process.env.NODE_ENV === "production") {
      // 여기에 실제 모니터링 서비스 (DataDog, New Relic 등) 연동 코드 추가
      // await sendToMonitoringService(metrics);
      // 또는 데이터베이스에 저장
      // await saveMetricsToDatabase(metrics);
    }

    // 중요한 알림이 필요한 메트릭 처리
    await processCriticalMetrics(metrics);

    return NextResponse.json({
      success: true,
      processed: metrics.length,
    });
  } catch (error) {
    logger.error("Error processing performance metrics:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process metrics",
      },
      { status: 500 },
    );
  }
}

async function processCriticalMetrics(metrics: PerformanceMetrics[]) {
  const criticalErrors = metrics.filter(
    (m) =>
      m.type === "error" ||
      (m.type === "api-call" && !m.success) ||
      (m.type === "api-call" && m.duration && m.duration > 5000) ||
      (m.type === "page-load" && m.duration && m.duration > 10000),
  );

  if (criticalErrors.length > 0) {
    // 슬랙, 이메일 등으로 알림 전송
    logger.error("🚨 Critical performance issues detected:", criticalErrors);

    // TODO: 실제 알림 시스템 연동
    // await sendSlackAlert(criticalErrors);
    // await sendEmailAlert(criticalErrors);
  }
}
