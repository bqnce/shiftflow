"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/base/buttons/button";
import { useAuth } from "@/context/AuthContext";

export default function RegisterPage() {
  const { user, isLoading, register } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace("/dashboard");
    }
  }, [user, isLoading, router]);

  const passwordLongEnough = password.length >= 8;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Add meg a teljes neved (legalább 2 karakter).");
      return;
    }

    if (!passwordLongEnough) {
      setError("A jelszónak legalább 8 karakter hosszúnak kell lennie.");
      return;
    }

    if (password !== confirmPassword) {
      setError("A két megadott jelszó nem egyezik.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register(fullName.trim(), email.trim(), password);
      toast.success("Fiók létrehozva! Most már bejelentkezhetsz.");
      router.push("/login");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Sikertelen regisztráció."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Fiók létrehozása"
      subtitle="Regisztrálj a ShiftFlow-ba, majd csatlakozz a cégedhez e-maillel vagy meghívókóddal."
      footer={
        <>
          Van már fiókod?{" "}
          <Link
            href="/login"
            className="font-medium text-[#4d77a8] transition-colors duration-200 ease-out hover:text-[#345278]"
          >
            Bejelentkezés
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            Teljes név
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="pl. Kovács Anna"
              className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 ease-out hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            E-mail cím
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nev@ceg.hu"
              className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 ease-out hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            Jelszó
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Legalább 8 karakter"
              className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 ease-out hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Jelszó elrejtése" : "Jelszó megjelenítése"
              }
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors duration-200 ease-out hover:bg-slate-100 hover:text-slate-700"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="register-confirm"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            Jelszó megerősítése
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-confirm"
              type={showConfirm ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Írd be újra a jelszót"
              className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 ease-out hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={
                showConfirm ? "Jelszó elrejtése" : "Jelszó megjelenítése"
              }
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors duration-200 ease-out hover:bg-slate-100 hover:text-slate-700"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Finom élő állapotjelző */}
          {password.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 transition-colors duration-200 ${
                  passwordLongEnough ? "text-emerald-600" : "text-slate-400"
                }`}
              >
                <Check className="h-3 w-3" />
                Min. 8 karakter
              </span>
              {confirmPassword.length > 0 && (
                <span
                  className={`inline-flex items-center gap-1 transition-colors duration-200 ${
                    passwordsMatch ? "text-emerald-600" : "text-red-500"
                  }`}
                >
                  <Check className="h-3 w-3" />
                  {passwordsMatch ? "Jelszavak egyeznek" : "Nem egyezik"}
                </span>
              )}
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="medium"
          disabled={isSubmitting}
          className="group mt-2 !h-11 !w-full !rounded-xl !bg-[#4d77a8] !text-sm !font-medium !text-white shadow-sm transition-all duration-200 ease-out hover:!bg-[#3e6491] hover:shadow-md disabled:opacity-60"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Fiók létrehozása...
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              Regisztráció
              <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
            </span>
          )}
        </Button>
      </form>
    </AuthShell>
  );
}