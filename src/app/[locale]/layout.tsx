import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { isLocale, locales } from "@/lib/i18n";
import "../globals.css";
export const metadata = {
  title: brand,
  robots: { index: false, follow: false },
};
export const generateStaticParams = () => locales.map((locale) => ({ locale }));
export default async function Layout({
  params,
  children,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
