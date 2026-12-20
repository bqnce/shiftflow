const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: "Employee" | "Admin";
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const TOKEN_KEY = "shiftflow_token";

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let errorMessage = `API hiba (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.message === "string") {
        errorMessage = data.message;
      } else if (data?.errors && typeof data.errors === "object") {
        const firstError = Object.values(data.errors).flat()[0];
        if (typeof firstError === "string") errorMessage = firstError;
      }
    } catch {
      // Ha nem JSON a hiba válasz, marad az alap státuszkódos üzenet
    }
    throw new Error(errorMessage);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}