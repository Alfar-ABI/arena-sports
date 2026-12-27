import { loadCatalog } from "@/server/catalog";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import Home from "@/components/Home";
import Credits from "@/components/Credits";
export default async function Page({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <>
      <Home locale={locale} snapshot={await loadCatalog(locale)} />
      <Credits locale={locale} />
    </>
  );
}
