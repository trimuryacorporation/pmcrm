export default function Loading({ label = 'Loading workspace...' }) {
  return (
    <div className="grid min-h-[55vh] place-items-center" role="status" aria-live="polite" aria-label={label}>
      <div className="flex items-center gap-4 rounded-md border border-slate-200 bg-white px-6 py-5 shadow-sm">
        <div aria-hidden="true" className="flex h-10 items-center gap-1">
          {[0, 1, 2, 3].map((bar) => (
            <span
              key={bar}
              className="workspace-loading-bar h-5 w-1.5 rounded-sm bg-indigo-600"
              style={{ animationDelay: `${bar * 110}ms` }}
            />
          ))}
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-700">{label}</p>
          <p className="mt-1 text-xs text-slate-500">Please wait a moment</p>
          <div aria-hidden="true" className="mt-3 h-1 w-40 overflow-hidden rounded-sm bg-slate-100">
            <span className="workspace-loading-progress block h-full w-1/3 bg-indigo-600" />
          </div>
        </div>
      </div>
    </div>
  );
}
