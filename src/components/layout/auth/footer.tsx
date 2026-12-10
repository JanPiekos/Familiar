import { IconShield } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShield";
import { IconFileText } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFileText";
import { Button } from "@/components/ui/button";
import { localizePath } from "@/lib/i18n";
import { Typography } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export function AuthLegalFooter() {
	const { t, i18n } = useTranslation();

	return (
		<footer className="mt-auto flex flex-col gap-4 pt-6 text-center text-sm">
			<Typography.Paragraph size="sm" className="text-muted-foreground">
				{t("auth.terms_agree.label")}{" "}
				<Button asChild variant="link" className="h-auto p-0">
					<Link to={localizePath("/tos", i18n.language) as any}>
						<IconFileText aria-hidden="true" />
						{t("auth.terms_agree.terms")}
					</Link>
				</Button>{" "}
				{t("auth.terms_agree.and")}{" "}
				<Button asChild variant="link" className="h-auto p-0">
					<Link to={localizePath("/privacy", i18n.language) as any}>
						<IconShield aria-hidden="true" />
						{t("auth.terms_agree.privacy")}
					</Link>
				</Button>
				.
			</Typography.Paragraph>
		</footer>
	);
}
