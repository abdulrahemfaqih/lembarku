export default function PaketLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat beranda">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-36 rounded-[10px] bg-primary-soft" />
          <div className="h-4 w-64 rounded-[10px] bg-primary-soft" />
        </div>
        <div className="h-11 w-36 rounded-[10px] bg-primary-soft" />
      </div>

      {/* Placeholder statis panel biru utama */}
      <div className="h-40 w-full rounded-2xl bg-primary-soft" />

      {/* Placeholder statis ringkasan */}
      <div className="h-20 w-full rounded-2xl border border-border bg-surface p-5">
        <div className="grid grid-cols-3 gap-4">
          <div className="h-10 rounded-[10px] bg-primary-soft" />
          <div className="h-10 rounded-[10px] bg-primary-soft" />
          <div className="h-10 rounded-[10px] bg-primary-soft" />
        </div>
      </div>

      {/* Placeholder statis daftar paket */}
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 w-full rounded-2xl border border-border bg-surface p-5"
          >
            <div className="h-4 w-36 rounded-[10px] bg-primary-soft" />
            <div className="mt-3 h-5 w-52 rounded-[10px] bg-primary-soft" />
            <div className="mt-3 h-2 w-64 rounded-full bg-primary-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}
