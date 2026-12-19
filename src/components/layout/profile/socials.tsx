import { IconArrowUpRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowUpRight";
import { IconChainLink1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChainLink1";
import { IconChevronLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronLeft";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import type { ScrollShadowVisibility } from "@heroui/react";
import { type ReactNode, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { getProfileLinkIcon } from "@/components/icons/profile-link-icon";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { HorizontalScrollShadow } from "@/components/ui/drag-scroll";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { ProfileLink, UserSocial, UserSocials } from "@/types/user";

type SocialPlatformDetails = {
	label: string;
	baseUrl?: string;
};

const SOCIAL_PLATFORM_DETAILS: Record<string, SocialPlatformDetails> = {
	TWITTER: { label: "Twitter", baseUrl: "https://x.com/" },
	X: { label: "X", baseUrl: "https://x.com/" },
	INSTAGRAM: { label: "Instagram", baseUrl: "https://instagram.com/" },
	FACEBOOK: { label: "Facebook", baseUrl: "https://facebook.com/" },
	TELEGRAM: { label: "Telegram", baseUrl: "https://t.me/" },
	VK: { label: "VK", baseUrl: "https://vk.com/" },
	BLUESKY: { label: "Bluesky", baseUrl: "https://bsky.app/profile/" },
	KOFI: { label: "Ko-fi", baseUrl: "https://ko-fi.com/" },
	WEBSITE: { label: "Website" },
	WEBSITE_1: { label: "Website" },
	WEBSITE_2: { label: "Website" },
};

// Only known support sites get colored chips; ordinary websites stay neutral.
const DONATION_PLATFORMS: Record<string, string> = {
	"ko-fi.com": "Ko-fi",
	"buymeacoffee.com": "Buy Me a Coffee",
	"patreon.com": "Patreon",
	"paypal.me": "PayPal",
	"liberapay.com": "Liberapay",
	"opencollective.com": "Open Collective",
	"donate.stripe.com": "Stripe",
};

function getDonationPlatform(url: URL) {
	const host = url.hostname.replace(/^www\./, "");
	if (
		host === "paypal.com" &&
		/^\/(?:donate|paypalme)(?:\/|$)/.test(url.pathname)
	) {
		return "PayPal";
	}
	return DONATION_PLATFORMS[host];
}

function WebsiteFavicon({ url }: { url: URL }) {
	const [failed, setFailed] = useState(false);
	if (failed) return <IconChainLink1 className="size-4" />;
	// Request only the public hostname, without the profile path or query string.
	const query = new URLSearchParams({ domain: url.hostname, sz: "32" });
	return (
		<img
			src={`https://www.google.com/s2/favicons?${query}`}
			alt=""
			width={16}
			height={16}
			loading="lazy"
			decoding="async"
			draggable={false}
			referrerPolicy="no-referrer"
			onError={() => setFailed(true)}
			className="size-4 shrink-0 rounded-full object-cover"
		/>
	);
}
function getPlatformDetails(platform: string): SocialPlatformDetails {
	const normalizedPlatform = platform.trim().toUpperCase();
	return (
		SOCIAL_PLATFORM_DETAILS[normalizedPlatform] ?? {
			label: normalizedPlatform
				.toLowerCase()
				.replace(/_/g, " ")
				.replace(/^\w/, (character) => character.toUpperCase()),
		}
	);
}

function getSocialUrl(
	{ value }: UserSocial,
	details: SocialPlatformDetails,
): URL | null {
	const normalizedValue = value.trim();
	if (!normalizedValue) return null;
	// Dots are valid in Instagram handles; only treat them as URLs when
	// they include a path or match a known social platform domain.
	const isBareWebUrl =
		/^[\w.-]+\.[a-z]{2,}[/?#]/i.test(normalizedValue) ||
		!!getProfileLinkIcon(normalizedValue.toLowerCase());
	let candidate: string;
	if (/^https?:\/\//i.test(normalizedValue)) {
		candidate = normalizedValue;
	} else if (/^[a-z][a-z\d+.-]*:/i.test(normalizedValue)) {
		return null;
	} else if (normalizedValue.startsWith("//")) {
		candidate = `https:${normalizedValue}`;
	} else if (details.baseUrl && !isBareWebUrl) {
		candidate = `${details.baseUrl}${normalizedValue.replace(/^@/, "")}`;
	} else {
		candidate = `https://${normalizedValue.replace(/^\/+/, "")}`;
	}
	try {
		const url = new URL(candidate);
		return url.hostname && !url.username && !url.password ? url : null;
	} catch {
		return null;
	}
}

const LINK_FADE = 24;

function ProfileLinkStrip({ children }: { children: ReactNode }) {
	const { t } = useTranslation();
	const id = useId();
	const row = useRef<HTMLDivElement>(null);
	const left = useRef<HTMLButtonElement>(null);
	const right = useRef<HTMLButtonElement>(null);
	const [visible, setVisible] = useState<ScrollShadowVisibility>("none");

	function updateArrows(next: ScrollShadowVisibility) {
		const links = row.current?.querySelectorAll<HTMLAnchorElement>("a[href]");
		if (links && next !== "both") {
			if (next !== "left" && document.activeElement === left.current)
				links[0]?.focus({ preventScroll: true });
			if (next !== "right" && document.activeElement === right.current)
				links[links.length - 1]?.focus({ preventScroll: true });
		}
		setVisible(next);
	}

	function revealLink(side: "left" | "right") {
		const viewport = row.current;
		if (!viewport) return;
		const bounds = viewport.getBoundingClientRect();
		const links = Array.from(viewport.querySelectorAll("a[href]"));
		if (side === "left") links.reverse();
		// Labels vary in width. Reveal the nearest link obscured by the fade.
		const link = links.find((item) => {
			const rect = item.getBoundingClientRect();
			return side === "left"
				? rect.left < bounds.left + LINK_FADE - 1
				: rect.right > bounds.right - LINK_FADE + 1;
		});
		const reducedMotion =
			window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
			document.documentElement.dataset.a11yReduceMotion === "true";
		link?.scrollIntoView({
			block: "nearest",
			inline: "center",
			behavior: reducedMotion ? "instant" : "smooth",
		});
	}

	return (
		<div className="relative min-w-0 w-full">
			<HorizontalScrollShadow
				ref={row}
				id={id}
				hideScrollBar
				size={LINK_FADE}
				onVisibilityChange={updateArrows}
				aria-label={t("components.profile.details.links")}
				className="flex w-full min-w-0 max-w-full items-center gap-1.5 overscroll-x-contain scroll-px-6"
				onFocusCapture={(event) => {
					if (event.target.matches(":focus-visible"))
						event.target.scrollIntoView?.({
							block: "nearest",
							inline: "nearest",
							behavior: "instant",
						});
				}}
			>
				{children}
			</HorizontalScrollShadow>
			{(["left", "right"] as const).map((side) => {
				const shown = visible === side || visible === "both";
				const Icon = side === "left" ? IconChevronLeft : IconChevronRight;
				return (
					<Button
						key={side}
						ref={side === "left" ? left : right}
						type="button"
						size="icon-sm"
						variant="outline"
						aria-controls={id}
						aria-label={
							side === "left"
								? t("components.profile.details.scroll_links_left")
								: t("components.profile.details.scroll_links_right")
						}
						aria-hidden={!shown}
						disabled={!shown}
						onClick={() => revealLink(side)}
						className={cn(
							"absolute inset-y-0 my-auto bg-background shadow-sm hover:bg-muted focus-visible:bg-muted active:translate-y-0! disabled:pointer-events-none disabled:opacity-0 dark:bg-background dark:hover:bg-muted motion-reduce:transition-none",
							side === "left" ? "-left-1.5" : "-right-1.5",
						)}
					>
						<Icon aria-hidden="true" />
					</Button>
				);
			})}
		</div>
	);
}

export function ProfileSocials({
	socials = [],
	links: custom,
	showFavicons = true,
}: {
	showFavicons?: boolean;
	socials?: UserSocials;
	links?: ProfileLink[];
}) {
	const { t } = useTranslation();
	const entries = custom?.length
		? custom
				.filter((link) => /^https?:\/\//i.test(link.url))
				.map((link) => ({
					platform: "WEBSITE",
					value: link.url,
					label: link.label,
				}))
		: socials;
	const links = entries.flatMap((social: UserSocial & { label?: string }) => {
		const details = getPlatformDetails(social.platform);
		const url = getSocialUrl(social, details);
		return url ? [{ social, details, url }] : [];
	});
	if (links.length === 0) return null;
	const occurrences = new Map<string, number>();

	return (
		<ProfileLinkStrip>
			{links.map(({ social, details, url }) => {
				const donationPlatform = getDonationPlatform(url);
				const ProviderIcon = getProfileLinkIcon(url.hostname);
				const label =
					social.label ??
					donationPlatform ??
					(details.label === "Website"
						? t("ui.website", "Website")
						: details.label);
				const suffix =
					url.pathname === "/" && !url.search && !url.hash
						? ""
						: `${url.pathname}${url.search}${url.hash}`;
				const occurrence = occurrences.get(url.href) ?? 0;
				occurrences.set(url.href, occurrence + 1);
				return (
					<Tooltip key={`${url.href}#${occurrence}`} delayDuration={150}>
						<TooltipTrigger asChild>
							<a
								href={url.href}
								draggable={false}
								target="_blank"
								rel="noopener noreferrer"
								aria-label={`${label}: ${url.href}`}
								className={cn(
									buttonVariants({ variant: "secondary", size: "sm" }),
									"h-8 min-w-0 max-w-[calc(100%-3rem)] shrink-0 gap-1.5 rounded-full bg-primary/6 px-2.5 text-xs font-medium text-foreground hover:bg-primary/10 focus-visible:ring-inset active:translate-y-0!",
									donationPlatform &&
										"bg-emerald-700 font-semibold text-white hover:bg-emerald-800",
								)}
							>
								{ProviderIcon ? (
									<ProviderIcon
										aria-hidden="true"
										className="size-4 shrink-0"
									/>
								) : !showFavicons ? (
									<IconChainLink1
										aria-hidden="true"
										className="size-4 shrink-0"
									/>
								) : (
									<span
										aria-hidden="true"
										className="inline-flex size-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-slate-600"
									>
										<WebsiteFavicon key={url.hostname} url={url} />
									</span>
								)}
								<span className="truncate">{label}</span>
								<IconArrowUpRight
									aria-hidden="true"
									className={cn(
										"size-3 shrink-0",
										donationPlatform
											? "text-white/80"
											: "text-muted-foreground",
									)}
								/>
							</a>
						</TooltipTrigger>
						<TooltipContent
							side="top"
							align="start"
							variant="popover"
							aria-label={url.href}
						>
							<strong className="font-semibold">{url.host}</strong>
							<span>{suffix}</span>
						</TooltipContent>
					</Tooltip>
				);
			})}
		</ProfileLinkStrip>
	);
}
