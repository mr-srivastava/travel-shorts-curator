import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatViewCount(count?: string, missingLabel = ""): string {
  if (!count) return missingLabel
  const num = parseInt(count, 10)
  if (isNaN(num)) return count
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1)}M Views`
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(0)}K Views`
  }
  return `${num} Views`
}
