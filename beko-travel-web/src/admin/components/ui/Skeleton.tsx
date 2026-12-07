export function Skeleton({
  height = 16,
  width = "100%",
  radius,
}: {
  height?: number;
  width?: number | string;
  radius?: number;
}) {
  return (
    <span className="skeleton" style={{ height, width, borderRadius: radius }} aria-hidden="true" />
  );
}

/** Placeholder for a list of cards/rows while data loads. */
export function SkeletonList({ count = 3, height = 72 }: { count?: number; height?: number }) {
  return (
    <div className="stack" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={height} radius={10} />
      ))}
    </div>
  );
}
