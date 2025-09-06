"use client";

export default function DebugPage() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Debug Test Page</h1>
        <p className="text-gray-600">
          If you can see this page without hydration errors, the issue is in the HomePage component.
        </p>
      </div>
    </div>
  );
}