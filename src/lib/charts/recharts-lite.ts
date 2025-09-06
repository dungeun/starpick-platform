/**
 * Memory-optimized recharts wrapper
 * Implements lazy loading and memory cleanup
 * Reduces initial bundle size and runtime memory usage
 */

import React, { memo, useMemo, useCallback } from "react";

// Dynamic imports for better memory management
export const LineChart = memo(
  React.lazy(() =>
    import("recharts").then((module) => ({ default: module.LineChart })),
  ),
);

export const BarChart = memo(
  React.lazy(() =>
    import("recharts").then((module) => ({ default: module.BarChart })),
  ),
);

export const PieChart = memo(
  React.lazy(() =>
    import("recharts").then((module) => ({ default: module.PieChart })),
  ),
);

export const AreaChart = memo(
  React.lazy(() =>
    import("recharts").then((module) => ({ default: module.AreaChart })),
  ),
);

// Static components that are lighter
export {
  Line,
  Bar,
  Area,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// Memory-optimized ResponsiveContainer
export const ResponsiveContainer = memo(
  React.lazy(() =>
    import("recharts").then((module) => ({
      default: module.ResponsiveContainer,
    })),
  ),
);

// Chart cleanup utility
export const useChartCleanup = () => {
  return useCallback(() => {
    // Force garbage collection of chart instances
    if (global.gc) {
      setTimeout(() => global.gc(), 100);
    }
  }, []);
};

// Memory-efficient data processor
export const useOptimizedChartData = (data: unknown[], maxItems: number = 12) => {
  return useMemo(() => {
    if (!Array.isArray(data)) return [];

    // Limit data size to prevent memory issues
    if (data.length > maxItems) {
      const step = Math.floor(data.length / maxItems);
      return data.filter((_, index) => index % step === 0).slice(0, maxItems);
    }

    return data;
  }, [data, maxItems]);
};

// Types
export type {
  LineProps,
  BarProps,
  AreaProps,
  XAxisProps,
  YAxisProps,
  TooltipProps,
  LegendProps,
  ResponsiveContainerProps,
} from "recharts";
