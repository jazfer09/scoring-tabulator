import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

interface ToastMsg {
  id: number;
  text: string;
  kind: "info" | "error";
}

interface ToastContextValue {
  notify: (text: string, kind?: "info" | "error") => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const notify = useCallback((text: string, kind: "info" | "error" = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => {
      setToasts((t) => t.filter((m) => m.id !== id));
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div style={{ position: "fixed", bottom: 0, right: 0, zIndex: 100 }}>
        {toasts.map((t, i) => (
          <div
            key={t.id}
            className={`toast ${t.kind === "error" ? "error" : ""}`}
            style={{ bottom: `${20 + i * 64}px`, position: "fixed", right: "20px" }}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
