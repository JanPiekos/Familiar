import { IconArrowUpRight as FilledIconArrowUpRight } from "@central-icons-react/round-filled-radius-3-stroke-2/IconArrowUpRight";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconShieldCheck } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShieldCheck";
import { IconSquareArrowTopRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSquareArrowTopRight";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "./confirm-dialog";
import { isTrustedExternalLink } from "@/lib/trusted-links";

/** One listener also covers links rendered in markdown, menus and dialog portals. */
export function ExternalLinkGuard() {
	const { t } = useTranslation();
	const [destination, setDestination] = useState<URL | null>(null);
	const [open, setOpen] = useState(false);
	const source = useRef<HTMLAnchorElement | null>(null);

	useEffect(() => {
		const intercept = (event: MouseEvent) => {
			if (event.defaultPrevented || event.button > 1) return;
			if (event.type === "auxclick" && event.button !== 1) return;
			const link =
				event.target instanceof Element
					? event.target.closest<HTMLAnchorElement>("a[href]")
					: null;
			if (!link || link.hasAttribute("download")) return;
			let url: URL;
			try {
				url = new URL(link.href, window.location.href);
			} catch {
				return;
			}
			if (
				!/^https?:$/.test(url.protocol) ||
				url.origin === window.location.origin ||
				isTrustedExternalLink(url)
			)
				return;

			event.preventDefault();
			event.stopPropagation();
			source.current = link;
			setDestination(url);
			setOpen(true);
		};
		document.addEventListener("click", intercept, true);
		document.addEventListener("auxclick", intercept, true);
		return () => {
			document.removeEventListener("click", intercept, true);
			document.removeEventListener("auxclick", intercept, true);
		};
	}, []);

	return (
		<ConfirmDialog
			open={open}
			onOpenChange={setOpen}
			restoreFocus={() => {
				if (source.current?.isConnected)
					source.current.focus({ preventScroll: true });
			}}
			title={t("external_link_guard.title")}
			description={t("external_link_guard.description")}
			cancelText={t("external_link_guard.stay")}
			cancelIcon={<IconArrowLeft aria-hidden="true" />}
			variant="default"
			confirmText={t("external_link_guard.continue")}
			confirmIcon={<FilledIconArrowUpRight aria-hidden="true" />}
			onConfirm={() => {
				if (!destination) return;
				window.open(destination.href, "_blank", "noopener,noreferrer");
				setOpen(false);
			}}
		>
			<div className="flex items-start gap-3 rounded-2xl border border-border p-3">
				<span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
					<IconSquareArrowTopRight aria-hidden="true" className="size-5" />
				</span>
				<div className="min-w-0 space-y-1">
					<p className="text-xs text-foreground/75">
						{t("external_link_guard.destination")}
					</p>
					<p dir="ltr" className="text-base font-semibold wrap-anywhere">
						{destination?.host}
					</p>
					<p
						dir="ltr"
						className="text-sm leading-5 wrap-anywhere text-foreground/75"
					>
						{destination?.href}
					</p>
				</div>
			</div>
			<div className="icon-row-4 flex gap-2 px-1 text-sm">
				<IconShieldCheck className="size-4 shrink-0" aria-hidden="true" />
				<div className="space-y-1">
					<p className="font-medium">{t("external_link_guard.safety_title")}</p>
					<p className="text-xs leading-relaxed text-muted-foreground">
						{t("external_link_guard.safety_description")}
					</p>
				</div>
			</div>
		</ConfirmDialog>
	);
}
