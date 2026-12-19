import { IconArchive } from "@central-icons-react/round-filled-radius-3-stroke-2/IconArchive";
import { IconBolt } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBolt";
import { IconBug } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBug";
import { IconCircleMinus } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCircleMinus";
import { IconNewspaper5 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconNewspaper5";
import { IconShieldCheck } from "@central-icons-react/round-filled-radius-3-stroke-2/IconShieldCheck";
import { IconStar } from "@central-icons-react/round-filled-radius-3-stroke-2/IconStar";
import { IconStarLines } from "@central-icons-react/round-filled-radius-3-stroke-2/IconStarLines";
import { IconTestTube } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTestTube";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SolidLogo } from "@/components/icons/assets/logo/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DragScrollShadow } from "@/components/ui/drag-scroll";
import { MarkdownDisplay } from "@/components/ui/markdown-display";
import { useIsMobile } from "@/hooks/ui/use-mobile";
import { releaseId, releases } from "@/lib/release-notes";
import { dateFormat, getReleaseTranslationKey } from "@/lib/utils";
import type { TRelease, TReleaseTag } from "@/types/release-notes";

// Keep the same reading order and colors in every release and its filters.
const groups = {
	Added: [IconStarLines, "text-blue-700 dark:text-blue-300"],
	Improved: [IconStar, "text-amber-700 dark:text-amber-300"],
	Fixed: [IconBug, "text-emerald-700 dark:text-emerald-300"],
	Security: [IconShieldCheck, "text-cyan-700 dark:text-cyan-300"],
	Experimental: [IconTestTube, "text-violet-700 dark:text-violet-300"],
	Deprecated: [IconArchive, "text-muted-foreground"],
	Removed: [IconCircleMinus, "text-red-700 dark:text-red-400"],
	Breaking: [IconBolt, "text-orange-700 dark:text-orange-300"],
} as const satisfies Record<TReleaseTag, readonly [typeof IconStar, string]>;

function Masthead() {
	const { t } = useTranslation();
	return (
		<header className="relative isolate flex min-h-36 items-center overflow-hidden rounded-3xl bg-linear-to-br from-[#233a94] via-[#374cc6] to-[#6769dd] px-5 py-7 text-white sm:min-h-44 sm:px-9">
			<div className="absolute inset-0 -z-10 opacity-10 [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:28px_28px]" />
			<div className="relative z-10 w-[72%]">
				<div className="mb-2 flex items-center gap-2 text-sm font-medium text-white/90">
					<IconNewspaper5 aria-hidden="true" className="size-5" />
					{t("releaseNotes.eyebrow")}
				</div>
				<h1
					id="release-notes-title"
					className="text-2xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.6rem]"
				>
					{t("releaseNotes.title")}
				</h1>
			</div>
			<div
				aria-hidden="true"
				className="absolute end-[3%] top-1/2 w-[25%] max-w-48 -translate-y-1/2 sm:end-[6%]"
			>
				<div className="absolute -inset-x-1/2 -inset-y-[55%] -rotate-12 rounded-[50%] ring-1 ring-white/25" />
				<div className="absolute inset-0 rotate-12 rounded-[12%] bg-indigo-200/50" />
				<div className="relative grid aspect-[1.4] -rotate-10 grid-cols-2 gap-[8%] rounded-[12%] bg-white p-[9%] text-indigo-700 shadow-xl">
					<div className="grid place-items-center rounded-[16%] bg-indigo-100">
						<SolidLogo className="h-[80%] w-[70%]" />
					</div>
					<div className="flex flex-col justify-evenly">
						<div className="h-[14%] rounded-full bg-indigo-600" />
						<div className="h-[10%] rounded-full bg-indigo-200" />
						<div className="h-[10%] w-2/3 rounded-full bg-indigo-200" />
					</div>
					<div className="col-span-2 rounded-full bg-indigo-200" />
				</div>
				<IconStarLines className="absolute -start-[24%] -top-[10%] size-[32%] -rotate-12 text-amber-300" />
				<IconStar className="absolute -end-[8%] bottom-[5%] size-[24%] rotate-12 text-amber-300" />
			</div>
		</header>
	);
}

const versionFade = 32;

