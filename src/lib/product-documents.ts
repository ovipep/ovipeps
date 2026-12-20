export interface ProductDocument {
  label: string;
  url: string;
}

export interface ProductCoaDocument {
  label: string;
  url: string;
}

export const PRODUCT_DOCUMENTS: Record<string, ProductDocument> = {
  "pinealon": {
    label: "Pinealon Guide",
    url: "/documents/pinealon-guide.jpg",
  },
  "cagrilintide": {
    label: "Cagrilintide Guide",
    url: "/documents/cagrilintide-guide.jpg",
  },
  "tirzepetide": {
    label: "Tirzepatide Guide",
    url: "/documents/tirzepatide-guide.jpg",
  },
  "dsip": {
    label: "DSIP Guide",
    url: "/documents/dsip-guide.jpg",
  },
  "cjc-ipamorelin": {
    label: "CJC/Ipamorelin Guide",
    url: "/documents/cjc-1295-ipamorelin-guide.png",
  },
  "ss-31": {
    label: "SS-31 Guide",
    url: "/documents/ss-31-guide.png",
  },
  "nad-plus": {
    label: "NAD+ Guide",
    url: "/documents/nad-plus-guide.png",
  },
  "bpc-157": {
    label: "BPC-157 Guide",
    url: "/documents/bpc-157-guide.png",
  },
  "tb-500": {
    label: "TB-500 Guide",
    url: "/documents/tb-500-guide.png",
  },
  "mots-c": {
    label: "MOT-C Guide",
    url: "/documents/mot-c-guide.png",
  },
  "bpc157-tb500": {
    label: "Wolverine Stack Guide",
    url: "/documents/wolverine-stack-guide.png",
  },
  "klow": {
    label: "KLOW Guide",
    url: "/documents/klow-guide.png",
  },
  "kpv": {
    label: "KPV Guide",
    url: "/documents/kpv-guide.png",
  },
  "glp-3": {
    label: "Retatrutide Guide",
    url: "/documents/retatrutide-guide.png",
  },
  "epithalon": {
    label: "Epithalon Guide",
    url: "/documents/epithalon-guide.png",
  },
  "selank": {
    label: "Selank Guide",
    url: "/documents/selank-guide.png",
  },
  "semax": {
    label: "Semax Guide",
    url: "/documents/semax-guide.png",
  },
  "ghk-cu": {
    label: "GHK-Cu Guide",
    url: "/documents/ghk-cu-guide.png",
  },
  "tesamorelin": {
    label: "Tesamorelin Guide",
    url: "/documents/tesamorelin-guide.png",
  },
  "glow": {
    label: "GLOW Guide",
    url: "/documents/glow-guide.png",
  },
  "5-amino-1mq": {
    label: "5 AMINO 1-Q Guide",
    url: "/documents/5-amino-1q-guide.png",
  },
};

export const PRODUCT_COA_DOCUMENTS: Record<string, ProductCoaDocument> = {
  "klow": {
    label: "KLOW COA",
    url: "/coas/klow-coa-2026-12-19.pdf",
  },
  "5-amino-1mq": {
    label: "5-Amino-1MQ 50 mg COA",
    url: "/coas/5-amino-1mq-50mg-coa-2026-11-30.pdf",
  },
  "cagrilintide": {
    label: "Cagrilintide COA",
    url: "/coas/cagrilintide",
  },
  "tirzepetide": {
    label: "Tirzepatide COA",
    url: "/coas/tirzepatide-20mg-coa-2026-11-11.png",
  },
  "dsip": {
    label: "DSIP COA",
    url: "/coas/dsip-5mg-coa-2026-11-11.png",
  },
  "bpc-157": {
    label: "BPC-157 COA",
    url: "/coas/bpc-157-coa-2026-10-16.pdf",
  },
  "ss-31": {
    label: "SS-31 COA",
    url: "/coas/ss-31",
  },
  "glp-3": {
    label: "Retatrutide COA",
    url: "/coas/retatrutide",
  },
  "nad-plus": {
    label: "NAD+ COA",
    url: "/coas/nad-plus",
  },
  "kpv": {
    label: "KPV COA",
    url: "/coas/kpv",
  },
  "ghk-cu": {
    label: "GHK-Cu COA",
    url: "/coas/GA-002-GHK.pdf",
  },
  "pinealon": {
    label: "Pinealon COA",
    url: "/coas/pinealon-10mg-coa-2026-12-02.pdf",
  },
  "mots-c": {
    label: "MOTS-C COAs",
    url: "/coas/mots-c",
  },
  "epithalon": {
    label: "Epithalon COA",
    url: "/coas/epithalon-msds.pdf",
  },
  "selank": {
    label: "Selank COA",
    url: "/coas/selank-msds.pdf",
  },
  "tb-500": {
    label: "TB-500 10 mg COA",
    url: "/coas/tb-500-10mg-coa-2026-12-06.pdf",
  },
  "semax": {
    label: "Semax 10 mg COA",
    url: "/coas/semax-10mg-coa-2026-12-04.pdf",
  },
};

export function getProductDocument(productSlug: string) {
  return PRODUCT_DOCUMENTS[productSlug];
}

export function getProductCoaDocument(productSlug: string) {
  return PRODUCT_COA_DOCUMENTS[productSlug];
}
