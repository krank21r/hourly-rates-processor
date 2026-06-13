export interface CSVRow {
  [key: string]: string;
}

export interface CategoryConfig {
  name: string;
  code: string;
  designations: string[];
}

export interface ShopConfig {
  shopName: string;
  payGroup: string;
  payGroupNumeric: string | string[];
}

export interface CategoryData {
  name: string;
  code: string;
  noOfStaff: string;
  payment: string;
  avgPay: string;
  hrlyRate: string;
}

export interface ShopData {
  shopName: string;
  payGroup: string;
  categories: CategoryData[];
}

export interface TotalsData {
  category1: CategoryData;
  category2: CategoryData;
  category3: CategoryData;
  category4: CategoryData;
}

export interface ProcessedData {
  shops: ShopData[];
  totals: TotalsData;
  totalShops: number;
  fileName: string;
  fileSize: number;
  processedAt: string;
  columnsFound: {
    payGroup: string;
    designation: string;
    payment: string;
  };
}

export interface APIResponse {
  success?: boolean;
  data?: ProcessedData;
  error?: string;
}

export interface QuarterlyCategoryData {
  name: string;
  code: string;
  month1: string;
  month2: string;
  month3: string;
  avg: string;
  month1Staff: number;
  month2Staff: number;
  month3Staff: number;
  month1Payment: number;
  month2Payment: number;
  month3Payment: number;
}

export interface QuarterlyShopData {
  shopName: string;
  payGroup: string;
  categories: QuarterlyCategoryData[];
}

export interface QuarterlyCategoryTotals {
  name: string;
  code: string;
  month1: string;
  month2: string;
  month3: string;
  avg: string;
}

export interface QuarterlyTotalsData {
  category1: QuarterlyCategoryTotals;
  category2: QuarterlyCategoryTotals;
  category3: QuarterlyCategoryTotals;
  category4: QuarterlyCategoryTotals;
}

export interface QuarterlyProcessedData {
  shops: QuarterlyShopData[];
  totals: QuarterlyTotalsData;
  quarter: string;
  processedAt: string;
  months: { month1: string; month2: string; month3: string };
  fileNames: { month1: string; month2: string; month3: string };
}

export interface QuarterlyAPIResponse {
  success?: boolean;
  data?: QuarterlyProcessedData;
  error?: string;
}