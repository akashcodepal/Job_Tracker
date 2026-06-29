"use client";

interface RefreshButtonProps {
  onRefresh: () => void;
  isLoading: boolean;
  matcher: "keyword" | "embedding";
  onMatcherChange: (matcher: "keyword" | "embedding") => void;
}

export function RefreshButton({
  onRefresh,
  isLoading,
  matcher,
  onMatcherChange,
}: RefreshButtonProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onRefresh}
        disabled={isLoading}
        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {isLoading ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Fetching jobs...
          </>
        ) : (
          "Refresh Jobs"
        )}
      </button>

      <label className="flex items-center gap-2 text-sm text-zinc-600">
        <span>Matcher:</span>
        <select
          value={matcher}
          onChange={(e) =>
            onMatcherChange(e.target.value as "keyword" | "embedding")
          }
          className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-blue-500"
        >
          <option value="keyword">Keyword (fast)</option>
          <option value="embedding">Embeddings (semantic)</option>
        </select>
      </label>
    </div>
  );
}
