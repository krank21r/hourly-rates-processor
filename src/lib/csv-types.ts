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