function currentReleaseIndex(sections: (HTMLElement | null)[]) {
	if (window.scrollY <= 0) return 0;
	// Short final sections may share the same reachable scroll position.
	const remaining =
		document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
	if (remaining <= 1) {
		const hash = window.location.hash.slice(1);
		const target = sections.findIndex(
			(section) =>
				section?.id === hash && section.getBoundingClientRect().top >= 0,
		);
		return target < 0 ? sections.length - 1 : target;
	}
	const readingLine = 104;
	const index = sections.findLastIndex(
		(section) => section && section.getBoundingClientRect().top <= readingLine,
	);
	if (index < 0) return 0;
	const steps = sections.length - 1 - index;
	const next = sections[index + 1];
	if (
		steps < 2 ||
		!next ||
		next.getBoundingClientRect().top <= readingLine + remaining
	)
		return index;

	// If no more headings can reach the reading line, share the remaining
	// scroll distance across the final versions instead of skipping to the last.
	const passed =
		readingLine - (sections[index]?.getBoundingClientRect().top ?? readingLine);
	return index + Math.floor((steps * passed) / (passed + remaining));
}

function revealVersion(
	viewport: HTMLElement,
	link: HTMLElement,
	horizontal: boolean,
	direction: number,
) {
	if (viewport.dataset.dragging) return;
	const outer = viewport.getBoundingClientRect();
	const item = link.getBoundingClientRect();
	const start = horizontal ? item.left - outer.left : item.top - outer.top;
	const size = horizontal ? item.width : item.height;
	const space = (horizontal ? outer.width : outer.height) - size;
	if (space <= 0) return;
	// Leave room for the next version before it reaches the faded edge.
	const inset = Math.min(versionFade + size, space / 2);
	const end = space - start;
	// Don't pull a manually scrolled list back against the reading direction.
	let distance = 0;
	if (direction <= 0 && start < inset) distance = start - inset;
	if (direction >= 0 && end < inset) distance = inset - end;
	if (Math.abs(distance) < 1) return;
	const reducedMotion =
		window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
		document.documentElement.dataset.a11yReduceMotion === "true";
	viewport.scrollBy({
		[horizontal ? "left" : "top"]: distance,
		behavior: reducedMotion ? "instant" : "smooth",
	});
}

function VersionIndex({ releases }: { releases: TRelease[] }) {
	const { t } = useTranslation();
	const isMobile = useIsMobile();
	const [current, setCurrent] = useState(releases[0]?.version);
	const list = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const viewport = list.current;
		if (!viewport) return;
		const links = viewport.querySelectorAll("a");
		const sections = releases.map(({ version }) =>
			document.getElementById(releaseId(version)),
		);
		let previous: number | undefined;
		const update = (event?: Event) => {
			const index = currentReleaseIndex(sections);
			const scrolling = event?.type === "scroll";
			if (scrolling && previous === index) return;
			const direction =
				scrolling && previous !== undefined ? index - previous : 0;
			previous = index;
			setCurrent(releases[index]?.version);
			revealVersion(viewport, links[index], isMobile, direction);
		};
		update();
		window.addEventListener("scroll", update, { passive: true });
		window.addEventListener("resize", update);
		window.addEventListener("hashchange", update);
		return () => {
			window.removeEventListener("scroll", update);
			window.removeEventListener("resize", update);
			window.removeEventListener("hashchange", update);
		};
	}, [releases, isMobile]);

	return (
		<div className="sticky top-0 z-20 min-w-0 self-start bg-background py-2 md:top-4 md:py-0 lg:top-20">
			<h2 className="mb-3 hidden ps-1 text-sm font-semibold text-muted-foreground md:block">
				{t("siteNotices.versions")}
			</h2>
			<nav
				aria-label={t("siteNotices.versions")}
				data-slot="button-group"
				className="workspace-navigation"
			>
				<DragScrollShadow
					ref={list}
					orientation={isMobile ? "horizontal" : "vertical"}
					hideScrollBar
					size={versionFade}
					className="-m-1 flex h-fit min-w-0 scroll-p-8 gap-1 overscroll-contain p-1 md:max-h-[min(22.25rem,50dvh)] md:flex-col"
				>
					{releases.map(({ version, highlight }) => (
						<Button
							asChild
							key={version}
							variant={version === current ? "default" : "ghost"}
							size="xl"
							className="justify-between gap-3 rounded-full px-3 font-medium"
						>
							<a
								href={`#${releaseId(version)}`}
								draggable={false}
								aria-current={version === current ? "location" : undefined}
							>
								v{version}
								{highlight && (
									<IconStar className="size-3.5" aria-hidden="true" />
								)}
							</a>
						</Button>
					))}
				</DragScrollShadow>
			</nav>
		</div>
	);
}

