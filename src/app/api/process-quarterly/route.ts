import { NextRequest, NextResponse } from 'next/server';
import Papa from 'papaparse';
import {
  CSVRow,
  CategoryConfig,
  ShopConfig,
  ShopData,
  QuarterlyShopData,
  QuarterlyCategoryData,
  QuarterlyCategoryTotals,
  QuarterlyTotalsData,
  QuarterlyProcessedData,
} from '@/lib/csv-types';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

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

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function calculateQuarterlyTotals(shopsData: QuarterlyShopData[]): QuarterlyTotalsData {
  const emptyTotals = (): QuarterlyCategoryTotals => ({
    name: "", code: "", month1: "0.00", month2: "0.00", month3: "0.00", avg: "0.00"
  });

  if (shopsData.length === 0) {
    return {
      category1: { ...emptyTotals(), name: "CATEGORY I", code: "4200" },
      category2: { ...emptyTotals(), name: "CATEGORY II", code: "2800" },
      category3: { ...emptyTotals(), name: "CATEGORY III", code: "2400" },
      category4: { ...emptyTotals(), name: "CATEGORY IV", code: "2000 & 1900/1800" },
    };
  }

  const sums = [
    { staff1: 0, staff2: 0, staff3: 0, pay1: 0, pay2: 0, pay3: 0 },
    { staff1: 0, staff2: 0, staff3: 0, pay1: 0, pay2: 0, pay3: 0 },
    { staff1: 0, staff2: 0, staff3: 0, pay1: 0, pay2: 0, pay3: 0 },
    { staff1: 0, staff2: 0, staff3: 0, pay1: 0, pay2: 0, pay3: 0 },
  ];

  shopsData.forEach(shop => {
    shop.categories.forEach((cat, i) => {
      sums[i].staff1 += cat.month1Staff;
      sums[i].staff2 += cat.month2Staff;
      sums[i].staff3 += cat.month3Staff;
      sums[i].pay1 += cat.month1Payment;
      sums[i].pay2 += cat.month2Payment;
      sums[i].pay3 += cat.month3Payment;
    });
  });

  const catNames = [
    { name: "CATEGORY I", code: "4200" },
    { name: "CATEGORY II", code: "2800" },
    { name: "CATEGORY III", code: "2400" },
    { name: "CATEGORY IV", code: "2000 & 1900/1800" },
  ];

  const calcRate = (staff: number, payment: number) => {
    if (staff === 0) return '0.00';
    return ((payment / staff) / 240).toFixed(2);
  };

  const calcAvg = (r1: string, r2: string, r3: string) => {
    const v1 = parseFloat(r1) || 0;
    const v2 = parseFloat(r2) || 0;
    const v3 = parseFloat(r3) || 0;
    return ((v1 + v2 + v3) / 3).toFixed(2);
  };

  const cat1m1 = calcRate(sums[0].staff1, sums[0].pay1);
  const cat1m2 = calcRate(sums[0].staff2, sums[0].pay2);
  const cat1m3 = calcRate(sums[0].staff3, sums[0].pay3);
  const cat2m1 = calcRate(sums[1].staff1, sums[1].pay1);
  const cat2m2 = calcRate(sums[1].staff2, sums[1].pay2);
  const cat2m3 = calcRate(sums[1].staff3, sums[1].pay3);
  const cat3m1 = calcRate(sums[2].staff1, sums[2].pay1);
  const cat3m2 = calcRate(sums[2].staff2, sums[2].pay2);
  const cat3m3 = calcRate(sums[2].staff3, sums[2].pay3);
  const cat4m1 = calcRate(sums[3].staff1, sums[3].pay1);
  const cat4m2 = calcRate(sums[3].staff2, sums[3].pay2);
  const cat4m3 = calcRate(sums[3].staff3, sums[3].pay3);

  return {
    category1: { ...catNames[0], month1: cat1m1, month2: cat1m2, month3: cat1m3, avg: calcAvg(cat1m1, cat1m2, cat1m3) },
    category2: { ...catNames[1], month1: cat2m1, month2: cat2m2, month3: cat2m3, avg: calcAvg(cat2m1, cat2m2, cat2m3) },
    category3: { ...catNames[2], month1: cat3m1, month2: cat3m2, month3: cat3m3, avg: calcAvg(cat3m1, cat3m2, cat3m3) },
    category4: { ...catNames[3], month1: cat4m1, month2: cat4m2, month3: cat4m3, avg: calcAvg(cat4m1, cat4m2, cat4m3) },
  };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file1 = formData.get('month1') as File | null;
    const file2 = formData.get('month2') as File | null;
    const file3 = formData.get('month3') as File | null;
    const quarter = (formData.get('quarter') as string) || 'Q1';
    const month1Label = (formData.get('month1Label') as string) || 'Month 1';
    const month2Label = (formData.get('month2Label') as string) || 'Month 2';
    const month3Label = (formData.get('month3Label') as string) || 'Month 3';

    if (!file1 || !file2 || !file3) {
      return NextResponse.json(
        { error: 'All 3 month CSV files are required' },
        { status: 400 }
      );
    }

    const files = [
      { file: file1, month: month1Label },
      { file: file2, month: month2Label },
      { file: file3, month: month3Label },
    ];

    for (const { file, month } of files) {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        return NextResponse.json({ error: `${month} file must be a CSV` }, { status: 400 });
      }
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({ error: `${month} file exceeds 10MB limit` }, { status: 400 });
      }
    }

    const monthResults: { month: string; data: ShopData[] }[] = [];

    for (const { file, month } of files) {
      const text = await file.text();
      if (!text.trim()) {
        return NextResponse.json({ error: `${month} CSV file is empty` }, { status: 400 });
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
            { error: `CSV parsing error in ${month} file: ` + criticalErrors[0].message },
            { status: 400 }
          );
        }
      }

      const rows = parsed.data;
      if (rows.length === 0) {
        return NextResponse.json({ error: `${month} CSV file must contain at least one data row` }, { status: 400 });
      }

      const headers = Object.keys(rows[0]);
      const payGroupCol = findColumn(headers, 'BILLUNIT', 'billunit') || 'BILLUNIT';
      const designationCol = findColumn(headers, 'DESIGSHORTDESC', 'desigshortdesc', 'desig', 'designation') || 'DESIGSHORTDESC';
      const paymentCol = findColumn(headers, 'GROSSPAY', 'grosspay', 'gross', 'payment', 'basic') || 'GROSSPAY';

      const shopsData = SHOPS
        .map(shop => processShopData(rows, shop, payGroupCol, designationCol, paymentCol))
        .filter(shop => shop.categories.some(cat => parseInt(cat.noOfStaff) > 0));

      monthResults.push({ month, data: shopsData });
    }

    const allShopNames = new Set<string>();
    monthResults.forEach(mr => mr.data.forEach(s => allShopNames.add(s.shopName)));

    const quarterlyShops: QuarterlyShopData[] = [];

    for (const shopName of allShopNames) {
      const payGroup = monthResults[0].data.find(s => s.shopName === shopName)?.payGroup || '';

      const categories: QuarterlyCategoryData[] = CATEGORIES.map((category, catIdx) => {
        const m1Cat = monthResults[0].data.find(s => s.shopName === shopName)?.categories[catIdx];
        const m2Cat = monthResults[1].data.find(s => s.shopName === shopName)?.categories[catIdx];
        const m3Cat = monthResults[2].data.find(s => s.shopName === shopName)?.categories[catIdx];

        const m1Staff = parseInt(m1Cat?.noOfStaff || '0') || 0;
        const m2Staff = parseInt(m2Cat?.noOfStaff || '0') || 0;
        const m3Staff = parseInt(m3Cat?.noOfStaff || '0') || 0;

        const m1Payment = parseFloat(m1Cat?.payment?.replace(/,/g, '') || '0') || 0;
        const m2Payment = parseFloat(m2Cat?.payment?.replace(/,/g, '') || '0') || 0;
        const m3Payment = parseFloat(m3Cat?.payment?.replace(/,/g, '') || '0') || 0;

        const m1AvgPay = m1Staff > 0 ? m1Payment / m1Staff : 0;
        const m2AvgPay = m2Staff > 0 ? m2Payment / m2Staff : 0;
        const m3AvgPay = m3Staff > 0 ? m3Payment / m3Staff : 0;

        const m1Rate = m1AvgPay / 240;
        const m2Rate = m2AvgPay / 240;
        const m3Rate = m3AvgPay / 240;
        const avg = (m1Rate + m2Rate + m3Rate) / 3;

        return {
          name: category.name,
          code: category.code,
          month1: m1Rate.toFixed(2),
          month2: m2Rate.toFixed(2),
          month3: m3Rate.toFixed(2),
          avg: avg.toFixed(2),
          month1Staff: m1Staff,
          month2Staff: m2Staff,
          month3Staff: m3Staff,
          month1Payment: m1Payment,
          month2Payment: m2Payment,
          month3Payment: m3Payment,
        };
      });

      quarterlyShops.push({ shopName, payGroup, categories });
    }

    const totals = calculateQuarterlyTotals(quarterlyShops);

    const result: QuarterlyProcessedData = {
      shops: quarterlyShops,
      totals,
      quarter,
      processedAt: new Date().toISOString(),
      months: { month1: month1Label, month2: month2Label, month3: month3Label },
      fileNames: {
        month1: sanitizeFilename(file1.name),
        month2: sanitizeFilename(file2.name),
        month3: sanitizeFilename(file3.name),
      },
    };

    return NextResponse.json({ success: true, data: result });

  } catch (error) {
    console.error('Error processing quarterly CSV:', error);
    return NextResponse.json(
      { error: 'Failed to process CSV files' },
      { status: 500 }
    );
  }
}
