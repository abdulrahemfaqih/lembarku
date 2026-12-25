"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/auth-client";
import { clearPwaUserCache } from "./pwa-register";
import { IconLogout } from "./ui/icons";

export function AccountSignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      await clearPwaUserCache();
      await signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/");
            router.refresh();
          },
        },
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:border-wrong hover:bg-wrong-tint hover:text-wrong disabled:opacity-60"
    >
      <IconLogout className="h-4 w-4" />
      <span>{loading ? "Keluar..." : "Keluar"}</span>
    </button>
  );
}
