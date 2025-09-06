"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

export default function TestAuth() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [apiTestResult, setApiTestResult] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const accessToken = localStorage.getItem("accessToken") || localStorage.getItem("auth-token");
      setToken(accessToken);
    }
  }, []);

  const testAPICall = async () => {
    if (!token) {
      alert("토큰이 없습니다");
      return;
    }

    try {
      const response = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setApiTestResult(data);
    } catch (error) {
      console.error("API 테스트 실패:", error);
      setApiTestResult({ error: error.message });
    }
  };

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">인증 테스트 페이지</h1>
        
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">useAuth 훅 상태</h2>
          <div className="space-y-2">
            <p><strong>로딩 중:</strong> {isLoading ? "예" : "아니오"}</p>
            <p><strong>인증됨:</strong> {isAuthenticated ? "예" : "아니오"}</p>
            <p><strong>사용자 정보:</strong></p>
            {user && (
              <pre className="bg-gray-100 p-3 rounded mt-2">
                {JSON.stringify(user, null, 2)}
              </pre>
            )}
          </div>
          
          {isAuthenticated && (
            <button
              onClick={logout}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              로그아웃
            </button>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">로컬 스토리지 토큰</h2>
          <div className="space-y-2">
            <p><strong>토큰 존재:</strong> {token ? "예" : "아니오"}</p>
            {token && (
              <div className="bg-gray-100 p-3 rounded mt-2 overflow-x-auto">
                <code className="text-xs">{token.substring(0, 50)}...</code>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">API 직접 테스트</h2>
          <button
            onClick={testAPICall}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 mb-4"
          >
            /api/auth/me 호출
          </button>
          
          {apiTestResult && (
            <pre className="bg-gray-100 p-3 rounded">
              {JSON.stringify(apiTestResult, null, 2)}
            </pre>
          )}
        </div>

        <div className="mt-6 bg-yellow-100 border border-yellow-400 rounded-lg p-4">
          <h3 className="font-semibold mb-2">관리자 계정으로 로그인하려면:</h3>
          <p>1. <a href="/login" className="text-blue-600 underline">로그인 페이지</a>로 이동</p>
          <p>2. admin@starpick.co.kr / admin2024 로 로그인</p>
          <p>3. 이 페이지로 돌아와서 상태 확인</p>
        </div>

        <div className="mt-4">
          <a href="/admin" className="text-blue-600 underline">
            → 관리자 페이지로 이동 (테스트)
          </a>
        </div>
      </div>
    </div>
  );
}