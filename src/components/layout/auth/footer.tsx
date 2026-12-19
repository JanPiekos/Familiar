import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { getLocaleParam } from "@/lib/i18n";

export function AuthLegalFooter({ openInNewTab = false }: { openInNewTab?: boolean }) {
	const { t, i18n } = useTranslation();
	const linkProps = {
		params: { locale: getLocaleParam(i18n.language) },
		target: openInNewTab ? "_blank" : undefined,
		rel: openInNewTab ? "noopener noreferrer" : undefined,
		className: "font-medium text-foreground underline decoration-foreground/30 underline-offset-2 hover:decoration-current",
	};

	return (
		<footer className="px-1 pt-3 text-start text-sm leading-5 text-muted-foreground">
			{t("auth.terms_agree.label")}{" "}
			<Link to="/{-$locale}/tos" {...linkProps}>{t("auth.terms_agree.terms")}</Link>{" "}
			{t("auth.terms_agree.and")}{" "}
			<Link to="/{-$locale}/privacy" {...linkProps}>{t("auth.terms_agree.privacy")}</Link>.
		</footer>
	);
}
