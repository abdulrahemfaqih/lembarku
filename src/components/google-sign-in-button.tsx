"use client";

import { useState } from "react";
import { signIn } from "@/lib/auth-client";
import { IconGoogle } from "@/components/ui/icons";

export function GoogleSignInButton() {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSignIn() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await signIn.social({
        provider: "google",
        callbackURL: "/paket",
        errorCallbackURL: "/",
      });

      if (result?.error) {
        const msg = result.error.message?.toLowerCase() ?? "";
        if (msg.includes("email_not_allowed") || result.error.status === 403) {
          setErrorMessage(
            "Email Google ini belum diizinkan masuk ke Lembar. Gunakan email yang terdaftar.",
          );
        } else {
          setErrorMessage("Gagal memulai login Google. Silakan coba lagi.");
        }
        setLoading(false);
      }
    } catch {
      setErrorMessage("Tidak dapat terhubung ke layanan login. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleSignIn}
        disabled={loading}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-[10px] border border-border bg-surface px-5 text-sm font-bold text-navy shadow-[var(--shadow-control)] transition-colors duration-150 hover:border-primary hover:bg-primary-soft active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
      >
        <IconGoogle className="h-5 w-5 shrink-0" />
        <span>{loading ? "Mengalihkan ke Google..." : "Masuk dengan Google"}</span>
      </button>
      {errorMessage ? (
        <p
          role="alert"
          className="mt-3 rounded-[10px] border border-wrong bg-wrong-tint px-3 py-2 text-sm font-medium text-wrong"
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
