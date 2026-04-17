import React, { createContext, useContext, useState, useCallback } from "react";

const ToastContext = createContext(null);

const ICONS = {
  success: "✓",
  error:   "✕",
  info:    "i",
  warning: "!",
};

const COLORS = {
  success: { bg: "#0f172a", accent: "#10b981", text: "#fff" },
  error:   { bg: "#0f172a", accent: "#ef4444", text: "#fff" },
  info:    { bg: "#0f172a", accent: "#3b82f6", text: "#fff" },
  warning: { bg: "#0f172a", accent: "#f59e0b", text: "#fff" },
};

function ToastItem({ id, message, type, onRemove }) {
  const { bg, accent, text } = COLORS[type] || COLORS.info;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
        background: bg,
        color: text,
        padding: "14px 18px",
        borderRadius: "14px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.25)",
        fontFamily: "Inter, sans-serif",
        fontSize: "0.88rem",
        fontWeight: "600",
        minWidth: "280px",
        maxWidth: "380px",
        borderLeft: `4px solid ${accent}`,
        animation: "slideIn 0.25s ease",
        cursor: "pointer",
      }}
      onClick={() => onRemove(id)}
    >
      <span
        style={{
          width: "22px",
          height: "22px",
          borderRadius: "50%",
          background: accent,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "0.75rem",
          fontWeight: "900",
          flexShrink: 0,
          color: "#fff",
        }}
      >
        {ICONS[type]}
      </span>
      <span style={{ flex: 1, lineHeight: "1.4" }}>{message}</span>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((message, type = "info", duration = 3000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => remove(id), duration);
  }, [remove]);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}

      {/* Toast container — fixed top-right */}
      <div
        style={{
          position: "fixed",
          top: "24px",
          right: "24px",
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          pointerEvents: "none",
        }}
      >
        <style>{`
          @keyframes slideIn {
            from { opacity: 0; transform: translateX(40px); }
            to   { opacity: 1; transform: translateX(0); }
          }
        `}</style>
        {toasts.map((t) => (
          <div key={t.id} style={{ pointerEvents: "all" }}>
            <ToastItem {...t} onRemove={remove} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Call anywhere inside <ToastProvider> to get { show } */
export function useToast() {
  return useContext(ToastContext);
}
