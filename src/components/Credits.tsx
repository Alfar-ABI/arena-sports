import { brand } from "@/lib/brand";
import { labels, type Locale } from "@/lib/i18n";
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
    </footer>
  );
}
