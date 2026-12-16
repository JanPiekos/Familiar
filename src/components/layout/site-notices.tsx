import { IconNewspaper5 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconNewspaper5";
import { IconArrowRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRight";
import { IconCookies } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCookies";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { Link, useLocation } from "@tanstack/react-router";
import { Analytics } from "@vercel/analytics/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { getLocaleParam, stripLocaleFromPathname } from "@/lib/i18n";
import { releases } from "@/lib/release-notes";
import {
	checkAnalyticsConsent,
	cookieSettingsEvent,
	isNewRelease,
	markReleaseSeen,
	setAnalytics,
	useSitePreferences,
} from "@/lib/site-preferences";
import { cn, getReleaseTranslationKey } from "@/lib/utils";

const surface =
	"fixed start-3 bottom-[max(calc(env(safe-area-inset-bottom)+0.75rem),var(--mobile-dock-space))] z-40 w-[calc(100%-1.5rem)] max-h-[calc(100dvh-var(--mobile-dock-space)-2rem)] overflow-y-auto overscroll-contain rounded-3xl border border-border bg-popover p-5 text-popover-foreground shadow-surface-4 sm:start-5 lg:bottom-5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2";
const latest = releases[0];

export function SiteNotices() {
	const path = useLocation({
		select: (location) =>
			stripLocaleFromPathname(location.pathname).replace(/\/$/, ""),
	});
	const { choice, version } = useSitePreferences();
	const [editing, setEditing] = useState(false);
	const trigger = useRef<HTMLElement | null>(null);
	const panel = useRef<HTMLElement>(null);

	useEffect(() => {
		function open() {
			trigger.current =
				document.activeElement instanceof HTMLElement
					? document.activeElement
					: null;
			setEditing(true);
			panel.current?.focus({ preventScroll: true });
		}
		window.addEventListener(cookieSettingsEvent, open);
		return () => window.removeEventListener(cookieSettingsEvent, open);
	}, []);

	useEffect(() => {
		if (editing) panel.current?.focus({ preventScroll: true });
	}, [editing]);

	useEffect(() => {
		if (path === "/release-notes" && latest) markReleaseSeen(latest.version);
	}, [path]);

	function closeSettings() {
		setEditing(false);
		trigger.current?.focus({ preventScroll: true });
		trigger.current = null;
	}

	if (choice === undefined || version === undefined) return null;
	const decided = choice === "accepted" || choice === "declined";
	const showConsent = editing || (!decided && path !== "/privacy");
	const showUpdate =
		decided &&
		latest &&
		isNewRelease(latest.version, version) &&
		!/^\/(release-notes|auth|privacy|tos|chat|settings|dashboard|admin)(\/|$)/.test(
			path,
		);

	return (
		<>
			{choice === "accepted" && (
				<Analytics beforeSend={checkAnalyticsConsent} />
			)}
			{showConsent ? (
				<section
					ref={panel}
					tabIndex={-1}
					className={cn(surface, "max-w-md outline-none")}
					aria-labelledby="cookie-heading"
					onKeyDown={(event) => {
						if (editing && decided && event.key === "Escape") closeSettings();
					}}
				>
					<CookieChoices
						current={choice}
						onClose={editing && decided ? closeSettings : undefined}
						onChoose={(value) => {
							setAnalytics(value);
							closeSettings();
						}}
						onPrivacy={() => setEditing(false)}
						isPrivacy={path === "/privacy"}
					/>
				</section>
			) : showUpdate ? (
				<ReleaseNotice />
			) : null}
		</>
	);
}

function CookieChoices({
	current,
	onChoose,
	onClose,
	onPrivacy,
	isPrivacy,
}: {
	current: string | null;
	onChoose: (choice: "accepted" | "declined") => void;
	onClose?: () => void;
	onPrivacy: () => void;
	isPrivacy: boolean;
}) {
	const { t, i18n } = useTranslation();
	return (
		<>
			<div className="flex items-center gap-2.5">
				<IconCookies className="size-5" aria-hidden="true" />
				<h2 id="cookie-heading" className="flex-1 text-lg font-semibold">
					{t("siteNotices.title")}
				</h2>
				{onClose && (
					<Button
						type="button"
						className="-my-1 -me-1"
						size="icon"
						variant="ghost"
						aria-label={t("ui.close")}
						onClick={onClose}
					>
						<IconCrossMedium aria-hidden="true" />
					</Button>
				)}
			</div>
			<p className="mt-2 text-sm leading-relaxed text-foreground/80">
				{t("siteNotices.description")}{" "}
				{!isPrivacy && (
					<Link
						to="/{-$locale}/privacy"
						params={{ locale: getLocaleParam(i18n.language) }}
						onClick={onPrivacy}
						className="font-medium text-foreground underline underline-offset-2"
					>
						{t("footer.links.privacy")}
					</Link>
				)}
			</p>
			{onClose && (
				<p className="mt-2 text-sm font-medium">
					{current === "accepted" ? t("siteNotices.on") : t("siteNotices.off")}
				</p>
			)}
			<div className="mt-4 grid grid-cols-1 gap-2 min-[410px]:grid-cols-2">
				<Button
					type="button"
					variant="outline"
					size="xl"
					onClick={() => onChoose("declined")}
				>
					{t("siteNotices.decline")}
				</Button>
				<Button
					type="button"
					variant="outline"
					size="xl"
					onClick={() => onChoose("accepted")}
				>
					{t("siteNotices.accept")}
				</Button>
			</div>
		</>
	);
}

function ReleaseNotice() {
	const { t, i18n } = useTranslation();
	const dismiss = () => markReleaseSeen(latest.version);
	return (
		<aside
			aria-labelledby="release-notice"
			className={cn(
				surface,
				"flex max-w-sm flex-col items-start rounded-[1.875rem] p-3",
			)}
		>
			<div className="flex w-full items-center gap-2 px-1 pt-1">
				<IconNewspaper5 aria-hidden="true" className="size-5" />
				<h2 id="release-notice" className="text-base font-semibold">
					{t("siteNotices.news")}
				</h2>
				<span className="rounded-full bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
					v{latest.version}
				</span>
				<Button
					type="button"
					size="icon"
					variant="ghost"
					className="-my-1 -me-1 ms-auto"
					aria-label={t("siteNotices.close")}
					onClick={dismiss}
				>
					<IconCrossMedium aria-hidden="true" />
				</Button>
			</div>
			<p className="mt-2 px-1 text-sm leading-relaxed text-foreground/80">
				{t(`siteNotices.${getReleaseTranslationKey(latest.version)}`, {
					defaultValue: t("releaseNotes.title"),
				})}
			</p>
			<Button asChild variant="secondary" size="lg" className="mt-3">
				<Link
					to="/{-$locale}/release-notes"
					params={{ locale: getLocaleParam(i18n.language) }}
					onClick={dismiss}
				>
					{t("siteNotices.read")} <IconArrowRight aria-hidden="true" />
				</Link>
			</Button>
		</aside>
	);
}
