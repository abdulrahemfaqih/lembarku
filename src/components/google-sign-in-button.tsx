"use client";

import { useState } from "react";
import { signIn } from "@/lib/auth-client";
import { IconGoogle } from "@/components/ui/icons";

export function GoogleSignInButton() {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSignIn() {
    if (loading) return;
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
            "Email Google ini belum diizinkan masuk ke Lembarku. Gunakan email yang terdaftar.",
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
        aria-busy={loading}
        className="flex h-[52px] w-full items-center justify-center gap-3 rounded-[14px] bg-primary-soft px-5 text-sm font-bold text-navy transition-colors duration-150 hover:bg-[#D6E3FF] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
      >
        <IconGoogle className="h-5 w-5 shrink-0" />
        <span>{loading ? "Menghubungkan..." : "Masuk dengan Google"}</span>
      </button>
      {errorMessage ? (
        <p
          role="alert"
          className="mt-4 rounded-[14px] bg-[#FDECEB] px-4 py-3 text-sm font-medium text-wrong"
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
