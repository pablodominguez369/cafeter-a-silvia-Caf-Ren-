import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/button-styles";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  const tNav = await getTranslations("Nav");
  return (
    <section className="container-site flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="display mt-4 text-5xl text-olive-950 sm:text-6xl">{t("title")}</h1>
      <p className="mt-5 max-w-md text-espresso-700">{t("body")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonClass("primary", "md")}>
          {t("home")}
        </Link>
        <Link href="/carta" className={buttonClass("secondary", "md")}>
          {tNav("menu")}
        </Link>
      </div>
    </section>
  );
}
