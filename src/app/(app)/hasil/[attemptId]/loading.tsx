export default function HasilLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat hasil latihan">
      <div className="h-5 w-40 rounded-[10px] bg-primary-soft" />
      <div className="h-56 rounded-2xl border border-border bg-surface p-6">
        <div className="h-10 w-32 rounded-[10px] bg-primary-soft" />
      </div>
      <div className="h-44 rounded-2xl border border-border bg-surface p-6">
        <div className="h-5 w-48 rounded-[10px] bg-primary-soft" />
      </div>
    </div>
  );
}
