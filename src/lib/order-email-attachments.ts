import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Attachment } from "resend";

const RETATRUTIDE_PRODUCT_SLUG = "glp-3";
const RETATRUTIDE_GUIDE_FILENAME =
  "OVIpeps-Retatrutide-Research-Handling-Guide.pdf";
const RETATRUTIDE_GUIDE_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  RETATRUTIDE_GUIDE_FILENAME
);
const CJC_IPAMORELIN_FILENAME = "OVIpeps_CJC-1295_Ipamorelin_Protocol.pdf";
const CJC_IPAMORELIN_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  CJC_IPAMORELIN_FILENAME,
);
const MOTSC_FILENAME = "OVIpeps_MOTS-c_Mitochondrial_Peptide.pdf";
const MOTSC_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  MOTSC_FILENAME,
);
const NAD_PLUS_FILENAME = "NAD+ (Nicotinamide Adenine Dinucleotide).pdf";
const NAD_PLUS_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  NAD_PLUS_FILENAME,
);
const BPC157_FILENAME = "OVIpeps_BPC-157_Research_Guide.pdf";
const BPC157_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  BPC157_FILENAME,
);
const KPV_FILENAME = "KPV.pdf";
const KPV_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  KPV_FILENAME,
);
const TB500_FILENAME = "TB-500.pdf";
const TB500_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  TB500_FILENAME,
);
const TIRZEPATIDE_FILENAME = "Tirzepatide.pdf";
const TIRZEPATIDE_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  TIRZEPATIDE_FILENAME,
);
const SEMAX_FILENAME = "Semax.pdf";
const SEMAX_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  SEMAX_FILENAME,
);
const SELANK_FILENAME = "Selank.pdf";
const SELANK_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  SELANK_FILENAME,
);
const CAGRILINTIDE_FILENAME = "Cagrilintide.pdf";
const CAGRILINTIDE_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  CAGRILINTIDE_FILENAME,
);
const PINEALON_FILENAME = "Pinealon.pdf";
const PINEALON_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  PINEALON_FILENAME,
);
const TESAMORELIN_FILENAME = "Tesamorelin.pdf";
const TESAMORELIN_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  TESAMORELIN_FILENAME,
);
const GHKCU_FILENAME = "GHK-Cu (Copper Peptide Complex) Peptide.pdf";
const GHKCU_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  GHKCU_FILENAME,
);
const EPITHALON_FILENAME = "Epithalon.pdf";
const EPITHALON_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  EPITHALON_FILENAME,
);
const SS31_FILENAME = "SS-31.pdf";
const SS31_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  SS31_FILENAME,
);
const DSIP_FILENAME = "DSIP.pdf";
const DSIP_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  DSIP_FILENAME,
);
const PEPTIDE_REFERENCE_FILENAME = "peptide_reference.pdf";
const PEPTIDE_REFERENCE_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "email-attachments",
  PEPTIDE_REFERENCE_FILENAME,
);

let retatrutideGuideContent: Promise<Buffer> | undefined;
let cjcIpamorelinContent: Promise<Buffer> | undefined;
let motscContent: Promise<Buffer> | undefined;
let nadPlusContent: Promise<Buffer> | undefined;
let bpc157Content: Promise<Buffer> | undefined;
let kpvContent: Promise<Buffer> | undefined;
let tb500Content: Promise<Buffer> | undefined;
let tirzepatideContent: Promise<Buffer> | undefined;
let semaxContent: Promise<Buffer> | undefined;
let selankContent: Promise<Buffer> | undefined;
let cagrilintideContent: Promise<Buffer> | undefined;
let pinealonContent: Promise<Buffer> | undefined;
let tesamorelinContent: Promise<Buffer> | undefined;

let ghkCuContent: Promise<Buffer> | undefined;
let epithalonContent: Promise<Buffer> | undefined;
let ss31Content: Promise<Buffer> | undefined;
let dsipContent: Promise<Buffer> | undefined;
let peptideReferenceContent: Promise<Buffer> | undefined;

export function isCjcIpamorelinOrderItem(item: {
  productName: string;
  sku: string;
}) {
  return isCjcIpamorelinProduct({ name: item.productName, slug: "" }) ||
    /^CJC\s*[-/]?\s*IPA(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim());
}