const published = new Set(releases.flatMap((release) => release.groups));
const categories = (Object.keys(groups) as TReleaseTag[]).filter((tag) =>
	published.has(tag),
);

type VisibleRelease = TRelease & {
	sections: { group: TReleaseTag; items: string[] }[];
};

function useVisibleReleases() {
	const { t } = useTranslation();
	return useMemo(
		() =>
			releases.map((release) => {
				const key = getReleaseTranslationKey(release.version);
				const included = new Set(release.groups);
				const sections = categories
					.filter((group) => included.has(group))
					.map((group) => ({
						group,
						items: t(`releaseNotes.releases.${key}.${group}`, {
							returnObjects: true,
							defaultValue: [],
						}) as string[],
					}));
				return { ...release, sections };
			}),
		[t],
	);
}

export function TimelinesReleaseNotes() {
	const visible = useVisibleReleases();
	return (
		<div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-10 sm:px-6 lg:pt-2">
			<Masthead />
			<div className="grid min-w-0 grid-cols-1 gap-2 md:mt-6 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-8 lg:gap-12">
				<VersionIndex releases={visible} />
				<ol aria-labelledby="release-notes-title" className="min-w-0 space-y-8">
					{visible.map((release) => (
						<ReleaseNoteItem key={release.version} release={release} />
					))}
				</ol>
			</div>
		</div>
	);
}

function ReleaseNoteItem({ release }: { release: VisibleRelease }) {
	const { t, i18n } = useTranslation();
	const id = releaseId(release.version);
	return (
		<li
			id={id}
			className="scroll-mt-20 not-last:border-b not-last:border-border not-last:pb-8 lg:scroll-mt-24"
		>
			<article
				aria-labelledby={`${id}-title`}
				className="space-y-5 text-foreground"
			>
				<header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
					<div className="flex items-center gap-3">
						<h2
							id={`${id}-title`}
							className="text-2xl font-semibold tracking-tight"
						>
							v{release.version}
						</h2>
						{release.highlight && (
							<Badge className="gap-1.5 px-2.5 py-1">
								<IconStar aria-hidden="true" />
								{t("releaseNotes.latest")}
							</Badge>
						)}
					</div>
					<time
						dateTime={release.date}
						className="text-sm text-muted-foreground"
					>
						{dateFormat(release.date, i18n.language)}
					</time>
				</header>
				{release.image && (
					<img
						className="aspect-video w-full rounded-xl object-cover sm:aspect-16/7"
						src={release.image.src}
						alt={
							release.image.altKey
								? t(release.image.altKey, {
										defaultValue: release.image.alt ?? "",
									})
								: (release.image.alt ?? "")
						}
						loading="lazy"
					/>
				)}
				{release.sections.map(({ group, items }) => (
					<ReleaseChangeGroup key={group} items={items} group={group} />
				))}
			</article>
		</li>
	);
}

function ReleaseChangeGroup({
	items,
	group,
}: {
	items: string[];
	group: TReleaseTag;
}) {
	const { t } = useTranslation();
	const [Icon, color] = groups[group];
	if (!items.length) return null;
	return (
		<section>
			<h3
				className={`flex items-center gap-2.5 text-base font-semibold ${color}`}
			>
				<Icon className="size-6 shrink-0" aria-hidden="true" />
				{t(`releaseNotes.tags.${group}`, group)}
			</h3>
			<ul className="mt-2 space-y-2">
				{items.map((item) => (
					<li
						key={item}
						className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2.5"
					>
						<span aria-hidden="true" className="grid h-6 place-items-center">
							<span className="size-1.5 rounded-full bg-muted-foreground/55" />
						</span>
						<MarkdownDisplay
							content={item}
							className="text-[0.9375rem] text-foreground/85 prose-p:m-0 [&_p]:leading-6 [&_p]:[text-box-trim:none]"
						/>
					</li>
				))}
			</ul>
		</section>
	);
}
