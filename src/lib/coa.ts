import { db } from "@/lib/db";
import type { CoaDocumentSummary } from "@/types/coa";

const publishedFileCoas: CoaDocumentSummary[] = [
  {
    id: "file-amq-079",
    batchNumber: "AMQ-079_D",
    lotNumber: "GA003",
    testingDate: "2026-11-30",
    testingProvider: "SideChain Analytics",
    purityResult: null,
    resultSummary: "Certificate of Analysis, report COA-2026-SC-05483. See the PDF for the reported results and sample details.",
    documentUrl: "/coas/5-amino-1mq-50mg-coa-2026-11-30.pdf",
    productName: "5-Amino-1MQ",
    productSlug: "5-amino-1mq",
  },
  {
    id: "file-pinealon-pin-026",
    batchNumber: "PIN-026_D",
    lotNumber: "GA003",
    testingDate: "2026-12-02",
    testingProvider: "SideChain Analytics",
    purityResult: null,
    resultSummary: "Certificate of Analysis, report COA-2026-SC-05485. See the PDF for the reported results and sample details.",
    documentUrl: "/coas/pinealon-10mg-coa-2026-12-02.pdf",
    productName: "Pinealon",
    productSlug: "pinealon",
  },
  {
    id: "file-motsc-mots-364",
    batchNumber: "MOTS-364_D",
    lotNumber: "GA004",
    testingDate: "2026-12-01",
    testingProvider: "SideChain Analytics",
    purityResult: null,
    resultSummary: "Certificate of Analysis, report COA-2026-SC-05753. See the PDF for the reported results and sample details.",
    documentUrl: "/coas/mots-c-10mg-coa-2026-12-01.pdf",
    productName: "MOTS-C",
    productSlug: "mots-c",
  },
  {
    id: "file-endo-endo-014",
    batchNumber: "ENDO-ENDO-014",
    lotNumber: null,
    testingDate: "2026-11-20",
    testingProvider: "SideChain Analytics",
    purityResult: null,
    resultSummary: "Bacterial endotoxin report COA-2026-SC-05584-EN. See the PDF for the reported sample results.",
    documentUrl: "/coas/retatrutide-10mg-endo-endo-014-2026-11-20.pdf",
    productName: "Retatrutide GLP-3",
    productSlug: "glp-3",
  },
  {
    id: "file-ret-604",
    batchNumber: "RET-604",
    lotNumber: null,
    testingDate: "2026-09-21",
    testingProvider: "SideChain Analytics",
    purityResult: null,
    resultSummary: "Certificate of Analysis, report COA-2026-SC-02632. See the PDF for the reported results and sample details.",
    documentUrl: "/coas/GA-002-RT-RET-604.pdf",
    productName: "Retatrutide GLP-3",
    productSlug: "glp-3",
  },
  {
    id: "file-nad-093",
    batchNumber: "NAD-093",
    lotNumber: null,
    testingDate: "2026-09-21",
    testingProvider: "SideChain Analytics",
    purityResult: null,
    resultSummary: "Certificate of Analysis, report COA-2026-SC-02628. See the PDF for the reported results and sample details.",
    documentUrl: "/coas/GA-002-NAD.pdf",
    productName: "NAD+",
    productSlug: "nad-plus",
  },
  {
    id: "file-kpv-063",
    batchNumber: "KPV-063",
    lotNumber: null,
    testingDate: "2026-09-21",
    testingProvider: "SideChain Analytics",
    purityResult: null,
    resultSummary: "Certificate of Analysis, report COA-2026-SC-02630. See the PDF for the reported results and sample details.",
    documentUrl: "/coas/GA-002-KPV.pdf",
    productName: "KPV",
    productSlug: "kpv",
  },
  {
    id: "file-ghk-237",
    batchNumber: "GHK-237_D",
    lotNumber: "GA004",
    testingDate: "2026-12-01",
    testingProvider: "SideChain Analytics",
    purityResult: null,
    resultSummary: "Certificate of Analysis, report COA-2026-SC-05486. See the PDF for the reported results and sample details.",
    documentUrl: "/coas/GA-002-GHK.pdf",
    productName: "GHK-Cu",
    productSlug: "ghk-cu",
  },
];

function includeFileCoas(documents: CoaDocumentSummary[]) {
  return [...documents, ...publishedFileCoas.filter((file) => !documents.some(
    (document) => document.productSlug === file.productSlug && document.batchNumber === file.batchNumber
  ))];
}

type CoaWithProduct = {
  id: string;
  batchNumber: string;
  lotNumber: string | null;
  testingDate: Date | null;
  testingProvider: string | null;
  purityResult: string | null;
  resultSummary: string | null;
  documentUrl: string | null;
  product: { name: string; slug: string };
};

function mapCoaDocument(doc: CoaWithProduct): CoaDocumentSummary {
  return {
    id: doc.id,
    batchNumber: doc.batchNumber,
    lotNumber: doc.lotNumber,
    testingDate: doc.testingDate?.toISOString() ?? null,
    testingProvider: doc.testingProvider,
    purityResult: doc.purityResult,
    resultSummary: doc.resultSummary,
    documentUrl: doc.documentUrl,
    productName: doc.product.name,
    productSlug: doc.product.slug,
  };
}

export async function getPublishedCoaDocuments(): Promise<CoaDocumentSummary[]> {
  try {
    const documents = await db.coaDocument.findMany({
      where: { published: true },
      include: { product: { select: { name: true, slug: true } } },
      orderBy: [{ testingDate: "desc" }, { createdAt: "desc" }],
    });

    return includeFileCoas(documents.map(mapCoaDocument));
  } catch {
    return publishedFileCoas;
  }
}

export async function searchPublishedCoaDocuments(
  query: string
): Promise<CoaDocumentSummary[]> {
  const trimmed = query.trim();
  if (!trimmed) return getPublishedCoaDocuments();

  try {
    const documents = await db.coaDocument.findMany({
      where: {
        published: true,
        OR: [
          { batchNumber: { contains: trimmed } },
          { lotNumber: { contains: trimmed } },
          { product: { name: { contains: trimmed } } },
          { testingProvider: { contains: trimmed } },
        ],
      },
      include: { product: { select: { name: true, slug: true } } },
      orderBy: [{ testingDate: "desc" }, { createdAt: "desc" }],
    });

    return includeFileCoas(documents.map(mapCoaDocument)).filter((doc) =>
      [doc.batchNumber, doc.lotNumber, doc.productName, doc.testingProvider]
        .some((field) => field?.toLowerCase().includes(trimmed.toLowerCase()))
    );
  } catch {
    return publishedFileCoas.filter((doc) =>
      [doc.batchNumber, doc.productName, doc.testingProvider]
        .some((field) => field?.toLowerCase().includes(trimmed.toLowerCase()))
    );
  }
}
