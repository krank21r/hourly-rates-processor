'use client';

import React, { useState, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Upload, FileText, AlertCircle, CheckCircle, Loader2, Download, FileSpreadsheet, Printer, X, Calendar } from 'lucide-react';
import { motion } from "framer-motion";
import { useFadeIn } from "@/hooks/useFadeIn";
import { useDropzone } from 'react-dropzone';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as ExcelJS from 'exceljs';
import { ProcessedData, QuarterlyProcessedData } from '@/lib/csv-types';

const QUARTERS: Record<string, { label: string; ending: string; months: string[] }> = {
  Q1: { label: 'Q1 (Jan - Mar)', ending: 'March', months: ['January', 'February', 'March'] },
  Q2: { label: 'Q2 (Apr - Jun)', ending: 'June', months: ['April', 'May', 'June'] },
  Q3: { label: 'Q3 (Jul - Sep)', ending: 'September', months: ['July', 'August', 'September'] },
  Q4: { label: 'Q4 (Oct - Dec)', ending: 'December', months: ['October', 'November', 'December'] },
};

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  isProcessing: boolean;
}

function FileUpload({ onFileSelect, selectedFile, isProcessing }: FileUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0]);
    }
    setIsDragActive(false);
  }, [onFileSelect]);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
    disabled: isProcessing,
  });

  return (
    <Card className="w-full border-border/60 shadow-sm animate-enter stagger-1">
      <CardHeader className="pb-1 pt-2 px-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-50 flex items-center justify-center">
            <Upload className="h-3 w-3 text-indigo-600" />
          </div>
          Upload CSV File
        </CardTitle>
        <CardDescription className="text-xs">Upload a CSV file containing hourly rates data</CardDescription>
      </CardHeader>
      <CardContent className="px-3 pb-2 pt-1">
        <div
          {...getRootProps()}
          className={`relative border-2 border-dashed rounded-xl p-4 text-center cursor-pointer min-h-[100px] flex flex-col items-center justify-center dropzone ${
            isDragActive
              ? 'dropzone-active'
              : isProcessing
              ? 'border-border/60 cursor-not-allowed bg-muted/20'
              : 'border-border/60 hover:border-indigo-300 hover:bg-secondary/30'
          }`}
        >
          <input {...getInputProps()} />
          {selectedFile ? (
            <div className="space-y-1 animate-fade-in">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 mx-auto flex items-center justify-center">
                <FileText className="h-5 w-5 text-indigo-500" />
              </div>
              <p className="font-medium text-foreground text-sm">{selectedFile.name}</p>
              <Badge variant="secondary" className="text-xs bg-indigo-50 text-indigo-700">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </Badge>
              <p className="text-xs text-muted-foreground">Click or drag to replace</p>
            </div>
          ) : (
            <div className="space-y-1">
              <div
                className={`w-10 h-10 rounded-xl bg-secondary mx-auto flex items-center justify-center ${isDragActive ? 'animate-subtle-pulse' : ''}`}
                style={{ transition: 'transform 200ms cubic-bezier(0.23, 1, 0.32, 1)' }}
              >
                <Upload className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                {isDragActive ? 'Drop your CSV file here' : 'Drag & drop your CSV file'}
              </p>
              <p className="text-xs text-muted-foreground">or click to browse</p>
              <Badge variant="outline" className="text-xs text-muted-foreground">
                CSV files only
              </Badge>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface QuarterlyFileUploadProps {
  onFileSelect: (monthIndex: 0 | 1 | 2, file: File) => void;
  files: (File | null)[];
  monthLabels: string[];
  isProcessing: boolean;
}

function QuarterlyFileUpload({ onFileSelect, files, monthLabels, isProcessing }: QuarterlyFileUploadProps) {
  const colors = ['blue', 'emerald', 'orange'];

  return (
    <Card className="w-full border-border/60 shadow-sm animate-enter stagger-1">
      <CardHeader className="pb-1 pt-2 px-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-50 flex items-center justify-center">
            <Calendar className="h-3 w-3 text-indigo-600" />
          </div>
          Upload Quarterly CSV Files
        </CardTitle>
        <CardDescription className="text-xs">Upload 3 monthly CSV files for quarterly average</CardDescription>
      </CardHeader>
      <CardContent className="px-3 pb-2 space-y-2">
        {monthLabels.map((label, idx) => (
          <QuarterlyDropzone
            key={idx}
            monthIndex={idx as 0 | 1 | 2}
            label={label}
            color={colors[idx]}
            file={files[idx]}
            onFileSelect={onFileSelect}
            isProcessing={isProcessing}
          />
        ))}
      </CardContent>
    </Card>
  );
}

interface QuarterlyDropzoneProps {
  monthIndex: 0 | 1 | 2;
  label: string;
  color: string;
  file: File | null;
  onFileSelect: (monthIndex: 0 | 1 | 2, file: File) => void;
  isProcessing: boolean;
}

function QuarterlyDropzone({ monthIndex, label, color, file, onFileSelect, isProcessing }: QuarterlyDropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileSelect(monthIndex, acceptedFiles[0]);
    }
    setIsDragActive(false);
  }, [monthIndex, onFileSelect]);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
    disabled: isProcessing,
  });

  const colorMap: Record<string, { bg: string; border: string; text: string; badgeBg: string; badgeText: string }> = {
    blue: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', badgeBg: 'bg-blue-100', badgeText: 'text-blue-800' },
    emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', badgeBg: 'bg-emerald-100', badgeText: 'text-emerald-800' },
    orange: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', badgeBg: 'bg-orange-100', badgeText: 'text-orange-800' },
  };
  const c = colorMap[color];

  return (
    <div
      {...getRootProps()}
      className={`relative border-2 border-dashed rounded-lg p-2.5 text-center cursor-pointer flex items-center gap-3 transition-all ${
        isDragActive
          ? `${c.border} ${c.bg}`
          : file
          ? `${c.border} ${c.bg}`
          : 'border-border/60 hover:border-indigo-300 hover:bg-secondary/30'
      } ${isProcessing ? 'opacity-60 cursor-not-allowed' : ''}`}
    >
      <input {...getInputProps()} />
      <div className={`w-8 h-8 rounded-lg ${c.bg} flex items-center justify-center flex-shrink-0`}>
        <FileText className={`h-4 w-4 ${c.text}`} />
      </div>
      <div className="flex-1 text-left">
        {file ? (
          <>
            <p className="font-medium text-foreground text-xs">{file.name}</p>
            <Badge variant="secondary" className={`text-xs mt-0.5 ${c.badgeBg} ${c.badgeText}`}>
              {(file.size / 1024).toFixed(1)} KB
            </Badge>
          </>
        ) : (
          <>
            <p className="font-medium text-foreground text-xs">{label} CSV</p>
            <p className="text-xs text-muted-foreground">Click or drag to upload</p>
          </>
        )}
      </div>
    </div>
  );
}

