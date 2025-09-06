"use client";

import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

interface SimpleHomePageProps {
  initialSections?: unknown[];
}

function SimpleHomePage({ initialSections = [] }: SimpleHomePageProps) {
  return (
    <>
      <Header />
      <div className="min-h-screen bg-white main-content">
        <main className="container mx-auto px-6 py-8">
          <div className="text-center py-16">
            <h1 className="text-4xl font-bold mb-4">스타픽에 오신 것을 환영합니다</h1>
            <p className="text-gray-600 mb-8">공연 예약 플랫폼</p>
            <div className="bg-gray-100 rounded-lg p-8">
              <p className="text-gray-500">단순화된 버전 - 디버깅용</p>
              <p className="text-sm text-gray-400 mt-2">
                섹션 개수: {initialSections.length}
              </p>
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </>
  );
}

export default SimpleHomePage;