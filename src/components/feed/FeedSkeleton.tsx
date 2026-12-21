const SKELETON_ROWS = [0, 1, 2, 3] as const;

export function FeedSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading wall notes">
      {SKELETON_ROWS.map((row) => (
        <div key={row} className="wall-skeleton-post">
          <div className="wall-skeleton-line wall-skeleton-line--short" />
          <div className="wall-skeleton-line" />
          <div className="wall-skeleton-line wall-skeleton-line--med" />
        </div>
      ))}
    </div>
  );
}