interface ProcessingControlsProps {
  selectedFile: File | null;
  isProcessing: boolean;
  onProcess: () => void;
  error: string | null;
  success: boolean;
  progress: number;
}

function ProcessingControls({ selectedFile, isProcessing, onProcess, error, success, progress }: ProcessingControlsProps) {
  return (
    <Card className="w-full border-border/60 shadow-sm animate-enter stagger-2">
      <CardHeader className="pb-2 pt-2 px-3">
        <CardTitle className="text-sm font-semibold">Process Data</CardTitle>
        <CardDescription className="text-xs">Process the uploaded CSV file</CardDescription>
      </CardHeader>
      <CardContent className="px-3 pb-2 space-y-1.5">
        <Button
          onClick={onProcess}
          disabled={!selectedFile || isProcessing}
          className="w-full min-h-[36px] font-medium shadow-sm text-sm"
          size="sm"
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            'Run Processing'
          )}
        </Button>

        {error && (
          <Alert variant="destructive" className="border-red-200 bg-red-50 animate-fade-in">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="border-green-200 bg-green-50 animate-fade-in">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">File processed successfully!</AlertDescription>
          </Alert>
        )}

        {isProcessing && (
          <div className="space-y-2 animate-fade-in">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Processing...</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface QuarterlyProcessingControlsProps {
  files: (File | null)[];
  isProcessing: boolean;
  onProcess: () => void;
  error: string | null;
  success: boolean;
  progress: number;
}

function QuarterlyProcessingControls({ files, isProcessing, onProcess, error, success, progress }: QuarterlyProcessingControlsProps) {
  const allUploaded = files.every(f => f !== null);

  return (
    <Card className="w-full border-border/60 shadow-sm animate-enter stagger-2">
      <CardHeader className="pb-2 pt-2 px-3">
        <CardTitle className="text-sm font-semibold">Process Quarterly Data</CardTitle>
        <CardDescription className="text-xs">Process all 3 monthly CSV files</CardDescription>
      </CardHeader>
      <CardContent className="px-3 pb-2 space-y-1.5">
        <Button
          onClick={onProcess}
          disabled={!allUploaded || isProcessing}
          className="w-full min-h-[36px] font-medium shadow-sm text-sm"
          size="sm"
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            'Run Quarterly Processing'
          )}
        </Button>

        {error && (
          <Alert variant="destructive" className="border-red-200 bg-red-50 animate-fade-in">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="border-green-200 bg-green-50 animate-fade-in">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">Quarterly data processed successfully!</AlertDescription>
          </Alert>
        )}

        {isProcessing && (
          <div className="space-y-2 animate-fade-in">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Processing...</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface DataDisplayProps {
  data: ProcessedData | null;
  isLoading: boolean;
}

function DataDisplay({ data, isLoading }: DataDisplayProps) {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isGeneratingExcel, setIsGeneratingExcel] = useState(false);
  const generatingRef = useRef({ pdf: false, excel: false });

  const triggerDownload = (blob: Blob, fileName: string) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = fileName;
    a.style.position = 'fixed';
    a.style.top = '0';
    a.style.left = '0';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) {
        document.body.removeChild(a);
      }
      window.URL.revokeObjectURL(url);
    }, 1000);
  };

  const generatePDF = useCallback(async () => {
    if (generatingRef.current.pdf) return;
    generatingRef.current.pdf = true;
    if (!data || !data.shops || data.shops.length === 0) { generatingRef.current.pdf = false; return; }
    setIsGeneratingPDF(true);
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const title = 'Average Labour Hourly Rates';
      doc.setFontSize(14);
      const titleWidth = doc.getTextWidth(title);
      doc.text(title, (doc.internal.pageSize.width - titleWidth) / 2, 15);

      const tableData: (string | number)[][] = data.shops.map(shop => {
        const row: (string | number)[] = [shop.shopName, shop.payGroup];
        shop.categories.forEach(category => {
          row.push(category.noOfStaff, parseFloat(category.payment.replace(/,/g, '')), parseFloat(category.avgPay.replace(/,/g, '')), category.hrlyRate);
        });
        return row;
      });

      const totalsRow: (string | number)[] = ['Total Hourly rate', ''];
      [data.totals.category1, data.totals.category2, data.totals.category3, data.totals.category4].forEach(total => {
        totalsRow.push(total.noOfStaff, parseFloat(total.payment.replace(/,/g, '')), parseFloat(total.avgPay.replace(/,/g, '')), total.hrlyRate);
      });
      tableData.push(totalsRow);

      const headerRows: (string | { content: string; colSpan: number; styles: { halign: 'center'; valign: 'middle' } })[][] = [
        [
          { content: 'Grade pay', colSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CATEGORY I\n4200', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CATEGORY II\n2800', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CATEGORY III\n2400', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CATEGORY IV\n2000 & 1900/1800', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
        ],
        ['SHOP NAME', 'Pay Group', 'No of staff', 'Payment', 'Avg pay', 'Hrly rate', 'No of staff', 'Payment', 'Avg pay', 'Hrly rate', 'No of staff', 'Payment', 'Avg pay', 'Hrly rate', 'No of staff', 'Payment', 'Avg pay', 'Hrly rate']
      ];

      autoTable(doc, {
        head: headerRows,
        body: tableData,
        startY: 25,
        theme: 'grid',
        styles: { fontSize: 7, cellPadding: 1, lineColor: [0, 0, 0], lineWidth: 0.1, textColor: [0, 0, 0], halign: 'right' as const },
        headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontSize: 7, fontStyle: 'bold' as const, halign: 'center' as const },
        columnStyles: { 0: { halign: 'left' as const, fontStyle: 'bold' as const, cellWidth: 35 }, 1: { halign: 'center' as const, cellWidth: 20 } },
        didDrawPage: () => {
          const pageHeight = doc.internal.pageSize.height;
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.text('AWM/LGDS', 20, pageHeight - 15);
          doc.text('SSE/Budget', doc.internal.pageSize.width - 45, pageHeight - 15);
        },
      });

      const fileName = `hourly-rates-${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setIsGeneratingPDF(false);
      generatingRef.current.pdf = false;
    }
  }, [data]);

  const generateExcel = useCallback(async () => {
    if (generatingRef.current.excel) return;
    generatingRef.current.excel = true;
    if (!data || !data.shops || data.shops.length === 0) { generatingRef.current.excel = false; return; }
    setIsGeneratingExcel(true);
    try {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Hourly Rates');

      const thinBorder = {
        top: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        left: { style: 'thin' as const },
        right: { style: 'thin' as const },
      };

      const categoryCount = data.shops[0]?.categories.length || 4;
      const totalCols = 2 + categoryCount * 4;

      const catRow = ws.addRow(
        Array.from({ length: totalCols }, (_, i) => {
          if (i === 0 || i === 1) return 'Grade pay';
          const catIdx = Math.floor((i - 2) / 4);
          const labels = ['CATEGORY I\n4200', 'CATEGORY II\n2800', 'CATEGORY III\n2400', 'CATEGORY IV\n2000 & 1900/1800'];
          return labels[catIdx] || '';
        })
      );
      catRow.height = 30;
      ws.mergeCells(1, 1, 1, 2);
      for (let c = 0; c < categoryCount; c++) {
        const startCol = 3 + c * 4;
        ws.mergeCells(1, startCol, 1, startCol + 3);
      }
      catRow.eachCell({ includeEmpty: true }, (cell) => {
        cell.border = thinBorder;
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.font = { bold: true, size: 10 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
      });

      const subHeaders: string[] = ['SHOP NAME', 'Pay Group'];
      for (let c = 0; c < categoryCount; c++) {
        subHeaders.push('No of staff', 'Payment', 'Avg pay', 'Hrly rate');
      }
      const subRow = ws.addRow(subHeaders);
      subRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.border = thinBorder;
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.font = { bold: true, size: 9 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEF7' } };
      });

      data.shops.forEach((shop, idx) => {
        const rowValues: (string | number)[] = [shop.shopName, shop.payGroup];
        shop.categories.forEach(category => {
          rowValues.push(category.noOfStaff, parseFloat(category.payment.replace(/,/g, '')), parseFloat(category.avgPay.replace(/,/g, '')), category.hrlyRate);
        });
        const row = ws.addRow(rowValues);
        const isEven = idx % 2 === 0;
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = thinBorder;
          cell.font = { size: 9 };
          if (isEven) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FB' } };
          }
          if (colNumber <= 2) {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
            cell.font = { bold: true, size: 9 };
          } else {
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          }
        });
      });

      const totalsValues: (string | number)[] = ['Total Hourly rate', ''];
      [data.totals.category1, data.totals.category2, data.totals.category3, data.totals.category4].forEach(total => {
        totalsValues.push(total.noOfStaff, parseFloat(total.payment.replace(/,/g, '')), parseFloat(total.avgPay.replace(/,/g, '')), total.hrlyRate);
      });
      const totalsRow = ws.addRow(totalsValues);
      totalsRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.border = thinBorder;
        cell.font = { bold: true, size: 9 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
        if (colNumber <= 2) {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        }
      });

      ws.getColumn(1).width = 22;
      ws.getColumn(2).width = 12;
      for (let c = 3; c <= totalCols; c++) {
        ws.getColumn(c).width = 14;
      }

      const fileName = `hourly-rates-${new Date().toISOString().split('T')[0]}.xlsx`;
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      triggerDownload(blob, fileName);
    } catch (error) {
      console.error('Error generating Excel:', error);
      alert('Error generating Excel file.');
    } finally {
      setIsGeneratingExcel(false);
      generatingRef.current.excel = false;
    }
  }, [data]);

  if (isLoading) {
    return (
      <Card className="w-full border-border/60 shadow-sm">
        <CardHeader className="pb-1 pt-2 px-3">
          <CardTitle className="text-sm">Data Results</CardTitle>
          <CardDescription className="text-xs">Hourly rates data will appear here</CardDescription>
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="space-y-1">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-3 bg-muted rounded animate-shimmer" style={{ width: `${70 + Math.random() * 30}%` }} />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || !data.shops || data.shops.length === 0) {
    return (
      <Card className="w-full border-border/60 shadow-sm">
        <CardHeader className="pb-1 pt-2 px-3">
          <CardTitle className="text-sm">Data Results</CardTitle>
          <CardDescription className="text-xs">Hourly rates data will appear here</CardDescription>
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-center py-3 text-muted-foreground">
            <div className="w-10 h-10 rounded-full bg-secondary mx-auto mb-1 flex items-center justify-center">
              <FileText className="h-6 w-6 text-muted-foreground/50" />
            </div>
            <p className="font-medium text-sm">No data to display</p>
            <p className="text-xs mt-0">Upload and process a CSV file to see results</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { shops, totals } = data;

  return (
    <Card className="w-full border-border/60 shadow-sm overflow-hidden animate-enter">
      <CardHeader className="bg-gradient-to-r from-secondary/50 to-transparent border-b pb-1 pt-1.5 px-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-foreground">Average Labour Hourly Rates</CardTitle>
            <CardDescription className="text-xs mt-0">Hourly rates by category and shop</CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button onClick={() => generatePDF()} disabled={isGeneratingPDF} variant="outline" className="gap-1 shadow-sm text-xs h-7 px-2">
              {isGeneratingPDF ? <Loader2 className="h-3 w-3 animate-spin" /> : <FileText className="h-3 w-3" />}
              PDF
            </Button>
            <Button onClick={() => generateExcel()} disabled={isGeneratingExcel} variant="outline" className="gap-1 shadow-sm text-xs h-7 px-2">
              {isGeneratingExcel ? <Loader2 className="h-3 w-3 animate-spin" /> : <FileSpreadsheet className="h-3 w-3" />}
              Excel
            </Button>
            <Button onClick={() => window.print()} variant="outline" className="gap-1 shadow-sm text-xs h-7 px-2">
              <Printer className="h-3 w-3" />
              Print
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-1.5">
        <div className="overflow-x-auto rounded-lg border border-border/60 shadow-sm">
          <table className="w-full border-collapse bg-white text-[11px]">
            <thead>
              <tr className="bg-secondary/40">
                <th className="border border-border/60 p-0.5 text-left font-semibold text-foreground min-w-[80px]">SHOP NAME</th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground w-14">Pay Group</th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground" colSpan={4}>CATEGORY I<br/><span className="text-[10px] font-normal text-muted-foreground">4200</span></th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground" colSpan={4}>CATEGORY II<br/><span className="text-[10px] font-normal text-muted-foreground">2800</span></th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground" colSpan={4}>CATEGORY III<br/><span className="text-[10px] font-normal text-muted-foreground">2400</span></th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground" colSpan={4}>CATEGORY IV<br/><span className="text-[10px] font-normal text-muted-foreground">2000 & 1900/1800</span></th>
              </tr>
              <tr className="bg-secondary/20">
                <th className="border border-border/60 p-0.5"></th>
                <th className="border border-border/60 p-0.5"></th>
                {['No of staff', 'Payment', 'Avg pay', 'Hrly rate'].map(m => (
                  <th key={m} className="border border-border/60 p-0.5 text-[10px] font-medium text-muted-foreground">{m}</th>
                ))}
                {['No of staff', 'Payment', 'Avg pay', 'Hrly rate'].map(m => (
                  <th key={m} className="border border-border/60 p-0.5 text-[10px] font-medium text-muted-foreground">{m}</th>
                ))}
                {['No of staff', 'Payment', 'Avg pay', 'Hrly rate'].map(m => (
                  <th key={m} className="border border-border/60 p-0.5 text-[10px] font-medium text-muted-foreground">{m}</th>
                ))}
                {['No of staff', 'Payment', 'Avg pay', 'Hrly rate'].map(m => (
                  <th key={m} className="border border-border/60 p-0.5 text-[10px] font-medium text-muted-foreground">{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shops.map((shop, idx) => (
                <tr key={idx} className={`table-row-hover ${idx % 2 === 0 ? '' : 'bg-secondary/20'}`}>
                  <td className="border border-border/60 p-0.5 font-medium text-foreground">{shop.shopName}</td>
                  <td className="border border-border/60 p-0.5 text-center text-muted-foreground">{shop.payGroup}</td>
                  {shop.categories.map((cat, ci) => (
                    <React.Fragment key={ci}>
                      <td className="border border-border/60 p-0.5 text-center text-muted-foreground">{cat.noOfStaff}</td>
                      <td className="border border-border/60 p-0.5 text-right text-muted-foreground">{cat.payment}</td>
                      <td className="border border-border/60 p-0.5 text-right text-muted-foreground">{cat.avgPay}</td>
                      <td className="border border-border/60 p-0.5 text-right font-semibold text-indigo-600">{cat.hrlyRate}</td>
                    </React.Fragment>
                  ))}
                </tr>
              ))}
              <tr className="bg-indigo-50 font-semibold">
                <td className="border border-border/60 p-0.5 text-foreground" colSpan={2}>Total Hourly Rate</td>
                {Object.values(totals).map((cat, i) => (
                  <React.Fragment key={i}>
                    <td className="border border-border/60 p-0.5 text-center">{cat.noOfStaff}</td>
                    <td className="border border-border/60 p-0.5 text-right">{cat.payment}</td>
                    <td className="border border-border/60 p-0.5 text-right">{cat.avgPay}</td>
                    <td className="border border-border/60 p-0.5 text-right text-indigo-600">{cat.hrlyRate}</td>
                  </React.Fragment>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

interface QuarterlyDataDisplayProps {
  data: QuarterlyProcessedData | null;
  isLoading: boolean;
}

function QuarterlyDataDisplay({ data, isLoading }: QuarterlyDataDisplayProps) {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isGeneratingExcel, setIsGeneratingExcel] = useState(false);
  const generatingRef = useRef({ pdf: false, excel: false });

  const triggerDownload = (blob: Blob, fileName: string) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = fileName;
    a.style.position = 'fixed';
    a.style.top = '0';
    a.style.left = '0';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) {
        document.body.removeChild(a);
      }
      window.URL.revokeObjectURL(url);
    }, 1000);
  };

  const categoryLabels = ['CATEGORY I', 'CATEGORY II', 'CATEGORY III', 'CATEGORY IV'];
  const categoryCodes = ['4200', '2800', '2400', '2000 & 1900/1800'];

  const generatePDF = useCallback(async () => {
    if (generatingRef.current.pdf) return;
    generatingRef.current.pdf = true;
    if (!data || !data.shops || data.shops.length === 0) { generatingRef.current.pdf = false; return; }
    setIsGeneratingPDF(true);
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const title = `Average Labour Hourly Rates for the Quarter ending ${data.quarter}`;
      doc.setFontSize(12);
      const titleWidth = doc.getTextWidth(title);
      doc.text(title, (doc.internal.pageSize.width - titleWidth) / 2, 15);

      const tableData: (string | number)[][] = data.shops.map(shop => {
        const row: (string | number)[] = [shop.shopName, shop.payGroup];
        shop.categories.forEach(category => {
          row.push(category.month1, category.month2, category.month3, category.avg);
        });
        return row;
      });

      const totalsRow: (string | number)[] = ['Total Hourly rate', ''];
      [data.totals.category1, data.totals.category2, data.totals.category3, data.totals.category4].forEach(total => {
        totalsRow.push(total.month1, total.month2, total.month3, total.avg);
      });
      tableData.push(totalsRow);

      const m1 = data.months.month1;
      const m2 = data.months.month2;
      const m3 = data.months.month3;

      const headerRows: (string | { content: string; colSpan: number; styles: { halign: 'center'; valign: 'middle' } })[][] = [
        [
          { content: 'Grade pay', colSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CATEGORY I\n4200', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CATEGORY II\n2800', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CATEGORY III\n2400', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CATEGORY IV\n2000 & 1900/1800', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
        ],
        ['SHOP NAME', 'Pay Group', m1, m2, m3, 'Avg hrly rate', m1, m2, m3, 'Avg hrly rate', m1, m2, m3, 'Avg hrly rate', m1, m2, m3, 'Avg hrly rate']
      ];

      autoTable(doc, {
        head: headerRows,
        body: tableData,
        startY: 25,
        theme: 'grid',
        styles: { fontSize: 7, cellPadding: 1, lineColor: [0, 0, 0], lineWidth: 0.1, textColor: [0, 0, 0], halign: 'right' as const },
        headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontSize: 7, fontStyle: 'bold' as const, halign: 'center' as const },
        columnStyles: { 0: { halign: 'left' as const, fontStyle: 'bold' as const, cellWidth: 35 }, 1: { halign: 'center' as const, cellWidth: 20 } },
        didDrawPage: () => {
          const pageHeight = doc.internal.pageSize.height;
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.text('AWM/LGDS', 20, pageHeight - 15);
          doc.text('SSE/Budget', doc.internal.pageSize.width - 45, pageHeight - 15);
        },
      });

      const fileName = `quarterly-rates-${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setIsGeneratingPDF(false);
      generatingRef.current.pdf = false;
    }
  }, [data]);

  const generateExcel = useCallback(async () => {
    if (generatingRef.current.excel) return;
    generatingRef.current.excel = true;
    if (!data || !data.shops || data.shops.length === 0) { generatingRef.current.excel = false; return; }
    setIsGeneratingExcel(true);
    try {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Quarterly Hourly Rates');

      const thinBorder = {
        top: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        left: { style: 'thin' as const },
        right: { style: 'thin' as const },
      };

      const categoryCount = data.shops[0]?.categories.length || 4;
      const totalCols = 2 + categoryCount * 4;

      const titleRow = ws.addRow([`Average Labour Hourly Rates for the Quarter ending ${data.quarter}`]);
      ws.mergeCells(1, 1, 1, totalCols);
      titleRow.getCell(1).font = { bold: true, size: 12 };
      titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow.height = 25;

      const catRowValues: string[] = [];
      catRowValues.push('Grade pay', 'Grade pay');
      for (let c = 0; c < categoryCount; c++) {
        catRowValues.push(`${categoryLabels[c]}\n${categoryCodes[c]}`, '', '', '');
      }
      const catRow = ws.addRow(catRowValues);
      catRow.height = 30;
      ws.mergeCells(2, 1, 2, 2);
      for (let c = 0; c < categoryCount; c++) {
        const startCol = 3 + c * 4;
        ws.mergeCells(2, startCol, 2, startCol + 3);
      }
      catRow.eachCell({ includeEmpty: true }, (cell) => {
        cell.border = thinBorder;
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.font = { bold: true, size: 10 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
      });

      const m1 = data.months.month1;
      const m2 = data.months.month2;
      const m3 = data.months.month3;

      const subHeaders: string[] = ['SHOP NAME', 'Pay Group'];
      for (let c = 0; c < categoryCount; c++) {
        subHeaders.push(m1, m2, m3, 'Avg hrly rate');
      }
      const subRow = ws.addRow(subHeaders);
      subRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.border = thinBorder;
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.font = { bold: true, size: 9 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEF7' } };
      });

      data.shops.forEach((shop, idx) => {
        const rowValues: (string | number)[] = [shop.shopName, shop.payGroup];
        shop.categories.forEach(category => {
          rowValues.push(category.month1, category.month2, category.month3, category.avg);
        });
        const row = ws.addRow(rowValues);
        const isEven = idx % 2 === 0;
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = thinBorder;
          cell.font = { size: 9 };
          if (isEven) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FB' } };
          }
          if (colNumber <= 2) {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
            cell.font = { bold: true, size: 9 };
          } else {
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          }
        });
      });

      const totalsValues: (string | number)[] = ['Total Hourly rate', ''];
      [data.totals.category1, data.totals.category2, data.totals.category3, data.totals.category4].forEach(total => {
        totalsValues.push(total.month1, total.month2, total.month3, total.avg);
      });
      const totalsRow = ws.addRow(totalsValues);
      totalsRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.border = thinBorder;
        cell.font = { bold: true, size: 9 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
        if (colNumber <= 2) {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        }
      });

      ws.getColumn(1).width = 22;
      ws.getColumn(2).width = 12;
      for (let c = 3; c <= totalCols; c++) {
        ws.getColumn(c).width = 13;
      }

      const fileName = `quarterly-rates-${new Date().toISOString().split('T')[0]}.xlsx`;
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      triggerDownload(blob, fileName);
    } catch (error) {
      console.error('Error generating Excel:', error);
      alert('Error generating Excel file.');
    } finally {
      setIsGeneratingExcel(false);
      generatingRef.current.excel = false;
    }
  }, [data]);

  if (isLoading) {
    return (
      <Card className="w-full border-border/60 shadow-sm">
        <CardHeader className="pb-1 pt-2 px-3">
          <CardTitle className="text-sm">Quarterly Data Results</CardTitle>
          <CardDescription className="text-xs">Quarterly hourly rates will appear here</CardDescription>
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="space-y-1">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-3 bg-muted rounded animate-shimmer" style={{ width: `${70 + Math.random() * 30}%` }} />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || !data.shops || data.shops.length === 0) {
    return (
      <Card className="w-full border-border/60 shadow-sm">
        <CardHeader className="pb-1 pt-2 px-3">
          <CardTitle className="text-sm">Quarterly Data Results</CardTitle>
          <CardDescription className="text-xs">Quarterly hourly rates will appear here</CardDescription>
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-center py-3 text-muted-foreground">
            <div className="w-10 h-10 rounded-full bg-secondary mx-auto mb-1 flex items-center justify-center">
              <Calendar className="h-6 w-6 text-muted-foreground/50" />
            </div>
            <p className="font-medium text-sm">No data to display</p>
            <p className="text-xs mt-0">Upload 3 monthly CSV files and process to see quarterly results</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { shops, totals } = data;

  return (
    <Card className="w-full border-border/60 shadow-sm overflow-hidden animate-enter">
      <CardHeader className="bg-gradient-to-r from-secondary/50 to-transparent border-b pb-1 pt-1.5 px-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-foreground">Average Labour Hourly Rates for the Quarter ending {data.quarter}</CardTitle>
            <CardDescription className="text-xs mt-0">Quarterly average hourly rates by category and shop</CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button onClick={() => generatePDF()} disabled={isGeneratingPDF} variant="outline" className="gap-1 shadow-sm text-xs h-7 px-2">
              {isGeneratingPDF ? <Loader2 className="h-3 w-3 animate-spin" /> : <FileText className="h-3 w-3" />}
              PDF
            </Button>
            <Button onClick={() => generateExcel()} disabled={isGeneratingExcel} variant="outline" className="gap-1 shadow-sm text-xs h-7 px-2">
              {isGeneratingExcel ? <Loader2 className="h-3 w-3 animate-spin" /> : <FileSpreadsheet className="h-3 w-3" />}
              Excel
            </Button>
            <Button onClick={() => window.print()} variant="outline" className="gap-1 shadow-sm text-xs h-7 px-2">
              <Printer className="h-3 w-3" />
              Print
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-1.5">
        <div className="overflow-x-auto rounded-lg border border-border/60 shadow-sm">
          <table className="w-full border-collapse bg-white text-[11px]">
            <thead>
              <tr className="bg-secondary/40">
                <th className="border border-border/60 p-0.5 text-left font-semibold text-foreground min-w-[80px]" rowSpan={2}>SHOP NAME</th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground w-14" rowSpan={2}>Pay Group</th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground" colSpan={4}>CATEGORY I<br/><span className="text-[10px] font-normal text-muted-foreground">4200</span></th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground" colSpan={4}>CATEGORY II<br/><span className="text-[10px] font-normal text-muted-foreground">2800</span></th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground" colSpan={4}>CATEGORY III<br/><span className="text-[10px] font-normal text-muted-foreground">2400</span></th>
                <th className="border border-border/60 p-0.5 text-center font-semibold text-foreground" colSpan={4}>CATEGORY IV<br/><span className="text-[10px] font-normal text-muted-foreground">2000 & 1900/1800</span></th>
              </tr>
              <tr className="bg-secondary/20">
                {[data.months.month1, data.months.month2, data.months.month3, 'Avg hrly rate'].map(m => (
                  <th key={`cat1-${m}`} className="border border-border/60 p-0.5 text-[10px] font-medium text-muted-foreground">{m}</th>
                ))}
                {[data.months.month1, data.months.month2, data.months.month3, 'Avg hrly rate'].map(m => (
                  <th key={`cat2-${m}`} className="border border-border/60 p-0.5 text-[10px] font-medium text-muted-foreground">{m}</th>
                ))}
                {[data.months.month1, data.months.month2, data.months.month3, 'Avg hrly rate'].map(m => (
                  <th key={`cat3-${m}`} className="border border-border/60 p-0.5 text-[10px] font-medium text-muted-foreground">{m}</th>
                ))}
                {[data.months.month1, data.months.month2, data.months.month3, 'Avg hrly rate'].map(m => (
                  <th key={`cat4-${m}`} className="border border-border/60 p-0.5 text-[10px] font-medium text-muted-foreground">{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shops.map((shop, idx) => (
                <tr key={idx} className={`table-row-hover ${idx % 2 === 0 ? '' : 'bg-secondary/20'}`}>
                  <td className="border border-border/60 p-0.5 font-medium text-foreground">{shop.shopName}</td>
                  <td className="border border-border/60 p-0.5 text-center text-muted-foreground">{shop.payGroup}</td>
                  {shop.categories.map((cat, ci) => (
                    <React.Fragment key={ci}>
                      <td className="border border-border/60 p-0.5 text-right text-muted-foreground">{cat.month1}</td>
                      <td className="border border-border/60 p-0.5 text-right text-muted-foreground">{cat.month2}</td>
                      <td className="border border-border/60 p-0.5 text-right text-muted-foreground">{cat.month3}</td>
                      <td className="border border-border/60 p-0.5 text-right font-semibold text-indigo-600">{cat.avg}</td>
                    </React.Fragment>
                  ))}
                </tr>
              ))}
              <tr className="bg-indigo-50 font-semibold">
                <td className="border border-border/60 p-0.5 text-foreground" colSpan={2}>Total Hourly rate</td>
                {Object.values(totals).map((cat, i) => (
                  <React.Fragment key={i}>
                    <td className="border border-border/60 p-0.5 text-right">{cat.month1}</td>
                    <td className="border border-border/60 p-0.5 text-right">{cat.month2}</td>
                    <td className="border border-border/60 p-0.5 text-right">{cat.month3}</td>
                    <td className="border border-border/60 p-0.5 text-right text-indigo-600">{cat.avg}</td>
                  </React.Fragment>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const [mode, setMode] = useState<'single' | 'quarterly'>('single');
  const [selectedQuarter, setSelectedQuarter] = useState<string>('Q1');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [quarterlyFiles, setQuarterlyFiles] = useState<(File | null)[]>([null, null, null]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [data, setData] = useState<ProcessedData | null>(null);
  const [quarterlyData, setQuarterlyData] = useState<QuarterlyProcessedData | null>(null);
  const [progress, setProgress] = useState(0);
  const fadeProps = useFadeIn();

  const quarterConfig = QUARTERS[selectedQuarter];
  const monthLabels = quarterConfig.months;

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setError(null);
    setSuccess(false);
    setData(null);
  };

  const handleQuarterlyFileSelect = (monthIndex: 0 | 1 | 2, file: File) => {
    setQuarterlyFiles(prev => {
      const next = [...prev];
      next[monthIndex] = file;
      return next;
    });
    setError(null);
    setSuccess(false);
    setQuarterlyData(null);
  };

  const handleProcess = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    setSuccess(false);
    setData(null);
    setProgress(20);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      setProgress(40);
      const response = await fetch('/api/process-csv', { method: 'POST', body: formData });
      setProgress(70);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to process file');
      setProgress(100);
      setData(result.data);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setProgress(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleQuarterlyProcess = async () => {
    if (quarterlyFiles.some(f => f === null)) return;
    setIsProcessing(true);
    setError(null);
    setSuccess(false);
    setQuarterlyData(null);
    setProgress(10);

    try {
      const formData = new FormData();
      formData.append('month1', quarterlyFiles[0]!);
      formData.append('month2', quarterlyFiles[1]!);
      formData.append('month3', quarterlyFiles[2]!);
      formData.append('quarter', quarterConfig.ending);
      formData.append('month1Label', monthLabels[0]);
      formData.append('month2Label', monthLabels[1]);
      formData.append('month3Label', monthLabels[2]);
      setProgress(30);
      const response = await fetch('/api/process-quarterly', { method: 'POST', body: formData });
      setProgress(70);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to process files');
      setProgress(100);
      setQuarterlyData(result.data);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setProgress(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const clearData = () => {
    setData(null);
    setQuarterlyData(null);
    setSelectedFile(null);
    setQuarterlyFiles([null, null, null]);
    setSuccess(false);
    setError(null);
  };

  const hasData = mode === 'single' ? (data && data.shops && data.shops.length > 0) : (quarterlyData && quarterlyData.shops && quarterlyData.shops.length > 0);

  return (
    <div className="py-1 space-y-1.5 max-h-screen overflow-hidden" {...fadeProps}>
      <div className="text-center space-y-0.5 animate-enter stagger-1">
        <h1 className="text-xl font-bold text-foreground">Hourly Rates Processor</h1>
        <p className="text-muted-foreground text-xs">Upload and process CSV files to retrieve hourly rates data</p>
      </div>

      <div className="flex justify-center gap-1.5 animate-enter stagger-1">
        <Button
          variant={mode === 'single' ? 'default' : 'outline'}
          size="sm"
          onClick={() => { setMode('single'); clearData(); }}
          className="gap-1.5 text-xs h-7"
        >
          <FileText className="h-3 w-3" />
          Single File
        </Button>
        <Button
          variant={mode === 'quarterly' ? 'default' : 'outline'}
          size="sm"
          onClick={() => { setMode('quarterly'); clearData(); }}
          className="gap-1.5 text-xs h-7"
        >
          <Calendar className="h-3 w-3" />
          Quarterly
        </Button>
      </div>

      {mode === 'quarterly' && (
        <div className="flex justify-center gap-1.5 animate-enter stagger-1">
          {Object.entries(QUARTERS).map(([key, config]) => (
            <Button
              key={key}
              variant={selectedQuarter === key ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setSelectedQuarter(key); clearData(); }}
              className="text-xs h-7"
            >
              {config.label}
            </Button>
          ))}
        </div>
      )}

      {(hasData || isProcessing) && (
        <div className="flex justify-end animate-fade-in">
          <Button variant="outline" size="sm" onClick={clearData} className="gap-1.5 text-xs h-7">
            <X className="h-3 w-3" />Clear
          </Button>
        </div>
      )}

      {!hasData && !isProcessing ? (
        mode === 'single' ? (
          <div className="grid lg:grid-cols-4 gap-2">
            <div className="lg:col-span-1 space-y-2">
              <FileUpload onFileSelect={handleFileSelect} selectedFile={selectedFile} isProcessing={isProcessing} />
              <ProcessingControls selectedFile={selectedFile} isProcessing={isProcessing} onProcess={handleProcess} error={error} success={success} progress={progress} />
            </div>
            <div className="lg:col-span-3">
              <DataDisplay data={data} isLoading={isProcessing} />
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-4 gap-2">
            <div className="lg:col-span-1 space-y-2">
              <QuarterlyFileUpload onFileSelect={handleQuarterlyFileSelect} files={quarterlyFiles} monthLabels={monthLabels} isProcessing={isProcessing} />
              <QuarterlyProcessingControls files={quarterlyFiles} isProcessing={isProcessing} onProcess={handleQuarterlyProcess} error={error} success={success} progress={progress} />
            </div>
            <div className="lg:col-span-3">
              <QuarterlyDataDisplay data={quarterlyData} isLoading={isProcessing} />
            </div>
          </div>
        )
      ) : mode === 'single' ? (
        <DataDisplay data={data} isLoading={isProcessing} />
      ) : (
        <QuarterlyDataDisplay data={quarterlyData} isLoading={isProcessing} />
      )}
    </div>
  );
}
