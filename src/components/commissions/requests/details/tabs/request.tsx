import { ConfirmAction } from "@/components/layout/confirm-dialog";
import { IconCrossLarge as FilledIconCrossLarge } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCrossLarge";
import { IconImport } from "@central-icons-react/round-filled-radius-3-stroke-2/IconImport";
import { IconSquareArrowTopRight } from "@central-icons-react/round-filled-radius-3-stroke-2/IconSquareArrowTopRight";
import { Button } from "@/components/ui/button";
import type { TCommission, TCommissionRequest } from "@/types/commissions";
import { Surface } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export type RequestSectionMedia = {
	id: string;
	sizes: {
		thumbnail?: string | null;
		half?: string | null;
		full?: string | null;
	};
};

export type RequestSectionRequest = {
	id: string;
	description?: string | null;
	multimedia?: RequestSectionMedia[] | null;
};

export type RequestSectionCommission = {
	title?: string | null;
	multimedia?: Array<{
		sizes?: {
			thumbnail?: string | null;
			half?: string | null;
			full?: string | null;
		} | null;
	}> | null;
};

const DEFAULT_MONEY_FORMATTER = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	minimumFractionDigits: 2,
});

function defaultFormatMoney(value: number) {
	return DEFAULT_MONEY_FORMATTER.format(value);
}

function getPreviewUrl(media: RequestSectionMedia) {
	return (
		media?.sizes?.half || media?.sizes?.thumbnail || media?.sizes?.full || ""
	);
}

function getOriginalUrl(media: RequestSectionMedia) {
	return (
		media?.sizes?.full || media?.sizes?.half || media?.sizes?.thumbnail || ""
	);
}

export function RequestSectionCard({
	request,
	commission,
	formatMoney = defaultFormatMoney,
	onRemoveMedia,
}: {
	request: TCommissionRequest;
	commission?: TCommission | null;
	formatMoney?: (value: number) => string;
	onRemoveMedia?: (mediaId: string) => void;
}) {
	const { t } = useTranslation();
	const title = commission?.title || "Untitled commission";
	const commissionCover =
		commission?.multimedia?.[0]?.sizes?.half ||
		commission?.multimedia?.[0]?.sizes?.thumbnail ||
		commission?.multimedia?.[0]?.sizes?.full ||
		"";

	return (
		<Surface className="space-y-6 rounded-3xl p-4">
			<Surface
				variant="secondary"
				className="flex items-center gap-4 rounded-2xl border border-border p-2 pr-4"
			>
				<div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
					{commissionCover ? (
						<img
							src={commissionCover}
							alt={title}
							className="h-full w-full object-cover"
						/>
					) : (
						<div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
							{t("ui.no_image", "No image")}
						</div>
					)}
				</div>

				<div className="flex min-w-0 flex-1 flex-col">
					<h4 className="truncate text-sm font-semibold text-foreground">
						{title}
					</h4>
					<p className="mt-1 text-xs text-muted-foreground">
						{t(
							"ui.commission_listing_selected_by_the_client",
							"Commission listing selected by the client",
						)}
					</p>
				</div>

				{commission?.basePrice ? (
					<div className="shrink-0 text-right">
						<p className="text-[11px] text-muted-foreground">
							{t("ui.starting_at", "Starting at")}
						</p>
						<p className="text-sm font-semibold text-foreground">
							{formatMoney(commission.basePrice)}
						</p>
					</div>
				) : null}
			</Surface>

			<div className="grid gap-3 sm:grid-cols-2">
				<Surface
					variant="secondary"
					className="rounded-2xl border border-border px-4 py-3"
				>
					<p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-primary">
						{t("ui.licence", "Licence")}
					</p>
					<p className="text-sm font-medium text-foreground">
						{(commission && "usageLabel" in commission && typeof commission.usageLabel === "string" && commission.usageLabel) ||
							t("ui.no_usage_label_provided", "No usage label provided.")}
						{/* TODO: here's go licences */}
					</p>
				</Surface>

				<Surface
					variant="secondary"
					className="rounded-2xl border border-border px-4 py-3"
				>
					<p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-primary">
						{t("ui.request_id", "Request ID")}
					</p>
					<p className="text-sm font-medium text-foreground">{request.id}</p>
				</Surface>
			</div>

			<div>
				<span className="mb-3 block text-xs font-medium uppercase tracking-wide text-primary">
					{t("ui.client_brief", "Client brief")}
				</span>

				<Surface
					variant="secondary"
					className="rounded-2xl border border-border p-4"
				>
					<p className="text-sm leading-relaxed text-foreground/90">
						{request.description ||
							t(
								"ui.no_additional_details_provided",
								"No additional details provided.",
							)}
					</p>
				</Surface>
			</div>

			<div>
				<span className="mb-3 block text-xs font-medium uppercase tracking-wide text-primary">
					{t("ui.references_and_files_f7d356", "References and Files")}
				</span>

				{request.multimedia?.length ? (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
						{request.multimedia.map((media) => {
							const previewUrl = getPreviewUrl(media);
							const originalUrl = getOriginalUrl(media);

							return (
								<Surface
									variant="secondary"
									key={media.id}
									className="overflow-hidden rounded-2xl border border-border"
								>
									<div className="relative aspect-4/3 w-full bg-muted">
										{previewUrl ? (
											<img
												src={previewUrl}
												alt={t("ui.attachment_value0", {
													defaultValue: "Attachment {{value0}}",
													value0: media.id,
												})}
												className="h-full w-full object-cover"
											/>
										) : (
											<div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
												{t("ui.preview_unavailable", "Preview unavailable")}
											</div>
										)}

										<div className="absolute right-2 top-2 flex items-center gap-2">
											{originalUrl ? (
												<Button
													size="icon-lg"
													aria-label={t(
														"ui.open_original_file",
														"Open original file",
													)}
													asChild
												>
													<Link
														to={originalUrl}
														target="_blank"
														rel="noreferrer"
													>
														<IconSquareArrowTopRight className="size-4" />
													</Link>
												</Button>
											) : null}

											{originalUrl ? (
												<Button
													disabled
													size="icon-lg"
													aria-label={t("ui.download_file", "Download file")}
												>
													<IconImport className="size-4" />
												</Button>
											) : null}

											{onRemoveMedia ? (
												<ConfirmAction
													title={t("community.removeAttachmentTitle")}
													description={t("community.removeAttachmentDetail")}
													confirmText={t("community.remove")}
													confirmIcon={<FilledIconCrossLarge aria-hidden="true" />}
													onConfirm={() => onRemoveMedia(media.id)}
												>
													<Button
														aria-label={t("ui.remove_attachment")}
														size="icon-lg"
														variant="destructive"
														className="shadow-sm"
													>
														<FilledIconCrossLarge />
													</Button>
												</ConfirmAction>
											) : null}
										</div>
									</div>
								</Surface>
							);
						})}
					</div>
				) : (
					<Surface
						variant="secondary"
						className="rounded-2xl border border-border p-4"
					>
						<p className="text-sm text-foreground">
							{t("ui.no_references_attached", "No references attached.")}
						</p>
					</Surface>
				)}
			</div>
		</Surface>
	);
}
