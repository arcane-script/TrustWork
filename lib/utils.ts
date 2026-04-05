import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatINR(amount: number): string {
  const n = Number(amount)
  if (!Number.isFinite(n)) return "₹0"
  return "₹" + n.toLocaleString("en-IN")
}
