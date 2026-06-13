import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Gauge, ArrowRight, Clock, BarChart3 } from 'lucide-react';
import Link from 'next/link';

export default function RSPWorksPage() {
  return (
    <div className="py-12 space-y-12 max-w-4xl mx-auto">
      <div className="text-center space-y-4 animate-enter stagger-1">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary text-sm font-medium text-muted-foreground">
          <Clock className="h-4 w-4" />
          Coming Soon
        </div>
        <h1 className="text-3xl font-bold text-foreground">Unit Cost</h1>
      </div>

      <Card className="border-border/60 shadow-sm overflow-hidden animate-enter stagger-2">
        <div className="h-2 bg-gradient-to-r from-teal-400 to-teal-500"></div>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center">
              <Gauge className="h-6 w-6 text-teal-600" />
            </div>
            <div>
              <CardTitle className="text-xl font-semibold">Unit Cost Module</CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-4 mb-6">
            <div className="p-4 bg-secondary/30 rounded-lg animate-enter stagger-3">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="h-4 w-4 text-teal-600" />
                <span className="font-medium text-foreground text-sm">Data Analysis</span>
              </div>
              <p className="text-sm text-muted-foreground">Comprehensive cost breakdowns and analytics</p>
            </div>
          </div>

          <div className="mt-6 flex justify-center animate-enter stagger-5">
            <Link href="/hourly-retriever">
              <Button className="gap-2 min-h-[44px]">
                Explore Hourly Retriever
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
