import type { ResourcePublicDto } from "@/lib/catalog/dto";

export function catalogPriceSuffix(unit: ResourcePublicDto["priceUnit"]): string {
  if (unit === "PER_NIGHT") return "/ night";
  if (unit === "PER_SESSION") return "/ session";
  return "/ event";
}

export function formatMoney(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export function isResourceAvailable(resource: ResourcePublicDto): boolean {
  return resource.isActive && resource.status === "AVAILABLE";
}

export function formatRemaining(seconds: number): string {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
