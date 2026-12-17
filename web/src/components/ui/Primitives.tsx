import React from 'react';
import { cn } from '../../lib/utils';

export type ThemeMode = 'light' | 'dark';

export type PillTone = 'ink' | 'signal' | 'teal' | 'brass' | 'crimson' | 'stone';

const PILL_STYLES: Record<PillTone, string> = {
  ink: 'bg-[#102A43]/8 text-[#102A43] border-[#102A43]/20 dark:bg-[#F4F0E6]/10 dark:text-[#F4F0E6] dark:border-[#F4F0E6]/20',
  signal: 'bg-[#C84B31]/10 text-[#A63A23] border-[#C84B31]/25 dark:bg-[#E86A4D]/15 dark:text-[#F48B73] dark:border-[#E86A4D]/30',
  teal: 'bg-[#0D6E5B]/10 text-[#0B5B4B] border-[#0D6E5B]/25 dark:bg-[#2EC4A6]/12 dark:text-[#4CD9BC] dark:border-[#2EC4A6]/30',
  brass: 'bg-[#B5670E]/10 text-[#965308] border-[#B5670E]/25 dark:bg-[#E5A93B]/14 dark:text-[#F0BE5C] dark:border-[#E5A93B]/30',
  crimson: 'bg-[#B42318]/10 text-[#991B1B] border-[#B42318]/25 dark:bg-[#F05252]/14 dark:text-[#F87171] dark:border-[#F05252]/30',
  stone: 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-strong)]',
};

export function Badge({
  children,
  tone = 'stone',
  className,
}: {
  children: React.ReactNode;
  tone?: PillTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        PILL_STYLES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  subtitle,
  right,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--brand-signal)] mb-1">
            {eyebrow}
          </div>
        )}
        <h2 className="font-editorial text-lg sm:text-xl font-semibold text-[var(--text-main)] leading-snug">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed max-w-2xl">{subtitle}</p>
        )}
      </div>
      {right}
    </div>
  );
}

export function getChartPalette(theme: ThemeMode) {
  return theme === 'dark'
    ? {
        grid: '#222b36',
        axis: '#828e9b',
        label: '#b8c2cc',
        tooltipBg: '#13181e',
        tooltipBorder: '#323e4d',
        tooltipText: '#f4f0e6',
        ink: '#f4f0e6',
        signal: '#e86a4d',
        teal: '#2ec4a6',
        brass: '#e5a93b',
        crimson: '#f05252',
      }
    : {
        grid: '#e4ded2',
        axis: '#6c7782',
        label: '#44505c',
        tooltipBg: '#ffffff',
        tooltipBorder: '#cfc7b8',
        tooltipText: '#111820',
        ink: '#102a43',
        signal: '#c84b31',
        teal: '#0d6e5b',
        brass: '#b5670e',
        crimson: '#b42318',
      };
}
