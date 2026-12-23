export function PageLoading({ label = "Memuat halaman…" }: { label?: string }) {
  return (
    <div
      className="space-y-5"
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="space-y-2">
        <div className="h-3 w-40 rounded-full bg-slate-200" />
        <div className="h-6 w-64 max-w-full rounded-lg bg-slate-200" />
        <div className="h-3 w-full max-w-xl rounded-full bg-slate-100" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="h-3 w-24 rounded-full bg-slate-100" />
            <div className="mt-4 h-7 w-20 rounded-lg bg-slate-200" />
            <div className="mt-3 h-2.5 w-full rounded-full bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="h-3 w-32 rounded-full bg-slate-200" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="h-9 w-full rounded-lg bg-slate-100" />
          ))}
        </div>
      </div>

      <span className="sr-only">{label}</span>
    </div>
  );
}
