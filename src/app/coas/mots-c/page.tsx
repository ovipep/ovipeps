import type { Metadata } from "next";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "MOTS-C COAs",
  description: "View MOTS-C certificates of analysis.",
};

const certificates = [
  {
    label: "MOTS-C COA — August 23, 2026",
    url: "/coas/mots-c-coa-2026-08-23.pdf",
  },
  {
    label: "MOTS-C 10 mg COA — Sample MOTS-364_D (December 1, 2026)",
    url: "/coas/mots-c-10mg-coa-2026-12-01.pdf",
  },
];

export default function MotsCCoasPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold text-navy-deep">MOTS-C COAs</h1>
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
