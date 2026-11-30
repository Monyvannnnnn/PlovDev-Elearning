import React from "react";
import { useUpload } from "../../context/UploadContext";
import { CheckCircle, XCircle, Loader2, X } from "lucide-react";

export default function UploadNotification() {
  const { activeUpload, setActiveUpload } = useUpload();

  if (!activeUpload) return null;

  const { courseTitle, progress, status, message } = activeUpload;
  const isDone = status === "done";
  const isFailed = status === "failed";
  const isActive = !isDone && !isFailed;

  return (
    <div
      className="upload-notification-pill"
      style={{
        position: "fixed",
        bottom: "24px",
        right: "24px",
        zIndex: 9999,
        width: "320px",
        background: isDone
          ? "linear-gradient(135deg, #065f46, #059669)"
          : isFailed
          ? "linear-gradient(135deg, #7f1d1d, #dc2626)"
          : "linear-gradient(135deg, #1e293b, #0f172a)",
        borderRadius: "16px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
        padding: "16px",
        color: "#fff",
        fontFamily: "'Inter', sans-serif",
        border: isDone
          ? "1px solid #10b98140"
          : isFailed
          ? "1px solid #ef444440"
          : "1px solid #334155",
        transition: "all 0.3s ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div style={{ flexShrink: 0 }}>
          {isDone && <CheckCircle className="w-[22px] h-[22px] text-[#10b981]" />}
          {isFailed && <XCircle className="w-[22px] h-[22px] text-[#ef4444]" />}
          {isActive && <Loader2 className="w-[22px] h-[22px] animate-spin text-[#facc15]" />}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: "13px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {isDone ? "Upload Complete! 🎉" : isFailed ? "Upload Failed" : "Uploading Course..."}
          </div>
          <div style={{ fontSize: "11px", color: isDone ? "#6ee7b7" : isFailed ? "#fca5a5" : "#94a3b8", marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {courseTitle}
          </div>
        </div>

        <button
          onClick={() => setActiveUpload(null)}
          style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", padding: "2px" }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress Bar */}
      <div style={{ marginTop: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#94a3b8", marginBottom: "4px" }}>
          <span style={{ truncate: "true", maxWidth: "80%" }}>{message}</span>
          <span style={{ marginLeft: "auto" }}>{progress}%</span>
        </div>
        <div style={{ width: "100%", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: "999px", height: "6px", overflow: "hidden" }}>
          <div style={{ height: "100%", backgroundColor: isDone ? "#10b981" : isFailed ? "#ef4444" : "#facc15", width: `${progress}%`, transition: "width 0.2s ease" }} />
        </div>
      </div>
    </div>
  );
}

// Keep the export for startUploadNotification to avoid broken imports else where, but make it a no-op
export function startUploadNotification() {}
