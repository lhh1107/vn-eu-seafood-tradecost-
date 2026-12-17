import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUSD(val: number, decimals = 0): string {
  const sign = val < 0 ? '-' : '';
  return `${sign}$${Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatEUR(val: number, decimals = 0): string {
  const sign = val < 0 ? '-' : '';
  return `${sign}€${Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatPct(val: number, decimals = 2, showPlus = false): string {
  const sign = val > 0 && showPlus ? '+' : val < 0 ? '-' : '';
  return `${sign}${Math.abs(val).toFixed(decimals)}%`;
}

export function formatNum(val: number, decimals = 2): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