export function isCjcIpamorelinProduct(product: {
  slug: string;
  name: string;
}) {
  const slug = product.slug.trim().toLowerCase();
  return (
    slug === "cjc-ipamorelin" ||
    slug === "cjc-1295-ipamorelin" ||
    /^cjc(?:[-\s]?1295)?\s*(?:\+|\/|&|and)\s*ipamorelin(?:\s*\([^)]*\))?(?:\s+\d+(?:\.\d+)?\s*mg)?$/i.test(
      product.name.trim(),
    ) ||
    /^cjc\s*[-/]?\s*ipa$/i.test(product.name.trim())
  );
}

export function isMotscOrderItem(item: { productName: string; sku: string }) {
  return (
    isMotscProduct({ name: item.productName, slug: "" }) ||
    /^MOTS?C(?:-|$)/i.test(item.sku.trim())
  );
}

export function isMotscProduct(product: { slug: string; name: string }) {
  return /\bmots?[-\s]?c\b/i.test(`${product.slug} ${product.name}`);
}

export function isNadPlusOrderItem(item: { productName: string; sku: string }) {
  return (
    isNadPlusProduct({ name: item.productName, slug: "" }) ||
    /^NAD(?:\+|PLUS|[-_]|$)/i.test(item.sku.trim())
  );
}

export function isNadPlusProduct(product: { slug: string; name: string }) {
  return (
    product.slug.trim().toLowerCase() === "nad-plus" ||
    /^nad(?:\s*\+|\s+plus)?(?:\s|$)/i.test(product.name.trim())
  );
}

export function isBpc157OrderItem(item: { productName: string; sku: string }) {
  return (
    isBpc157Product({ name: item.productName, slug: "" }) ||
    /^BPC[-_]?157(?:-|$)/i.test(item.sku.trim())
  );
}

export function isBpc157Product(product: { slug: string; name: string }) {
  return (
    product.slug.trim().toLowerCase() === "bpc-157" ||
    /^bpc[-\s]?157(?:\s+\d+(?:\.\d+)?\s*mg)?$/i.test(product.name.trim())
  );
}

export function isKpvOrderItem(item: { productName: string; sku: string }) {
  return (
    isKpvProduct({ name: item.productName, slug: "" }) ||
    /^KPV(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim())
  );
}

export function isKpvProduct(product: { slug: string; name: string }) {
  return (
    product.slug.trim().toLowerCase() === "kpv" ||
    /^kpv(?:\s+\d+(?:\.\d+)?\s*mg)?$/i.test(product.name.trim())
  );
}

export function isTb500OrderItem(item: { productName: string; sku: string }) {
  return (
    isTb500Product({ name: item.productName, slug: "" }) ||
    /^TB[-_]?500(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim())
  );
}

export function isTb500Product(product: { slug: string; name: string }) {
  return (
    product.slug.trim().toLowerCase() === "tb-500" ||
    /^tb[-\s]?500(?:\s+\d+(?:\.\d+)?\s*mg)?$/i.test(product.name.trim())
  );
}

export function isTirzepatideOrderItem(item: { productName: string; sku: string }) {
  return isTirzepatideProduct({ slug: "", name: item.productName }) ||
    /^TIRZEP(?:ATIDE|ETIDE)(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim());
}
export function isTirzepatideProduct(product: { slug: string; name: string }) {
  return /tirzep[ae]tide/i.test(`${product.slug} ${product.name}`);
}
export function isSemaxOrderItem(item: { productName: string; sku: string }) {
  return isSemaxProduct({ slug: "", name: item.productName }) ||
    /^(?:SEMAX|CMAC)(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim());
}
export function isSemaxProduct(product: { slug: string; name: string }) {
  return /\b(?:semax|cmac)\b/i.test(`${product.slug} ${product.name}`);
}
export function isSelankOrderItem(item: { productName: string; sku: string }) {
  return isSelankProduct({ slug: "", name: item.productName }) ||
    /^(?:SELANK|CLAN)(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim());
}
export function isSelankProduct(product: { slug: string; name: string }) {
  return /\b(?:selank|clan)\b/i.test(`${product.slug} ${product.name}`);
}
export function isCagrilintideOrderItem(item: { productName: string; sku: string }) {
  return isCagrilintideProduct({ slug: "", name: item.productName }) ||
    /^(?:CAGRI|CAGRILINTIDE)(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim());
}
export function isCagrilintideProduct(product: { slug: string; name: string }) {
  return /\bcagrilintide\b/i.test(`${product.slug} ${product.name}`);
}
export function isPinealonOrderItem(item: { productName: string; sku: string }) {
  return isPinealonProduct({ slug: "", name: item.productName }) ||
    /^(?:PINEALON|PINE)(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim());
}
export function isPinealonProduct(product: { slug: string; name: string }) {
  return /\bpinealon\b/i.test(`${product.slug} ${product.name}`);
}
export function isTesamorelinOrderItem(item: { productName: string; sku: string }) {
  return isTesamorelinProduct({ slug: "", name: item.productName }) ||
    /^(?:TESAMORELIN|TESA)(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim());
}
export function isTesamorelinProduct(product: { slug: string; name: string }) {
  return /\btesamorelin\b/i.test(`${product.slug} ${product.name}`);
}

