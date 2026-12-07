import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function daysUntil(date: Date | string) {
  const target = typeof date === 'string' ? new Date(date) : date
  return Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
}

export const WORK_TYPE_LABEL: Record<string, string> = { remote: 'Distans', hybrid: 'Hybrid', 'on-site': 'På plats' }

// Kort datum för listor: "3 dec", med år om det inte är i år
export function formatShortDate(date: Date | string) {
  const d = typeof date === 'string' ? new Date(date) : date
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d
    .toLocaleDateString('sv-SE', sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })
    .replace('.', '')
}
