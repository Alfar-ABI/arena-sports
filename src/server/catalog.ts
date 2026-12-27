import "server-only";
import type { Locale } from "@/lib/i18n";
import type { CatalogSnapshot } from "@/lib/catalog";
import { demoCatalog } from "@/data/demo";

export async function loadCatalog(locale: Locale): Promise<CatalogSnapshot> {
  if (demoCatalog.events.some((e) => !e.copy[locale]))
    throw new Error("Incomplete demo translation");
  return demoCatalog;
}