export function isGhkcOrderItem(item: { productName: string; sku: string }) {
  return (
    isGhkcProduct({ slug: "", name: item.productName }) ||
    /^GHK[-_]?CU(?=$|[-_0-9])/i.test(item.sku.trim())
  );
}

export function isGhkcProduct(product: { slug: string; name: string }) {
  return (
    product.slug.trim().toLowerCase() === "ghk-cu" ||
    /^ghk[-\s]?cu(?:\s+\(copper peptide complex\)|\s+\d+(?:\.\d+)?\s*mg|\s*$)/i.test(
      product.name.trim(),
    )
  );
}

export function isEpithalonOrderItem(item: { productName: string; sku: string }) {
  return (
    isEpithalonProduct({ slug: "", name: item.productName }) ||
    /^EPITHALON(?=$|[-_0-9])/i.test(item.sku.trim())
  );
}

export function isEpithalonProduct(product: { slug: string; name: string }) {
  return (
    product.slug.trim().toLowerCase() === "epithalon" ||
    /^epithalon(?:\s*\(epitalon\))?(?:\s+\d+(?:\.\d+)?\s*mg|\s*$)/i.test(
      product.name.trim(),
    )
  );
}

export function isSs31OrderItem(item: { productName: string; sku: string }) {
  return (
    isSs31Product({ slug: "", name: item.productName }) ||
    /^SS[-_]?31(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim())
  );
}

export function isSs31Product(product: { slug: string; name: string }) {
  return (
    ["ss-31", "ss31"].includes(product.slug.trim().toLowerCase()) ||
    /^ss[-\s]?31(?:\s*\([^)]*\))?(?:\s+\d+(?:\.\d+)?\s*mg)?$/i.test(
      product.name.trim(),
    )
  );
}

export function isDsipOrderItem(item: { productName: string; sku: string }) {
  return (
    isDsipProduct({ slug: "", name: item.productName }) ||
    /^(?:DSIP|DZIP)(?:[-_]\d+(?:\.\d+)?(?:MG)?)?$/i.test(item.sku.trim())
  );
}

export function isDsipProduct(product: { slug: string; name: string }) {
  return (
    ["dsip", "dzip"].includes(product.slug.trim().toLowerCase()) ||
    /^(?:dsip|dzip)(?:\s*\(delta sleep inducing peptide\))?(?:\s+\d+(?:\.\d+)?\s*mg)?$/i.test(
      product.name.trim(),
    )
  );
}

export function isRetatrutideProduct(product: {
  slug: string;
  name: string;
}) {
  return (
    product.slug.trim().toLowerCase() === RETATRUTIDE_PRODUCT_SLUG ||
    product.name.toLowerCase().includes("retatrutide")
  );
}

export function isRetatrutideOrderItem(item: {
  productName: string;
  sku: string;
}) {
  return (
    item.productName.toLowerCase().includes("retatrutide") ||
    /^GLP3(?:-|$)/i.test(item.sku.trim())
  );
}

async function getRetatrutideGuideContent() {
  retatrutideGuideContent ??= readFile(RETATRUTIDE_GUIDE_PATH).catch((error) => {
    retatrutideGuideContent = undefined;
    throw error;
  });
  return retatrutideGuideContent;
}

async function getCjcIpamorelinContent() {
  cjcIpamorelinContent ??= readFile(CJC_IPAMORELIN_PATH).catch((error) => {
    cjcIpamorelinContent = undefined;
    throw error;
  });
  return cjcIpamorelinContent;
}

async function getMotscContent() {
  motscContent ??= readFile(MOTSC_PATH).catch((error) => {
    motscContent = undefined;
    throw error;
  });
  return motscContent;
}

