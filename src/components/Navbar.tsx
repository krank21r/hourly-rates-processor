'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, FileSpreadsheet, Gauge } from 'lucide-react';

const navigation = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'Hourly Rates', href: '/hourly-retriever', icon: FileSpreadsheet },
  { name: 'Unit Cost', href: '/rsp-works', icon: Gauge },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-border/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <img
              src="/logo.png"
              alt="Cambridge Workshop Lagos Logo"
              className="w-14 h-14 rounded-full object-contain shadow-sm"
            />
            <span className="text-lg font-semibold text-foreground tracking-tight">
              Hourly Rate Retriever
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== '/' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`
                    relative inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                    min-h-[44px]
                    ${isActive
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                    }
                  `}
                  style={{
                    transition: 'color 150ms ease, background-color 150ms ease',
                  }}
                >
                  {/* Active background - animates in */}
                  {isActive && (
                    <span
                      className="absolute inset-0 rounded-lg bg-primary shadow-sm animate-fade-in"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className={`relative h-4 w-4 ${isActive ? 'text-primary-foreground' : ''}`} />
                  <span className="relative">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Mobile Navigation */}
          <div className="flex md:hidden items-center gap-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`
                    relative p-2.5 rounded-lg min-w-[44px] min-h-[44px]
                    flex items-center justify-center
                    ${isActive
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                    }
                  `}
                  style={{
                    transition: 'color 150ms ease, background-color 150ms ease',
                  }}
                  aria-label={item.name}
                >
                  {isActive && (
                    <span
                      className="absolute inset-0 rounded-lg bg-primary animate-fade-in"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative h-5 w-5" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
