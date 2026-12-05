import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUzs(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} сум`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} мин`;
  }
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) {
    return `${hours} ч`;
  }
  return `${hours} ч ${rem} мин`;
}

/**
 * Formats user input into Uzbekistan phone format: +998 XX XXX XX XX
 */
export function formatUzPhone(raw: string): string {
  const digitsOnly = raw.replace(/\D/g, "");
  let local = digitsOnly;

  if (local.startsWith("998")) {
    local = local.slice(3);
  } else if (local.startsWith("8") && local.length > 9) {
    local = local.slice(1);
  }

  local = local.slice(0, 9);

  if (local.length === 0) {
    return "+998 ";
  }

  const p1 = local.slice(0, 2);
  const p2 = local.slice(2, 5);
  const p3 = local.slice(5, 7);
  const p4 = local.slice(7, 9);

  let result = `+998 ${p1}`;
  if (p2) result += ` ${p2}`;
  if (p3) result += ` ${p3}`;
  if (p4) result += ` ${p4}`;
  return result;
}

export function isValidUzPhone(phone: string): boolean {
  return /^\+998 \d{2} \d{3} \d{2} \d{2}$/.test(phone.trim());
}
