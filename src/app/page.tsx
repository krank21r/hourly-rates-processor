'use client';

import React from 'react';
import { motion } from "framer-motion";
import { useFadeIn } from "@/hooks/useFadeIn";
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileSpreadsheet, Gauge, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const features = [
    {
      title: 'Hourly Retriever',
      description: 'Upload CSV files to process and analyze hourly rates data with advanced filtering and reporting capabilities.',
      icon: FileSpreadsheet,
      href: '/hourly-retriever',
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
      iconBg: 'bg-indigo-100',
    },
    {
      title: 'Unit Cost',
      icon: Gauge,
      href: '/rsp-works',
      color: 'from-teal-500 to-teal-600',
      bgColor: 'bg-teal-50',
      iconBg: 'bg-teal-100',
    },
  ];

  const fadeProps = useFadeIn();
  return (
    <motion.div className="py-6 space-y-8" {...fadeProps}>
      {/* Hero Section */}
      <section className="text-center space-y-6 max-w-3xl mx-auto animate-enter stagger-1">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary text-sm font-medium text-muted-foreground">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-subtle-pulse"></span>
          Hourly Rate Retriever Platform
        </div>
        <div className="flex items-center justify-center gap-4 pt-4">
          <Link href="/hourly-retriever">
            <Button size="lg" className="min-h-[48px] px-8 font-medium shadow-sm">
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <Link href="/rsp-works">
            <Button variant="outline" size="lg" className="min-h-[48px] px-8">
              Learn More
            </Button>
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-4xl mx-auto">
        <div className="text-center mb-8 animate-enter stagger-2">
          <h2 className="text-2xl font-semibold text-foreground">Platform Features</h2>
          <p className="text-muted-foreground mt-2">Choose a module to get started</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Link
                key={feature.title}
                href={feature.href}
                className={`animate-enter stagger-${index + 3}`}
              >
                <Card className="group cursor-pointer card-elevated h-full">
                  <CardHeader className="pb-4">
                    <div
                      className={`w-14 h-14 rounded-xl ${feature.iconBg} flex items-center justify-center mb-4 card-icon`}
                      style={{ transition: 'transform 200ms cubic-bezier(0.23, 1, 0.32, 1)' }}
                    >
                      <Icon className={`h-7 w-7 text-${feature.color.split(' ')[0].replace('from-', '')}`} />
                    </div>
                    <CardTitle className="text-xl font-semibold text-foreground">
                      {feature.title}
                    </CardTitle>
                    {feature.description && (
                      <CardDescription className="text-muted-foreground">
                        {feature.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div
                      className="flex items-center text-primary font-medium text-sm"
                      style={{ transition: 'gap 200ms cubic-bezier(0.23, 1, 0.32, 1)' }}
                    >
                      Access Module
                      <ArrowRight
                        className="ml-1 h-4 w-4 card-arrow"
                        style={{ transition: 'transform 200ms cubic-bezier(0.23, 1, 0.32, 1)' }}
                      />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