async function getNadPlusContent() {
  nadPlusContent ??= readFile(NAD_PLUS_PATH).catch((error) => {
    nadPlusContent = undefined;
    throw error;
  });
  return nadPlusContent;
}

async function getBpc157Content() {
  bpc157Content ??= readFile(BPC157_PATH).catch((error) => {
    bpc157Content = undefined;
    throw error;
  });
  return bpc157Content;
}

async function getKpvContent() {
  kpvContent ??= readFile(KPV_PATH).catch((error) => {
    kpvContent = undefined;
    throw error;
  });
  return kpvContent;
}

async function getTb500Content() {
  tb500Content ??= readFile(TB500_PATH).catch((error) => {
    tb500Content = undefined;
    throw error;
  });
  return tb500Content;
}

async function getTirzepatideContent() {
  tirzepatideContent ??= readFile(TIRZEPATIDE_PATH).catch((error) => {
    tirzepatideContent = undefined;
    throw error;
  });
  return tirzepatideContent;
}

async function getSemaxContent() {
  semaxContent ??= readFile(SEMAX_PATH).catch((error) => {
    semaxContent = undefined;
    throw error;
  });
  return semaxContent;
}

async function getSelankContent() {
  selankContent ??= readFile(SELANK_PATH).catch((error) => {
    selankContent = undefined;
    throw error;
  });
  return selankContent;
}

async function getCagrilintideContent() {
  cagrilintideContent ??= readFile(CAGRILINTIDE_PATH).catch((error) => {
    cagrilintideContent = undefined;
    throw error;
  });
  return cagrilintideContent;
}

async function getPinealonContent() {
  pinealonContent ??= readFile(PINEALON_PATH).catch((error) => {
    pinealonContent = undefined;
    throw error;
  });
  return pinealonContent;
}

async function getTesamorelinContent() {
  tesamorelinContent ??= readFile(TESAMORELIN_PATH).catch((error) => {
    tesamorelinContent = undefined;
    throw error;
  });
  return tesamorelinContent;
}

async function getGhkcContent() {
  ghkCuContent ??= readFile(GHKCU_PATH).catch((error) => {
    ghkCuContent = undefined;
    throw error;
  });
  return ghkCuContent;
}

async function getEpithalonContent() {
  epithalonContent ??= readFile(EPITHALON_PATH).catch((error) => {
    epithalonContent = undefined;
    throw error;
  });
  return epithalonContent;
}

async function getSs31Content() {
  ss31Content ??= readFile(SS31_PATH).catch((error) => {
    ss31Content = undefined;
    throw error;
  });
  return ss31Content;
}

async function getDsipContent() {
  dsipContent ??= readFile(DSIP_PATH).catch((error) => {
    dsipContent = undefined;
    throw error;
  });
  return dsipContent;
}

async function getPeptideReferenceContent() {
  peptideReferenceContent ??= readFile(PEPTIDE_REFERENCE_PATH).catch((error) => {
    peptideReferenceContent = undefined;
    throw error;
  });
  return peptideReferenceContent;
}

export async function getPeptideProtocolReferenceAttachment(): Promise<Attachment> {
  return {
    filename: PEPTIDE_REFERENCE_FILENAME,
    content: await getPeptideReferenceContent(),
    contentType: "application/pdf",
  };
}

