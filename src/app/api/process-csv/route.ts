import { NextRequest, NextResponse } from 'next/server';
import Papa from 'papaparse';
import {
  CSVRow,
  CategoryConfig,
  ShopConfig,
  ShopData,
  ProcessedData,
} from '@/lib/csv-types';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const SHOPS: ShopConfig[] = [
  { shopName: "MILLWRIGHT", payGroup: "915101", payGroupNumeric: "0915101" },
  { shopName: "MACHINE", payGroup: "915103", payGroupNumeric: "0915103" },
  { shopName: "COMPONENT", payGroup: "915104", payGroupNumeric: "0915104" },
  { shopName: "SMITHY", payGroup: "915105", payGroupNumeric: "0915105" },
  { shopName: "WELDING", payGroup: "915107", payGroupNumeric: "0915107" },
  { shopName: "TOOL ROOM", payGroup: "915108", payGroupNumeric: "0915108" },
  { shopName: "CARRIAGE", payGroup: "915109&11", payGroupNumeric: ["0915109", "0915111"] },
  { shopName: "WTS (tinsmith)", payGroup: "915112", payGroupNumeric: "0915112" },
  { shopName: "CORROSION", payGroup: "915113", payGroupNumeric: "0915113" },
  { shopName: "C&B & UF", payGroup: "915115&16", payGroupNumeric: ["0915115", "0915116"] },
  { shopName: "Power car", payGroup: "915117", payGroupNumeric: "0915117" },
  { shopName: "TRIMMING", payGroup: "915119", payGroupNumeric: "0915119" },
  { shopName: "PAINT", payGroup: "915120&21", payGroupNumeric: ["0915120", "0915121"] }
];

const CATEGORIES: CategoryConfig[] = [
  {
    name: "CATEGORY I",
    code: "4200",
    designations: [
      "SR. TECH", "Sr.TECH(FITTER)", "Sr.MACHINE OPTR.", "STDMECH",
      "SR.TECH(WELD)", "SR.TECH(MECH)", "Sr.TINSMITH", "Sr.TECH.(POWER)", "Sr.TECH(PAINTER)"
    ]
  },
  {
    name: "CATEGORY II",
    code: "2800",
    designations: ["TECH-I", "FITTER-I", "MECHANIC-I", "TECH(MACHINIST)-I"]
  },
  {
    name: "CATEGORY III",
    code: "2400",
    designations: ["TECH-II", "FITTER-II", "WELDER-II"]
  },
  {
    name: "CATEGORY IV",
    code: "2000 & 1900/1800",
    designations: ["TECH-III", "ASST(WS)", "B.PEON", "HELPER", "KHALASI HELPER", "FITTER-III", "KHALASI", "TECH(MSM)-III", "TECH/3", "WLD-CUM-FTR-III"]
  }
];

function countifs(data: CSVRow[], payGroupCol: string, payGroupValue: string | string[], designationCol: string, designations: string[]): number {
  const payGroupValues = Array.isArray(payGroupValue) ? payGroupValue : [payGroupValue];

  return data.filter(row => {
    const rowPayGroup = row[payGroupCol]?.trim() || '';
    const rowDesignation = row[designationCol]?.trim() || '';

    const payGroupMatch = payGroupValues.some(val =>
      rowPayGroup === val ||
      rowPayGroup === val.replace(/^0/, '') ||
      rowPayGroup === '0' + val ||
      rowPayGroup.includes(val) ||
      val.includes(rowPayGroup)
    );

    const normalizedDesignation = rowDesignation.toUpperCase();
    const designationMatch = designations.some(designation =>
      normalizedDesignation === designation.toUpperCase()
    );

    return payGroupMatch && designationMatch;
  }).length;
}

function sumifs(data: CSVRow[], sumCol: string, payGroupCol: string, payGroupValue: string | string[], designationCol: string, designations: string[]): number {
  const payGroupValues = Array.isArray(payGroupValue) ? payGroupValue : [payGroupValue];

  return data.reduce((sum, row) => {
    const rowPayGroup = row[payGroupCol]?.trim() || '';
    const rowDesignation = row[designationCol]?.trim() || '';
    const rowSumValue = parseFloat(row[sumCol]) || 0;

    const payGroupMatch = payGroupValues.some(val =>
      rowPayGroup === val ||
      rowPayGroup === val.replace(/^0/, '') ||
      rowPayGroup === '0' + val ||
      rowPayGroup.includes(val) ||
      val.includes(rowPayGroup)
    );

    if (payGroupMatch) {
      const normalizedDesignation = rowDesignation.toUpperCase();
      const designationMatch = designations.some(designation =>
        normalizedDesignation === designation.toUpperCase()
      );
      if (designationMatch) {
        return sum + rowSumValue;
      }
    }
    return sum;
  }, 0);
}

