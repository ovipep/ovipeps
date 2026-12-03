import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cagrilintide COA",
  description: "Cagrilintide certificate of analysis availability.",
};

export default function CagrilintideCoaPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold text-navy-deep">Cagrilintide COA</h1>
      <p className="mt-3 text-muted-foreground">
        A certificate of analysis PDF is not available yet.
      </p>
    </section>
  );
}
