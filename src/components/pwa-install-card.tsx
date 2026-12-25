"use client";

import { useEffect, useState } from "react";
import { IconCheckCircle, IconDownload } from "@/components/ui/icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallCard() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setInstallEvent(null);
      setInstalled(true);
    };

    if (isStandalone) {
      queueMicrotask(() => setInstalled(true));
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === "accepted") {
      setInstalled(true);
    }
    setInstallEvent(null);
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
      <h2 className="text-base font-bold text-navy">Aplikasi di perangkat</h2>
      {installed ? (
        <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-correct">
          <IconCheckCircle className="h-4 w-4 shrink-0" />
          <span>Lembar sudah terpasang sebagai aplikasi di perangkat ini.</span>
        </p>
      ) : installEvent ? (
        <div className="mt-2 space-y-3">
          <p className="text-sm text-muted">
            Pasang Lembar ke layar utama agar terbuka lebih cepat dalam tampilan penuh dan lebih stabil saat koneksi lambat.
          </p>
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-bold text-white shadow-[var(--shadow-control)] transition-colors duration-150 hover:bg-primary-hover active:translate-y-px"
          >
            <IconDownload className="h-4 w-4" />
            <span>Pasang aplikasi</span>
          </button>
        </div>
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Kamu bisa memasang Lembar dari menu browser: di Chrome pilih menu titik tiga lalu &quot;Tambahkan ke layar utama&quot;, atau di Safari iOS ketuk ikon Bagikan lalu &quot;Tambah ke Layar Utama&quot;.
        </p>
      )}
    </section>
  );
}
