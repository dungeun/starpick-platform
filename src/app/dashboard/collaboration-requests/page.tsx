"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthService } from "@/lib/auth";
import { apiGet, apiPost } from "@/lib/api/client";
import { logger } from "@/lib/logger/production-logger";
import {
  MessageCircle,
  CheckCircle,
  XCircle,
  Calendar,
  DollarSign,
  Building,
  Clock,
} from "lucide-react";

interface CollaborationRequest {
  id: string;
  title: string;
  description: string;
  budget?: number;
  timeline?: string;
  status: string;
  created_at: string;
  updated_at: string;
  special_requirements?: string;
}

export default function CollaborationRequestsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [requests, setRequests] = useState<CollaborationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const checkAuth = async () => {
      try {
        let currentUser = AuthService.getCurrentUser();
        
        if (!currentUser) {
          const storedUser = localStorage.getItem("user");
          if (!storedUser) {
            router.push("/login");
            return;
          }
          currentUser = JSON.parse(storedUser);
        }

        if (currentUser?.type?.toUpperCase() !== "INFLUENCER") {
          router.push("/login");
          return;
        }

        setUser(currentUser);
        await fetchCollaborationRequests();
      } catch (error) {
        logger.error("Auth check error:", error as Error);
        router.push("/login");
      }
    };

    checkAuth();
  }, []);

  const fetchCollaborationRequests = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch("/api/collaboration-requests", {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setRequests(data.collaborationRequests || []);
      } else {
        console.error("Failed to fetch collaboration requests");
      }
    } catch (error) {
      logger.error("Collaboration requests fetch error:", error as Error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResponse = async (requestId: string, status: "ACCEPTED" | "REJECTED") => {
    try {
      const token = localStorage.getItem("token");
      
      const response = await fetch(`/api/collaboration-requests/${requestId}/respond`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        alert(status === "ACCEPTED" ? "협업 요청을 수락했습니다!" : "협업 요청을 거절했습니다.");
        await fetchCollaborationRequests();
      } else {
        alert("요청 처리에 실패했습니다.");
      }
    } catch (error) {
      console.error("Request response error:", error);
      alert("요청 처리 중 오류가 발생했습니다.");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "text-yellow-600 bg-yellow-100";
      case "ACCEPTED":
        return "text-green-600 bg-green-100";
      case "REJECTED":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "PENDING":
        return "대기중";
      case "ACCEPTED":
        return "수락됨";
      case "REJECTED":
        return "거절됨";
      default:
        return status;
    }
  };

  const filteredRequests = requests.filter(request => {
    if (filter === "all") return true;
    return request.status === filter.toUpperCase();
  });

  if (!user) {
    return <div className="flex justify-center items-center h-screen">로딩 중...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">협업 요청</h1>
          <p className="text-gray-600">기획사에서 보낸 협업 요청을 확인하고 관리하세요</p>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-lg shadow-sm p-1 mb-8 inline-flex">
          {[
            { key: "all", label: "전체" },
            { key: "pending", label: "대기중" },
            { key: "accepted", label: "수락됨" },
            { key: "rejected", label: "거절됨" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${ 
                filter === tab.key
                  ? "bg-cyan-600 text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Collaboration Requests */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {filter === "all" ? "협업 요청이 없습니다" : `${getStatusText(filter)} 요청이 없습니다`}
            </h3>
            <p className="text-gray-600">기획사에서 협업 요청을 보내면 여기에 표시됩니다.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredRequests.map((request) => (
              <div
                key={request.id}
                className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold">{request.title}</h3>
                      <span
                        className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(request.status)}`}
                      >
                        {getStatusText(request.status)}
                      </span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600 mb-3">
                      <Building className="w-4 h-4 mr-1" />
                      <span>기획사</span>
                      <Clock className="w-4 h-4 ml-4 mr-1" />
                      <span>{new Date(request.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <h4 className="font-medium mb-2">메시지</h4>
                  <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">
                    {request.description}
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  {request.budget && (
                    <div className="flex items-center">
                      <DollarSign className="w-5 h-5 text-green-600 mr-2" />
                      <div>
                        <span className="text-sm text-gray-600">예산</span>
                        <p className="font-semibold">
                          ₩{request.budget.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  )}
                  {request.timeline && (
                    <div className="flex items-center">
                      <Calendar className="w-5 h-5 text-blue-600 mr-2" />
                      <div>
                        <span className="text-sm text-gray-600">일정</span>
                        <p className="font-semibold">{request.timeline}</p>
                      </div>
                    </div>
                  )}
                </div>

                {request.status === "PENDING" && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleRequestResponse(request.id, "ACCEPTED")}
                      className="flex-1 flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      수락
                    </button>
                    <button
                      onClick={() => handleRequestResponse(request.id, "REJECTED")}
                      className="flex-1 flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      거절
                    </button>
                  </div>
                )}

                {request.status === "ACCEPTED" && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                      <span className="text-green-800 font-medium">협업이 승인되었습니다</span>
                    </div>
                    <p className="text-green-700 text-sm mt-1">
                      기획사에서 연락을 드릴 예정입니다.
                    </p>
                  </div>
                )}

                {request.status === "REJECTED" && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <XCircle className="w-5 h-5 text-red-600 mr-2" />
                      <span className="text-red-800 font-medium">협업이 거절되었습니다</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}