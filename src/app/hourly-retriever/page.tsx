'use client';

import React, { useState, useCallback } from 'react';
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
import { Upload, FileText, AlertCircle, CheckCircle, Loader2, Download, FileSpreadsheet, Printer, X } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { ProcessedData } from '@/lib/csv-types';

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
    <Card className="w-full border-border/60 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
            <Upload className="h-4 w-4 text-indigo-600" />
          </div>
          Upload CSV File
        </CardTitle>
        <CardDescription>Upload a CSV file containing hourly rates data</CardDescription>
      </CardHeader>
      <CardContent>
        <div
          {...getRootProps()}
          className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 min-h-[180px] flex flex-col items-center justify-center ${
            isDragActive
              ? 'border-indigo-400 bg-indigo-50/50'
              : isProcessing
              ? 'border-border/60 cursor-not-allowed bg-muted/20'
              : 'border-border/60 hover:border-indigo-300 hover:bg-secondary/30'
          }`}
        >
          <input {...getInputProps()} />
          {selectedFile ? (
            <div className="space-y-2">
              <div className="w-14 h-14 rounded-xl bg-indigo-50 mx-auto flex items-center justify-center">
                <FileText className="h-7 w-7 text-indigo-500" />
              </div>
              <p className="font-medium text-foreground">{selectedFile.name}</p>
              <Badge variant="secondary" className="text-xs bg-indigo-50 text-indigo-700">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </Badge>
              <p className="text-sm text-muted-foreground">Click or drag to replace</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="w-14 h-14 rounded-xl bg-secondary mx-auto flex items-center justify-center">
                <Upload className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="text-base font-medium text-foreground">
                {isDragActive ? 'Drop your CSV file here' : 'Drag & drop your CSV file'}
              </p>
              <p className="text-sm text-muted-foreground">or click to browse</p>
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
    <Card className="w-full border-border/60 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold">Process Data</CardTitle>
        <CardDescription>Process the uploaded CSV file</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Button
          onClick={onProcess}
          disabled={!selectedFile || isProcessing}
          className="w-full min-h-[48px] font-medium shadow-sm"
          size="lg"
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
          <Alert variant="destructive" className="border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">File processed successfully!</AlertDescription>
          </Alert>
        )}

        {isProcessing && (
          <div className="space-y-2">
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

  const generatePDF = useCallback(async () => {
    if (!data || !data.shops || data.shops.length === 0) return;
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
          row.push(
            category.noOfStaff,
            parseFloat(category.payment.replace(/,/g, '')),
            parseFloat(category.avgPay.replace(/,/g, '')),
            category.hrlyRate
          );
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
        didDrawPage: (data) => {
          const pageHeight = doc.internal.pageSize.height;
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.text('AWM/LGDS', 20, pageHeight - 15);
          doc.text('SSE/Budget', doc.internal.pageSize.width - 45, pageHeight - 15);
        },
      });

      const fileName = `hourly-rates-${new Date().toISOString().split('T')[0]}.pdf`;
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setIsGeneratingPDF(false);
    }
  }, [data]);

  const generateExcel = useCallback(async () => {
    if (!data || !data.shops || data.shops.length === 0) return;
    setIsGeneratingExcel(true);
    try {
      const wb = XLSX.utils.book_new();
      const excelData: (string | number)[][] = [];
      const headerRow = ['SHOP NAME', 'Pay Group'];
      data.shops[0]?.categories.forEach(() => {
        headerRow.push('No of staff', 'Payment', 'Avg pay', 'Hrly rate');
      });
      excelData.push(headerRow);

      data.shops.forEach(shop => {
        const row: (string | number)[] = [shop.shopName, shop.payGroup];
        shop.categories.forEach(category => {
          row.push(category.noOfStaff, parseFloat(category.payment.replace(/,/g, '')), parseFloat(category.avgPay.replace(/,/g, '')), category.hrlyRate);
        });
        excelData.push(row);
      });

      const totalsRow: (string | number)[] = ['Total', ''];
      [data.totals.category1, data.totals.category2, data.totals.category3, data.totals.category4].forEach(total => {
        totalsRow.push(total.noOfStaff, parseFloat(total.payment.replace(/,/g, '')), parseFloat(total.avgPay.replace(/,/g, '')), total.hrlyRate);
      });
      excelData.push(totalsRow);

      const ws = XLSX.utils.aoa_to_sheet(excelData);
      XLSX.utils.book_append_sheet(wb, ws, 'Hourly Rates');
      const fileName = `hourly-rates-${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);
    } catch (error) {
      console.error('Error generating Excel:', error);
      alert('Error generating Excel file.');
    } finally {
      setIsGeneratingExcel(false);
    }
  }, [data]);

  if (isLoading) {
    return (
      <Card className="w-full border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle>Data Results</CardTitle>
          <CardDescription>Hourly rates data will appear here</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-4 bg-muted rounded animate-shimmer" style={{ width: `${70 + Math.random() * 30}%` }} />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || !data.shops || data.shops.length === 0) {
    return (
      <Card className="w-full border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle>Data Results</CardTitle>
          <CardDescription>Hourly rates data will appear here</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <div className="w-12 h-12 rounded-full bg-secondary mx-auto mb-2 flex items-center justify-center">
              <FileText className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="font-medium">No data to display</p>
            <p className="text-sm mt-0">Upload and process a CSV file to see results</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { shops, totals } = data;

  return (
    <Card className="w-full border-border/60 shadow-sm overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-secondary/50 to-transparent border-b pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-bold text-foreground">Average Labour Hourly Rates</CardTitle>
            <CardDescription className="mt-1">Hourly rates by category and shop</CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button disabled={isGeneratingPDF || isGeneratingExcel} className="min-h-[44px] px-6 shadow-sm">
                {(isGeneratingPDF || isGeneratingExcel) ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={generatePDF} disabled={isGeneratingPDF}>
                <FileText className="mr-2 h-4 w-4" />
                Download PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={generateExcel} disabled={isGeneratingExcel}>
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Download Excel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => window.print()}>
                <Printer className="mr-2 h-4 w-4" />
                Print
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="p-2">
        <div className="overflow-x-auto rounded-lg border border-border/60 shadow-sm">
          <table className="w-full border-collapse bg-white text-xs">
            <thead>
              <tr className="bg-secondary/40">
                <th className="border border-border/60 p-1 text-left font-semibold text-foreground min-w-[100px]">SHOP NAME</th>
                <th className="border border-border/60 p-1 text-center font-semibold text-foreground w-16">Pay Group</th>
                <th className="border border-border/60 p-1 text-center font-semibold text-foreground" colSpan={4}>CATEGORY I<br/><span className="text-xs font-normal text-muted-foreground">4200</span></th>
                <th className="border border-border/60 p-1 text-center font-semibold text-foreground" colSpan={4}>CATEGORY II<br/><span className="text-xs font-normal text-muted-foreground">2800</span></th>
                <th className="border border-border/60 p-1 text-center font-semibold text-foreground" colSpan={4}>CATEGORY III<br/><span className="text-xs font-normal text-muted-foreground">2400</span></th>
                <th className="border border-border/60 p-1 text-center font-semibold text-foreground" colSpan={4}>CATEGORY IV<br/><span className="text-xs font-normal text-muted-foreground">2000 & 1900/1800</span></th>
              </tr>
              <tr className="bg-secondary/20">
                <th className="border border-border/60 p-1"></th>
                <th className="border border-border/60 p-1"></th>
                {['No of staff', 'Payment', 'Avg pay', 'Hrly rate'].map(m => (
                  <th key={m} className="border border-border/60 p-1 text-xs font-medium text-muted-foreground">{m}</th>
                ))}
                {['No of staff', 'Payment', 'Avg pay', 'Hrly rate'].map(m => (
                  <th key={m} className="border border-border/60 p-1 text-xs font-medium text-muted-foreground">{m}</th>
                ))}
                {['No of staff', 'Payment', 'Avg pay', 'Hrly rate'].map(m => (
                  <th key={m} className="border border-border/60 p-1 text-xs font-medium text-muted-foreground">{m}</th>
                ))}
                {['No of staff', 'Payment', 'Avg pay', 'Hrly rate'].map(m => (
                  <th key={m} className="border border-border/60 p-1 text-xs font-medium text-muted-foreground">{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shops.map((shop, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? '' : 'bg-secondary/20'}>
                  <td className="border border-border/60 p-1 font-medium text-foreground">{shop.shopName}</td>
                  <td className="border border-border/60 p-1 text-center text-muted-foreground">{shop.payGroup}</td>
                  {shop.categories.map((cat, ci) => (
                    <React.Fragment key={ci}>
                      <td className="border border-border/60 p-1 text-center text-muted-foreground">{cat.noOfStaff}</td>
                      <td className="border border-border/60 p-1 text-right text-muted-foreground">{cat.payment}</td>
                      <td className="border border-border/60 p-1 text-right text-muted-foreground">{cat.avgPay}</td>
                      <td className="border border-border/60 p-1 text-right font-semibold text-indigo-600">{cat.hrlyRate}</td>
                    </React.Fragment>
                  ))}
                </tr>
              ))}
              <tr className="bg-indigo-50 font-semibold">
                <td className="border border-border/60 p-1 text-foreground" colSpan={2}>Total Hourly Rate</td>
                {Object.values(totals).map((cat, i) => (
                  <React.Fragment key={i}>
                    <td className="border border-border/60 p-1 text-center">{cat.noOfStaff}</td>
                    <td className="border border-border/60 p-1 text-right">{cat.payment}</td>
                    <td className="border border-border/60 p-1 text-right">{cat.avgPay}</td>
                    <td className="border border-border/60 p-1 text-right text-indigo-600">{cat.hrlyRate}</td>
                  </React.Fragment>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-2 p-2 bg-secondary/30 rounded-lg border border-border/60">
          <p className="font-medium text-foreground mb-1 text-xs">Processing Details</p>
          <ul className="grid sm:grid-cols-2 gap-1 text-xs text-muted-foreground">
            <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-500" />No of staff: COUNTIFS based on Pay Group and Designation</li>
            <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-500" />Payment: SUMIFS based on Pay Group and Designation</li>
            <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-500" />Avg pay: Payment total / No of staff</li>
            <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-500" />Hrly rate: Avg pay / 240</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [data, setData] = useState<ProcessedData | null>(null);
  const [progress, setProgress] = useState(0);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setError(null);
    setSuccess(false);
    setData(null);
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

  const clearData = () => {
    setData(null);
    setSelectedFile(null);
    setSuccess(false);
    setError(null);
  };

  return (
    <div className="py-2 space-y-3">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-foreground">Hourly Rates Processor</h1>
        <p className="text-muted-foreground max-w-xl mx-auto">Upload and process CSV files to retrieve hourly rates data with advanced filtering and reporting</p>
      </div>

      {data && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={clearData} className="gap-2">
            <X className="h-4 w-4" />Clear Results
          </Button>
        </div>
      )}

      {(!data || !data.shops || data.shops.length === 0) ? (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1 space-y-3">
            <FileUpload onFileSelect={handleFileSelect} selectedFile={selectedFile} isProcessing={isProcessing} />
            <ProcessingControls selectedFile={selectedFile} isProcessing={isProcessing} onProcess={handleProcess} error={error} success={success} progress={progress} />
          </div>
          <div className="lg:col-span-2">
            <DataDisplay data={data} isLoading={isProcessing} />
          </div>
        </div>
      ) : (
        <DataDisplay data={data} isLoading={isProcessing} />
      )}
    </div>
  );
}