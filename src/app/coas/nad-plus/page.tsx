import type { Metadata } from "next";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "NAD+ COAs",
  description: "View NAD+ analysis reports.",
};

const certificates = [
  {
    label: "NAD+ COA — GA-002",
    url: "/coas/GA-002-NAD.pdf",
  },
  {
    label: "NAD+ 1000 mg COA — COA-2026-SC-06094",
    url: "/coas/nad-1000mg-coa.pdf",
  },
];

export default function NadCoasPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold text-navy-deep">NAD+ COAs</h1>
      <p className="mt-3 text-muted-foreground">
        Select a certificate of analysis. Each certificate opens in a new tab.
        These reports apply only to the submitted samples and do not verify
        other vials, lots, or batches.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {certificates.map((certificate) => (
          <li key={certificate.url}>
            <a
              href={certificate.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-2xl border border-teal/30 bg-white p-6 font-bold text-navy-deep shadow-sm transition hover:border-teal hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2"
            >
              <FileText className="h-6 w-6 shrink-0 text-teal" aria-hidden="true" />
              {certificate.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
