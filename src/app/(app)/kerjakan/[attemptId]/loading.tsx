export default function WorkspaceLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat lembar pengerjaan">
      <div className="h-16 rounded-2xl border border-border bg-surface" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="h-28 w-full bg-primary-soft" />
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 w-full rounded-[10px] bg-primary-soft" />
            ))}
          </div>
        </div>
        <div className="hidden h-96 rounded-2xl border border-border bg-surface p-5 lg:block">
          <div className="h-5 w-36 rounded-[10px] bg-primary-soft" />
          <div className="mt-4 grid grid-cols-5 gap-2">
            {Array.from({ length: 15 }, (_, idx) => (
              <div key={idx} className="h-12 rounded-[10px] bg-primary-soft" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