export async function getOrderConfirmationAttachments(
  includesRetatrutide: boolean,
  includesCjcIpamorelin = false,
  includesMotsc = false,
  includesNadPlus = false,
  includesBpc157 = false,
  includesGhkc = false,
  includesEpithalon = false,
  includesSs31 = false,
  includesDsip = false,
  includesKpv = false,
  includesTb500 = false,
  includesTirzepatide = false,
  includesSemax = false,
  includesSelank = false,
  includesCagrilintide = false,
  includesPinealon = false,
  includesTesamorelin = false,
): Promise<Attachment[]> {
  const attachments: Attachment[] = [
    await getPeptideProtocolReferenceAttachment(),
  ];
  if (includesRetatrutide) {
    attachments.push({
      filename: RETATRUTIDE_GUIDE_FILENAME,
      content: await getRetatrutideGuideContent(),
      contentType: "application/pdf",
    });
  }
  if (includesCjcIpamorelin) {
    attachments.push({
      filename: CJC_IPAMORELIN_FILENAME,
      content: await getCjcIpamorelinContent(),
      contentType: "application/pdf",
    });
  }
  if (includesMotsc) {
    attachments.push({
      filename: MOTSC_FILENAME,
      content: await getMotscContent(),
      contentType: "application/pdf",
    });
  }
  if (includesNadPlus) {
    attachments.push({
      filename: NAD_PLUS_FILENAME,
      content: await getNadPlusContent(),
      contentType: "application/pdf",
    });
  }
  if (includesBpc157) {
    attachments.push({
      filename: BPC157_FILENAME,
      content: await getBpc157Content(),
      contentType: "application/pdf",
    });
  }
  if (includesKpv) {
    attachments.push({
      filename: KPV_FILENAME,
      content: await getKpvContent(),
      contentType: "application/pdf",
    });
  }
  if (includesTb500) {
    attachments.push({
      filename: TB500_FILENAME,
      content: await getTb500Content(),
      contentType: "application/pdf",
    });
  }
  if (includesTirzepatide) {
    attachments.push({
      filename: TIRZEPATIDE_FILENAME,
      content: await getTirzepatideContent(),
      contentType: "application/pdf",
    });
  }
  if (includesSemax) {
    attachments.push({
      filename: SEMAX_FILENAME,
      content: await getSemaxContent(),
      contentType: "application/pdf",
    });
  }
  if (includesSelank) {
    attachments.push({
      filename: SELANK_FILENAME,
      content: await getSelankContent(),
      contentType: "application/pdf",
    });
  }
  if (includesCagrilintide) {
    attachments.push({
      filename: CAGRILINTIDE_FILENAME,
      content: await getCagrilintideContent(),
      contentType: "application/pdf",
    });
  }
  if (includesPinealon) {
    attachments.push({
      filename: PINEALON_FILENAME,
      content: await getPinealonContent(),
      contentType: "application/pdf",
    });
  }
  if (includesTesamorelin) {
    attachments.push({
      filename: TESAMORELIN_FILENAME,
      content: await getTesamorelinContent(),
      contentType: "application/pdf",
    });
  }
  if (includesGhkc) {
    attachments.push({
      filename: GHKCU_FILENAME,
      content: await getGhkcContent(),
      contentType: "application/pdf",
    });
  }
  if (includesEpithalon) {
    attachments.push({
      filename: EPITHALON_FILENAME,
      content: await getEpithalonContent(),
      contentType: "application/pdf",
    });
  }
  if (includesSs31) {
    attachments.push({
      filename: SS31_FILENAME,
      content: await getSs31Content(),
      contentType: "application/pdf",
    });
  }
  if (includesDsip) {
    attachments.push({
      filename: DSIP_FILENAME,
      content: await getDsipContent(),
      contentType: "application/pdf",
    });
  }
  return attachments;
}

export async function getCjcIpamorelinAttachment(): Promise<Attachment> {
  return {
    filename: CJC_IPAMORELIN_FILENAME,
    content: await getCjcIpamorelinContent(),
    contentType: "application/pdf",
  };
}

export async function getMotscAttachment(): Promise<Attachment> {
  return {
    filename: MOTSC_FILENAME,
    content: await getMotscContent(),
    contentType: "application/pdf",
  };
}

export async function getNadPlusAttachment(): Promise<Attachment> {
  return {
    filename: NAD_PLUS_FILENAME,
    content: await getNadPlusContent(),
    contentType: "application/pdf",
  };
}

export async function getBpc157Attachment(): Promise<Attachment> {
  return {
    filename: BPC157_FILENAME,
    content: await getBpc157Content(),
    contentType: "application/pdf",
  };
}

export async function getGhkcAttachment(): Promise<Attachment> {
  return {
    filename: GHKCU_FILENAME,
    content: await getGhkcContent(),
    contentType: "application/pdf",
  };
}

export async function getEpithalonAttachment(): Promise<Attachment> {
  return {
    filename: EPITHALON_FILENAME,
    content: await getEpithalonContent(),
    contentType: "application/pdf",
  };
}

export async function getSs31Attachment(): Promise<Attachment> {
  return {
    filename: SS31_FILENAME,
    content: await getSs31Content(),
    contentType: "application/pdf",
  };
}

export async function getDsipAttachment(): Promise<Attachment> {
  return {
    filename: DSIP_FILENAME,
    content: await getDsipContent(),
    contentType: "application/pdf",
  };
}
