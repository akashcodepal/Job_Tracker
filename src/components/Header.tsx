export function Header() {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900">
            Job Hub
          </h1>
          <p className="text-sm text-zinc-500">
            Local-first job aggregator with resume matching
          </p>
        </div>
        <div className="hidden items-center gap-2 text-xs text-zinc-400 sm:flex">
          <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">
            Local-first
          </span>
          <span className="rounded-full bg-blue-50 px-2 py-1 text-blue-700">
            No auto-apply
          </span>
        </div>
      </div>
    </header>
  );
}
