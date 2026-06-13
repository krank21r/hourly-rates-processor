'use client';

import React from 'react';
import { motion } from "framer-motion";
import { useFadeIn } from "@/hooks/useFadeIn";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Clock, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function IRSPWorksPage() {
  const upcomingFeatures = [
    'IRSP Work Process Management',
    'Data Integration Tools',
    'Advanced Analytics',
    'Workflow Automation',
  ];

  const fadeProps = useFadeIn();
  return (
    <motion.div className="py-12 space-y-12 max-w-4xl mx-auto" {...fadeProps}>
      <div className="text-center space-y-4 animate-enter stagger-1">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary text-sm font-medium text-muted-foreground">
          <Clock className="h-4 w-4" />
          Coming Soon
        </div>
        <h1 className="text-3xl font-bold text-foreground">IRSP Works</h1>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Handle IRSP work processes and data management with comprehensive tools.
        </p>
      </div>

      <Card className="border-border/60 shadow-sm overflow-hidden animate-enter stagger-2">
        <div className="h-2 bg-gradient-to-r from-violet-400 to-violet-500"></div>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
              <Users className="h-6 w-6 text-violet-600" />
            </div>
            <div>
              <CardTitle className="text-xl font-semibold">IRSP Works Module</CardTitle>
              <CardDescription>IRSP work process management</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="p-6 bg-secondary/20 rounded-xl border border-dashed border-border/60 animate-enter stagger-3">
            <h3 className="font-semibold text-foreground mb-3">Upcoming Features</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {upcomingFeatures.map((feature, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500"></span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex justify-center animate-enter stagger-4">
            <Link href="/hourly-retriever">
              <Button className="gap-2 min-h-[44px]">
                Explore Hourly Retriever
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
