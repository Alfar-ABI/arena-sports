import Link from "next/link";
import { brand } from "@/lib/brand";
import { labels, locales, type Locale } from "@/lib/i18n";
export default function Credits({ locale }: { locale: Locale }) {
  const t = labels[locale];
  return (
    <footer>
      {brand} · {t.notice}
      <details>
        <summary>{t.credits}</summary>
        <p>{t.crop}</p>
        <a href="/hls-license.txt">hls.js · Apache 2.0</a>
      </details>
      <nav className="locale-switch" aria-label={t.language}>
        {locales.map((lang) => (
          <Link
            key={lang}
            href={`/${lang}`}
            lang={lang}
            hrefLang={lang}
            aria-current={locale === lang ? "page" : undefined}
          >
            {labels[lang].shortName}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
