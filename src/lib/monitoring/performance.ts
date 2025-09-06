import { logger } from '../logger/production-logger';
/**
 * 성능 모니터링 시스템
 * 페이지 로드 시간, API 응답 시간, 에러율 추적
 */

interface PerformanceMetrics {
  timestamp: number;
  type: "page-load" | "api-call" | "error" | "user-action";
  name: string;
  duration?: number;
  success?: boolean;
  error?: string;
  metadata?: Record<string, unknown>;
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = [];
  private maxMetrics = 1000;
  private enabled =
    process.env.NODE_ENV === "production" ||
    process.env.ENABLE_MONITORING === "true";

  constructor() {
    if (typeof window !== "undefined" && this.enabled) {
      this.initializeWebVitals();
      this.setupErrorTracking();
    }
  }

  private initializeWebVitals() {
    // Core Web Vitals 추적
    if ("PerformanceObserver" in window) {
      // LCP (Largest Contentful Paint)
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        this.recordMetric({
          type: "page-load",
          name: "LCP",
          duration: lastEntry.startTime,
          timestamp: Date.now(),
          success: true,
        });
      }).observe({ type: "largest-contentful-paint", buffered: true });

      // FID (First Input Delay)
      new PerformanceObserver((list) => {
        const entries = list.getEntries() as PerformanceEventTiming[];
        entries.forEach((entry) => {
          this.recordMetric({
            type: "user-action",
            name: "FID",
            duration: entry.processingStart - entry.startTime,
            timestamp: Date.now(),
            success: true,
          });
        });
      }).observe({ type: "first-input", buffered: true });

      // CLS (Cumulative Layout Shift)
      let clsValue = 0;
      new PerformanceObserver((list) => {
        const entries = list.getEntries() as unknown[];
        entries.forEach((entry) => {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        });
        this.recordMetric({
          type: "page-load",
          name: "CLS",
          duration: clsValue,
          timestamp: Date.now(),
          success: true,
        });
      }).observe({ type: "layout-shift", buffered: true });
    }

    // 페이지 로드 완료 시간
    window.addEventListener("load", () => {
      const loadTime =
        performance.timing.loadEventEnd - performance.timing.navigationStart;
      this.recordMetric({
        type: "page-load",
        name: "full-load",
        duration: loadTime,
        timestamp: Date.now(),
        success: true,
      });
    });
  }

  private setupErrorTracking() {
    // JavaScript 에러 추적
    window.addEventListener("error", (event) => {
      this.recordMetric({
        type: "error",
        name: "javascript-error",
        timestamp: Date.now(),
        success: false,
        error: event.error?.message || event.message,
        metadata: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        },
      });
    });

    // Promise rejection 추적
    window.addEventListener("unhandledrejection", (event) => {
      this.recordMetric({
        type: "error",
        name: "promise-rejection",
        timestamp: Date.now(),
        success: false,
        error: event.reason?.message || String(event.reason),
      });
    });
  }

  recordMetric(metric: PerformanceMetrics) {
    if (!this.enabled) return;

    this.metrics.push(metric);

    // 메트릭 개수 제한
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }

    // 개발 환경에서 콘솔 출력
    if (process.env.NODE_ENV === "development") {
      logger.info("📊 Performance Metric:", metric);
    }

    // 중요한 메트릭은 즉시 서버로 전송
    if (this.shouldReportImmediately(metric)) {
      this.sendToServer([metric]);
    }
  }

  // API 호출 성능 추적
  trackApiCall<T>(
    name: string,
    apiCall: () => Promise<T>,
    metadata?: Record<string, unknown>,
  ): Promise<T> {
    const startTime = performance.now();

    return apiCall()
      .then((result) => {
        const duration = performance.now() - startTime;
        this.recordMetric({
          type: "api-call",
          name,
          duration,
          timestamp: Date.now(),
          success: true,
          metadata,
        });
        return result;
      })
      .catch((error) => {
        const duration = performance.now() - startTime;
        this.recordMetric({
          type: "api-call",
          name,
          duration,
          timestamp: Date.now(),
          success: false,
          error: error.message,
          metadata,
        });
        throw error;
      });
  }

  // 사용자 액션 추적
  trackUserAction(name: string, metadata?: Record<string, unknown>) {
    this.recordMetric({
      type: "user-action",
      name,
      timestamp: Date.now(),
      success: true,
      metadata,
    });
  }

  private shouldReportImmediately(metric: PerformanceMetrics): boolean {
    // 에러는 즉시 리포트
    if (metric.type === "error") return true;

    // 느린 API 호출 (2초 이상)
    if (metric.type === "api-call" && metric.duration && metric.duration > 2000)
      return true;

    // 느린 페이지 로드 (5초 이상)
    if (
      metric.type === "page-load" &&
      metric.duration &&
      metric.duration > 5000
    )
      return true;

    return false;
  }

  // 서버로 메트릭 전송
  private async sendToServer(metrics: PerformanceMetrics[]) {
    try {
      await fetch("/api/monitoring/metrics", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ metrics }),
      });
    } catch (error) {
      logger.warn("Failed to send metrics to server:", error);
    }
  }

  // 주기적으로 메트릭 전송
  startBatchReporting(interval = 30000) {
    if (!this.enabled || typeof window === "undefined") return;

    setInterval(() => {
      if (this.metrics.length > 0) {
        const metricsToSend = [...this.metrics];
        this.metrics = [];
        this.sendToServer(metricsToSend);
      }
    }, interval);
  }

  // 성능 리포트 생성
  generateReport() {
    const report = {
      totalMetrics: this.metrics.length,
      errors: this.metrics.filter((m) => m.type === "error").length,
      apiCalls: {
        total: this.metrics.filter((m) => m.type === "api-call").length,
        successful: this.metrics.filter(
          (m) => m.type === "api-call" && m.success,
        ).length,
        averageTime: this.getAverageApiTime(),
      },
      pageLoads: {
        total: this.metrics.filter((m) => m.type === "page-load").length,
        averageTime: this.getAveragePageLoadTime(),
      },
      webVitals: this.getWebVitalsMetrics(),
    };

    return report;
  }

  private getAverageApiTime(): number {
    const apiCalls = this.metrics.filter(
      (m) => m.type === "api-call" && m.duration,
    );
    if (apiCalls.length === 0) return 0;
    const totalTime = apiCalls.reduce((sum, m) => sum + (m.duration || 0), 0);
    return Math.round(totalTime / apiCalls.length);
  }

  private getAveragePageLoadTime(): number {
    const pageLoads = this.metrics.filter(
      (m) => m.type === "page-load" && m.name === "full-load" && m.duration,
    );
    if (pageLoads.length === 0) return 0;
    const totalTime = pageLoads.reduce((sum, m) => sum + (m.duration || 0), 0);
    return Math.round(totalTime / pageLoads.length);
  }

  private getWebVitalsMetrics() {
    const lcp = this.metrics.find((m) => m.name === "LCP")?.duration || 0;
    const fid = this.metrics.find((m) => m.name === "FID")?.duration || 0;
    const cls = this.metrics.find((m) => m.name === "CLS")?.duration || 0;

    return {
      LCP: Math.round(lcp),
      FID: Math.round(fid),
      CLS: Math.round(cls * 1000) / 1000, // CLS는 소수점 유지
    };
  }
}

// 싱글톤 인스턴스
export const performanceMonitor = new PerformanceMonitor();

// React Query와 함께 사용하기 위한 헬퍼
export const withPerformanceTracking = (
  queryFn: () => Promise<unknown>,
  queryKey: string,
) => {
  return () => performanceMonitor.trackApiCall(queryKey, queryFn);
};
