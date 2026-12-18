"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiFetch } from "@/lib/api";
import { UserCompany } from "@/lib/companies";

export interface User {
  id: number;
  fullName: string;
  email: string;
  isSystemAdmin: boolean;
  companies: UserCompany[];
}

interface AuthResponse {
  token: string;
  user: User;
}

interface AuthContextValue {
  user: User | null;
  activeCompany: UserCompany | null;
  isLoading: boolean;
  setActiveCompanyId: (companyId: number) => void;
  refreshUser: () => Promise<User | null>;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const TOKEN_KEY = "shiftflow_token"; // <- HA nálad más a localStorage kulcs neve az api.ts-ben, azt használd!
const ACTIVE_COMPANY_KEY = "shiftflow_active_company_id";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [activeCompanyId, setActiveCompanyIdState] = useState<number | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);

  const setActiveCompanyId = useCallback((companyId: number) => {
    setActiveCompanyIdState(companyId);
    if (typeof window !== "undefined") {
      localStorage.setItem(ACTIVE_COMPANY_KEY, String(companyId));
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const me = await apiFetch<User>("/api/auth/me");
      setUser(me);
      return me;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ACTIVE_COMPANY_KEY);
      setUser(null);
      setActiveCompanyIdState(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const savedCompany = localStorage.getItem(ACTIVE_COMPANY_KEY);
    if (savedCompany && !Number.isNaN(Number(savedCompany))) {
      setActiveCompanyIdState(Number(savedCompany));
    }

    if (!token) {
      setIsLoading(false);
      return;
    }

    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem(TOKEN_KEY, res.token);
    setUser(res.user);
    if (res.user.companies.length > 0) {
      const firstId = res.user.companies[0].companyId;
      setActiveCompanyIdState(firstId);
      localStorage.setItem(ACTIVE_COMPANY_KEY, String(firstId));
    } else {
      setActiveCompanyIdState(null);
      localStorage.removeItem(ACTIVE_COMPANY_KEY);
    }
  }, []);

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      await apiFetch<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ fullName, email, password }),
      });
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ACTIVE_COMPANY_KEY);
    setUser(null);
    setActiveCompanyIdState(null);
  }, []);

  // Mindig érvényes, a felhasználóhoz tartozó céget ad vissza (másik fiók ID-ja nem ragadhat bent)
  const activeCompany = useMemo(() => {
    if (!user || user.companies.length === 0) return null;
    return (
      user.companies.find((c) => c.companyId === activeCompanyId) ??
      user.companies[0]
    );
  }, [user, activeCompanyId]);

  return (
    <AuthContext.Provider
      value={{
        user,
        activeCompany,
        isLoading,
        setActiveCompanyId,
        refreshUser,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth csak AuthProvideren belül használható.");
  }
  return ctx;
}