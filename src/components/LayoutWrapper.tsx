'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useFadeIn } from '@/hooks/useFadeIn';
import Navbar from '@/components/Navbar';

interface LayoutWrapperProps {
  children: React.ReactNode;
}

export default function LayoutWrapper({ children }: LayoutWrapperProps) {
  const fadeProps = useFadeIn();

  return (
    <motion.div className="min-h-screen bg-gray-50 bg-pattern" {...fadeProps}>
      <Navbar />
      <main className="container-content py-2">
        {children}
      </main>
      <footer className="text-center py-4 text-sm text-muted-foreground border-t border-border/60">
        BUDGET SECTION | Hourly Rate Retriever v0.1.0
      </footer>
    </motion.div>
  );
}
