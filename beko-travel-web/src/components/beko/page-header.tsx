import { Reveal } from "@/components/beko/primitives";

export function PageHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 mesh-bg opacity-60" />
      <div className="absolute inset-0 grid-bg opacity-40" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background pointer-events-none" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <Reveal>
          <h1 className="text-4xl sm:text-5xl font-bold">{title}</h1>
          {sub && <p className="mt-3 text-lg text-muted-foreground max-w-2xl">{sub}</p>}
        </Reveal>
      </div>
    </section>
  );
}
