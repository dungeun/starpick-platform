"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import type { MenuItem } from "@/lib/stores/ui-config.store";

import { logger } from '../../../lib/logger/production-logger';
interface SortableMenuItemProps {
  menu: MenuItem;
  onUpdate: (id: string, updates: Partial<MenuItem>) => void;
  onDelete: (id: string) => void;
}

export function SortableMenuItemImproved({
  menu,
  onUpdate,
  onDelete,
}: SortableMenuItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState("");

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: menu.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleEditName = async () => {
    if (!editedName.trim()) {
      alert("메뉴 이름을 입력해주세요.");
      return;
    }

    try {
      const token =
        localStorage.getItem("accessToken") ||
        localStorage.getItem("auth-token");
      if (!token) {
        alert("인증이 필요합니다.");
        return;
      }

      logger.info(`메뉴 이름 업데이트 시작: ${menu.label} → ${editedName}`);

      // PostgreSQL 직접 업데이트 (언어팩 제거)
      const response = await fetch("/api/admin/ui-menus", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: menu.id,
          name: editedName,
          label: editedName, // 한글 라벨 직접 업데이트
        }),
      });

      logger.info(`메뉴 업데이트 응답: ${response.status}`);

      if (!response.ok) {
        const errorData = await response.text();
        logger.error("메뉴 업데이트 실패:", response.status, errorData);
        throw new Error(`메뉴 업데이트 실패: ${response.status}`);
      }

      const updatedData = await response.json();
      logger.info("메뉴 업데이트 성공:", updatedData);

      // UI 업데이트
      onUpdate(menu.id, { label: editedName, name: editedName });
      setIsEditing(false);

      alert("메뉴 이름이 업데이트되었습니다.");
    } catch (error) {
      logger.error("메뉴 이름 업데이트 실패:", error);
      alert(
        `메뉴 이름 업데이트 중 오류가 발생했습니다: ${error instanceof Error ? error.message : "알 수 없는 오류"}`,
      );
    }
  };

  // 메뉴 이름 표시 로직 단순화 - DB에서 가져온 한글 라벨 직접 사용
  const getDisplayName = () => {
    // PostgreSQL DB에서 가져온 label은 이미 한글이므로 그대로 사용
    return menu.label;
  };

  const displayName = getDisplayName();

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-white rounded-lg border ${isDragging ? "shadow-lg border-blue-500" : "border-gray-200"}`}
    >
      <div className="grid grid-cols-12 gap-2 items-center p-4">
        {/* 드래그 핸들 */}
        <div
          {...attributes}
          {...listeners}
          className="col-span-1 cursor-move text-gray-400 hover:text-gray-600"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </div>

        {/* 메뉴 이름 (표시용) */}
        <div className="col-span-3">
          {isEditing ? (
            <div className="flex space-x-1">
              <input
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                className="flex-1 px-2 py-1 border rounded text-sm focus:ring-2 focus:ring-blue-500"
                placeholder="메뉴 이름"
                autoFocus
              />
              <button
                onClick={handleEditName}
                className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
              >
                저장
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditedName("");
                }}
                className="px-2 py-1 bg-gray-400 text-white rounded text-xs hover:bg-gray-500"
              >
                취소
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <span className="font-medium">{displayName}</span>
              <button
                onClick={() => {
                  setIsEditing(true);
                  setEditedName(displayName);
                }}
                className="text-gray-400 hover:text-gray-600"
                title="이름 편집"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                  />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* 언어팩 키 (내부용) */}
        <div className="col-span-3">
          <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">
            {menu.id}
          </code>
        </div>

        {/* 링크 URL */}
        <div className="col-span-3">
          <input
            type="text"
            value={menu.href}
            onChange={(e) => onUpdate(menu.id, { href: e.target.value })}
            className="w-full px-2 py-1 border rounded text-sm focus:ring-2 focus:ring-blue-500"
            placeholder="링크 URL"
            title={
              menu.label.startsWith("category.")
                ? "카테고리 링크는 자동 생성됩니다"
                : "링크 URL을 입력하세요"
            }
            readOnly={menu.label.startsWith("category.")}
          />
        </div>

        {/* 작업 버튼 */}
        <div className="col-span-2 flex items-center justify-center space-x-2">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={menu.visible}
              onChange={(e) => onUpdate(menu.id, { visible: e.target.checked })}
              className="mr-1"
            />
            <span className="text-sm">표시</span>
          </label>
          <button
            onClick={() => onDelete(menu.id)}
            className="text-red-500 hover:text-red-700"
            title="삭제"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
