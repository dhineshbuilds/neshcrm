export function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

export function toDateInputValue(
  iso: string | null,
  fallbackIso: string
): string {
  return (iso ?? fallbackIso).slice(0, 10);
}

export function formatShortDate(
  iso: string | null,
  fallbackIso: string
): string {
  return new Date(iso ?? fallbackIso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function toWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
}
