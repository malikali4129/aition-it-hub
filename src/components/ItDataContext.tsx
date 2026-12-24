"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  type AuthUser,
  fetchAllItData,
  getCurrentUser,
  isCloudBackendConfigured,
  signOutUser,
} from "@/lib/backend";
import type { AllItData } from "@/lib/types";

const EMPTY_DATA: AllItData = {
  domains: [],
  servers: [],
  websites: [],
  services: [],
  credentials: [],
  sslKeys: [],
  notes: [],
};

export interface ToastMessage {
  id: number;
  text: string;
  tone: "success" | "error" | "info";
}

interface ItDataContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  isCloud: boolean;
  data: AllItData;
  dataLoading: boolean;
  dataError: string | null;
  setUser: (u: AuthUser | null) => void;
  refreshData: () => Promise<void>;
  signOut: () => Promise<void>;
  showToast: (text: string, tone?: ToastMessage["tone"]) => void;
}

const ItDataContext = createContext<ItDataContextValue | null>(null);

export function ItDataProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [data, setData] = useState<AllItData>(EMPTY_DATA);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const isCloud = isCloudBackendConfigured();

  const showToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "success") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshData = useCallback(async () => {
    setDataLoading(true);
    setDataError(null);
    const res = await fetchAllItData();
    setData(res.data);
    if (res.error) setDataError(res.error);
    setDataLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const u = await getCurrentUser();
      if (!active) return;
      setUser(u);
      setAuthLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      refreshData();
    } else {
      setData(EMPTY_DATA);
    }
  }, [user, refreshData]);

  const signOut = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setData(EMPTY_DATA);
    showToast("Signed out", "info");
  }, [showToast]);

  return (
    <ItDataContext.Provider
      value={{
        user,
        authLoading,
        isCloud,
        data,
        dataLoading,
        dataError,
        setUser,
        refreshData,
        signOut,
        showToast,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium shadow-lg border backdrop-blur-md transition-all ${
              t.tone === "error"
                ? "bg-rose-600/95 text-white border-rose-500"
                : t.tone === "info"
                ? "bg-slate-800/95 text-slate-100 border-slate-700"
                : "bg-emerald-600/95 text-white border-emerald-500"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ItDataContext.Provider>
  );
}

export function useItData() {
  const ctx = useContext(ItDataContext);
  if (!ctx) {
    throw new Error("useItData must be used inside ItDataProvider");
  }
  return ctx;
}
