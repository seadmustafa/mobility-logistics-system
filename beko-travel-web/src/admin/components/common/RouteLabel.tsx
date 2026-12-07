import { ArrowRight } from "lucide-react";

/** "Tirana → Rome" with an accessible arrow. */
export function RouteLabel({
  origin,
  destination,
  strong,
}: {
  origin: string;
  destination: string;
  strong?: boolean;
}) {
  const Tag = strong ? "strong" : "span";
  return (
    <Tag className="route-label">
      {origin}
      <ArrowRight size={16} aria-label="→" role="img" />
      {destination}
    </Tag>
  );
}