function sanitizeColumnName(name: string): string {
  return name.trim().replace(/^["']|["']$/g, '').replace(/\s+/g, ' ');
}

function findColumn(headers: string[], ...candidates: string[]): string | undefined {
  for (const candidate of candidates) {
    const found = headers.find(h => {
      const normalized = h.toLowerCase().trim();
      return normalized === candidate.toLowerCase() || normalized.includes(candidate.toLowerCase());
    });
    if (found) return found;
  }
  return undefined;
}

function processShopData(data: CSVRow[], shop: ShopConfig, payGroupCol: string, designationCol: string, paymentCol: string): ShopData {
  const categories = CATEGORIES.map(category => {
    const noOfStaff = countifs(data, payGroupCol, shop.payGroupNumeric, designationCol, category.designations);
    const payment = sumifs(data, paymentCol, payGroupCol, shop.payGroupNumeric, designationCol, category.designations);
    const avgPay = noOfStaff > 0 ? payment / noOfStaff : 0;
    const hrlyRate = avgPay / 240;

    return {
      name: category.name,
      code: category.code,
      noOfStaff: noOfStaff.toString(),
      payment: formatCurrency(payment),
      avgPay: formatCurrency(avgPay),
      hrlyRate: hrlyRate.toFixed(2)
    };
  });

  return {
    shopName: shop.shopName,
    payGroup: shop.payGroup,
    categories
  };
}

function formatCurrency(value: number): string {
  return value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function calculateTotals(shopsData: ShopData[]) {
  if (shopsData.length === 0) {
    return {
      category1: { name: "CATEGORY I", code: "4200", noOfStaff: "0", payment: "0.00", avgPay: "0.00", hrlyRate: "0.00" },
      category2: { name: "CATEGORY II", code: "2800", noOfStaff: "0", payment: "0.00", avgPay: "0.00", hrlyRate: "0.00" },
      category3: { name: "CATEGORY III", code: "2400", noOfStaff: "0", payment: "0.00", avgPay: "0.00", hrlyRate: "0.00" },
      category4: { name: "CATEGORY IV", code: "2000 & 1900/1800", noOfStaff: "0", payment: "0.00", avgPay: "0.00", hrlyRate: "0.00" }
    };
  }

  const totals: Record<string, { noOfStaff: number; payment: number }> = {
    category1: { noOfStaff: 0, payment: 0 },
    category2: { noOfStaff: 0, payment: 0 },
    category3: { noOfStaff: 0, payment: 0 },
    category4: { noOfStaff: 0, payment: 0 }
  };

  shopsData.forEach(shop => {
    shop.categories.forEach((cat, index) => {
      const key = `category${index + 1}`;
      totals[key].noOfStaff += parseInt(cat.noOfStaff) || 0;
      totals[key].payment += parseFloat(cat.payment.replace(/,/g, '')) || 0;
    });
  });

  const calculateCategoryMetrics = (catTotal: typeof totals.category1, name: string, code: string) => {
    const avgPayValue = catTotal.noOfStaff > 0 ? catTotal.payment / catTotal.noOfStaff : 0;
    const hrlyRateValue = avgPayValue / 240;

    return {
      name,
      code,
      noOfStaff: catTotal.noOfStaff.toString(),
      payment: formatCurrency(catTotal.payment),
      avgPay: formatCurrency(avgPayValue),
      hrlyRate: hrlyRateValue.toFixed(2)
    };
  };

  return {
    category1: calculateCategoryMetrics(totals.category1, "CATEGORY I", "4200"),
    category2: calculateCategoryMetrics(totals.category2, "CATEGORY II", "2800"),
    category3: calculateCategoryMetrics(totals.category3, "CATEGORY III", "2400"),
    category4: calculateCategoryMetrics(totals.category4, "CATEGORY IV", "2000 & 1900/1800")
  };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      return NextResponse.json(
        { error: 'Only CSV files are accepted' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds 10MB limit' },
        { status: 400 }
      );
    }

    const text = await file.text();

    if (!text.trim()) {
      return NextResponse.json(
        { error: 'CSV file is empty' },
        { status: 400 }
      );
    }

    const parsed = Papa.parse<CSVRow>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: sanitizeColumnName,
      transform: (value) => value.trim()
    });

    if (parsed.errors.length > 0) {
      const criticalErrors = parsed.errors.filter(e => e.type === 'Quotes' || e.type === 'FieldMismatch');
      if (criticalErrors.length > 0) {
        return NextResponse.json(
          { error: 'CSV parsing error: ' + criticalErrors[0].message },
          { status: 400 }
        );
      }
    }

    const rows = parsed.data;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'CSV file must contain at least one data row' },
        { status: 400 }
      );
    }

    const headers = Object.keys(rows[0]);

    const payGroupCol = findColumn(headers, 'BILLUNIT', 'billunit') || 'BILLUNIT';
    const designationCol = findColumn(headers, 'DESIGSHORTDESC', 'desigshortdesc', 'desig', 'designation') || 'DESIGSHORTDESC';
    const paymentCol = findColumn(headers, 'GROSSPAY', 'grosspay', 'gross', 'payment', 'basic') || 'GROSSPAY';

    const shopsData = SHOPS
      .map(shop => processShopData(rows, shop, payGroupCol, designationCol, paymentCol))
      .filter(shop => shop.categories.some(cat => parseInt(cat.noOfStaff) > 0));

    const totals = calculateTotals(shopsData);

    const result: ProcessedData = {
      shops: shopsData,
      totals,
      totalShops: shopsData.length,
      fileName: sanitizeFilename(file.name),
      fileSize: file.size,
      processedAt: new Date().toISOString(),
      columnsFound: {
        payGroup: payGroupCol,
        designation: designationCol,
        payment: paymentCol
      }
    };

    return NextResponse.json({ success: true, data: result });

  } catch (error) {
    console.error('Error processing CSV:', error);
    return NextResponse.json(
      { error: 'Failed to process CSV file' },
      { status: 500 }
    );
  }
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}