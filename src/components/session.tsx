"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  university: string;
  level: string | null;
  bio: string | null;
  wantCategory?: string | null;
  verified: boolean;
  vouches: number;
  swapsCompleted: number;
  rating: number;
  isAdmin?: boolean;
  nickname?: string | null;
  anonymous?: boolean;
  hall?: string | null;
  lat?: number | null;
  lng?: number | null;
};

type Ctx = {
  user: SessionUser | null;
  loading: boolean;
  supabase: boolean;
  isAdmin: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Ctx>({
  user: null,
  loading: true,
  supabase: false,
  isAdmin: false,
  refresh: async () => {},
  signOut: async () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [supabase, setSupabase] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth", { cache: "no-store" });
      const json = await res.json();
      setUser(json.user ?? null);
      setSupabase(Boolean(json.supabase));
      setIsAdmin(Boolean(json.user?.isAdmin));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "signout" }),
    });
    setUser(null);
    setIsAdmin(false);
    window.location.href = "/";
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <SessionContext.Provider value={{ user, loading, supabase, isAdmin, refresh, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
