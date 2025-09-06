"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default function PerformanceTestPage() {
  const [results, setResults] = useState<any>({});
  const [testing, setTesting] = useState(false);
  const campaignId = "cmel28qoe0001a5c4ui5uxgu5";

  const runPerformanceTest = async () => {
    setTesting(true);
    const newResults: unknown = {};

    // Test 1: JSON Cache
    const cacheStart = performance.now();
    try {
      const cacheResponse = await fetch("/cache/campaigns.json");
      const cacheData = await cacheResponse.json();
      const cacheCampaign = cacheData.all.find((c: unknown) => c.id === campaignId);
      const cacheTime = performance.now() - cacheStart;
      newResults.cache = {
        time: cacheTime.toFixed(2),
        found: !!cacheCampaign,
        title: cacheCampaign?.title || "Not found",
      };
    } catch (error: Error | unknown) {
      newResults.cache = { error: error.message };
    }

    // Test 2: Direct API
    const apiStart = performance.now();
    try {
      const apiResponse = await fetch(`/api/campaigns/${campaignId}`);
      const apiData = await apiResponse.json();
      const apiTime = performance.now() - apiStart;
      newResults.api = {
        time: apiTime.toFixed(2),
        found: !!apiData.title,
        title: apiData.title || "Not found",
      };
    } catch (error: Error | unknown) {
      newResults.api = { error: error.message };
    }

    // Calculate improvement
    if (newResults.cache?.time && newResults.api?.time) {
      const improvement = (
        ((parseFloat(newResults.api.time) - parseFloat(newResults.cache.time)) /
          parseFloat(newResults.api.time)) *
        100
      ).toFixed(1);
      newResults.improvement = improvement;
    }

    setResults(newResults);
    setTesting(false);
  };

  useEffect(() => {
    runPerformanceTest();
  }, []);

  return (
    <div className="container mx-auto p-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">캠페인 로딩 성능 테스트</h1>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">📦 JSON 캐시 로딩</CardTitle>
          </CardHeader>
          <CardContent>
            {results.cache?.error ? (
              <p className="text-red-500">Error: {results.cache.error}</p>
            ) : results.cache ? (
              <div className="space-y-2">
                <p className="text-2xl font-bold text-green-600">
                  {results.cache.time}ms
                </p>
                <p className="text-gray-600">캠페인: {results.cache.title}</p>
              </div>
            ) : (
              <p className="text-gray-400">테스트 중...</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">🌐 API 직접 호출</CardTitle>
          </CardHeader>
          <CardContent>
            {results.api?.error ? (
              <p className="text-red-500">Error: {results.api.error}</p>
            ) : results.api ? (
              <div className="space-y-2">
                <p className="text-2xl font-bold text-orange-600">
                  {results.api.time}ms
                </p>
                <p className="text-gray-600">캠페인: {results.api.title}</p>
              </div>
            ) : (
              <p className="text-gray-400">테스트 중...</p>
            )}
          </CardContent>
        </Card>

        {results.improvement && (
          <Card className="bg-blue-50 border-blue-200">
            <CardHeader>
              <CardTitle className="text-xl">🚀 성능 개선</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">
                {parseFloat(results.improvement) > 0 ? "+" : ""}
                {results.improvement}% 빠름
              </p>
              <p className="text-gray-600 mt-2">
                JSON 캐시를 사용하여 로딩 속도가 크게 개선되었습니다!
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="mt-8 flex justify-center">
        <Button
          onClick={runPerformanceTest}
          disabled={testing}
          className="px-6 py-3"
        >
          {testing ? "테스트 중..." : "다시 테스트"}
        </Button>
      </div>

      <div className="mt-8 p-4 bg-gray-100 rounded-lg">
        <h3 className="font-semibold mb-2">테스트 정보:</h3>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• 캠페인 ID: {campaignId}</li>
          <li>• JSON 캐시: /cache/campaigns.json (37개 캠페인)</li>
          <li>• API 엔드포인트: /api/campaigns/[id]</li>
          <li>• 측정 방법: Performance API (브라우저 내장)</li>
        </ul>
      </div>
    </div>
  );
}
