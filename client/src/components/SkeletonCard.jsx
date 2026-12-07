export default function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/60">
      <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
      <div className="mt-4 space-y-2.5 px-1 pb-1">
        <div className="flex items-center justify-between">
          <div className="h-3 w-16 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-3 w-10 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        </div>
        <div className="h-5 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-6 w-20 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-9 w-24 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
        </div>
      </div>
    </div>
  );
}
