import { Typography } from "@heroui/react";
import { useTranslation } from "react-i18next";
import { dateFormat } from "@/lib/utils";
import { Badge } from "../ui/badge";
import { LegalSections, type LegalSection } from "./legal-sections";

export function PrivacyPolicy() {
	const { t, i18n } = useTranslation();

	const effectiveDate = t("privacyPolicy.effectiveDate", {
		defaultValue: "2026-06-07",
	});

	const sections = t("privacyPolicy.sections", {
		returnObjects: true,
		defaultValue: [],
	}) as LegalSection[];

	return (
		<main className="px-6 py-12">
			<section
				aria-labelledby="privacy-policy-title"
				className="mx-auto max-w-3xl"
			>
				<header className="flex flex-col gap-3">
					<div className="flex flex-col gap-1">
						<Typography.Paragraph
							size="xs"
							className="font-mono text-muted-foreground uppercase tracking-[0.3em]"
						>
							{t("privacyPolicy.eyebrow", "Legal")}
						</Typography.Paragraph>

						<Typography.Heading id="privacy-policy-title" level={2}>
							{t("privacyPolicy.title", "Privacy Policy")}
						</Typography.Heading>
					</div>

					<Typography.Paragraph size="sm" className="text-muted-foreground">
						{t(
							"privacyPolicy.description",
							"Learn how Familiar collects, uses, and protects your information.",
						)}
					</Typography.Paragraph>

					<div className="flex flex-wrap items-center gap-2">
						<Badge size="sm" variant="secondary">
							{t("privacyPolicy.effectiveDateLabel", "Effective date")}
						</Badge>

						<time
							dateTime={effectiveDate}
							className="font-mono text-xs text-muted-foreground uppercase tracking-[0.2em]"
						>
							{dateFormat(effectiveDate, i18n.language)}
						</time>
					</div>
				</header>

				<LegalSections sections={sections} />
			</section>
		</main>
	);
}
