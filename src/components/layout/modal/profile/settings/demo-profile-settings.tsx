import { IconCheckmark1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark1";
import { paperColors, saveThoughtPaperColor, useThoughtPaperColor, type PaperColor } from "@/lib/thought-appearance";
import "@/components/layout/profile/profile-thought.css";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	ownerPaymentLinks,
	publicPaymentMethods,
	savePaymentLinks,
	savePaymentLinksKey,
} from "@/api/profile-payment-methods";
import {
	displayPaymentMethods,
	paymentLinksSchema,
} from "@/lib/payment-methods";
import { Button } from "@/components/ui/button";
import { SettingsProfileEditor } from "@/components/layout/profile/settings-profile-editor";
import { PaymentLinkFields, type LinkDraft } from "./payment-links-preview";
import type { ProfileSettingsProps } from "./settings-modal";

export function DemoProfileSettings({
	badgeUser,
	initialValues,
	onSubmit,
}: ProfileSettingsProps) {
	const { t } = useTranslation();
	const client = useQueryClient();
	const savedColor = useThoughtPaperColor();
	const [draftColor, setDraftColor] = useState<PaperColor | null>(null);
	const paperColor = draftColor ?? savedColor;
	const saved = useQuery(ownerPaymentLinks);
	const [draft, setDraft] = useState<LinkDraft[] | null>(null);
	const [attempted, setAttempted] = useState(false);
	const publish = useMutation({
		mutationKey: savePaymentLinksKey,
		mutationFn: savePaymentLinks,
		onMutate: () =>
			Promise.all([
				client.cancelQueries({ queryKey: ownerPaymentLinks.queryKey }),
				client.cancelQueries({ queryKey: publicPaymentMethods.queryKey }),
			]),
		onSuccess: (links) => {
			client.setQueryData(ownerPaymentLinks.queryKey, links);
			client.setQueryData(
				publicPaymentMethods.queryKey,
				displayPaymentMethods(links),
			);
		},
	});
	const rows = draft ?? saved.data?.map((link, id) => ({ ...link, id }));

	const submit: NonNullable<ProfileSettingsProps["onSubmit"]> = async (
		values,
		baseline,
	) => {
		if (!onSubmit) throw new Error(t("settings.profile.save_unavailable"));
		if (!draft) return onSubmit(values, baseline);
		setAttempted(true);
		const parsed = paymentLinksSchema.safeParse(draft);
		if (!parsed.success)
			throw new Error(t("settings.payment_links.incomplete"));
		const changed = JSON.stringify(parsed.data) !== JSON.stringify(saved.data);
		if (changed) {
			try {
				await publish.mutateAsync(parsed.data);
			} catch {
				throw new Error(t("settings.payment_links.save_failed"));
			}
		}
		setDraft(null);
		setAttempted(false);
		const profile = await onSubmit(values, baseline);
		return changed && profile === null ? values : profile;
	};

	return (
		<>
			<SettingsProfileEditor
				badgeUser={badgeUser}
				initialValues={initialValues}
				bioClassName="min-h-32"
				onSubmit={async (values, baseline) => {
					const result = await submit(values, baseline);
					if (paperColor === savedColor) return result;
					saveThoughtPaperColor(paperColor);
					setDraftColor(null);
					return result ?? values;
				}}
			/>
			<section className="mt-6 space-y-3 border-t pt-5">
				<fieldset className="flex flex-wrap gap-2">
					<legend className="mb-2 text-sm font-semibold">{t("components.profile.thought.paper_color")}</legend>
					{paperColors.map((color) => {
						const label = t(`components.profile.thought.colors.${color}`);
						return (
							<label key={color} title={label} className="cursor-pointer">
								<input
									type="radio"
									name="thought-paper-color"
									className="peer sr-only"
									aria-label={label}
									checked={paperColor === color}
									onChange={() => setDraftColor(color)}
								/>
								<span data-paper-color={color} className="thought-paper-swatch grid size-10 place-items-center rounded-xl peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
									{paperColor === color && <IconCheckmark1 aria-hidden="true" className="size-4.5" />}
								</span>
							</label>
						);
					})}
				</fieldset>
				<p className="text-xs text-muted-foreground">{t("components.profile.thought.device_hint")}</p>
			</section>
			{rows ? (
				<fieldset disabled={publish.isPending} className="min-w-0">
					<PaymentLinkFields
						drafts={rows}
						onChange={setDraft}
						publishing
						attempted={attempted}
					/>
				</fieldset>
			) : saved.isError ? (
				<div
					role="alert"
					className="mt-6 flex items-center justify-between gap-3 border-t pt-4 text-sm"
				>
					{t("settings.payment_links.load_failed")}
					<Button
						type="button"
						variant="outline"
						onClick={() => void saved.refetch()}
					>
						{t("settings.payment_links.retry")}
					</Button>
				</div>
			) : (
				<p role="status" className="mt-6 text-sm text-muted-foreground">
					{t("settings.payment_links.loading")}
				</p>
			)}
		</>
	);
}
