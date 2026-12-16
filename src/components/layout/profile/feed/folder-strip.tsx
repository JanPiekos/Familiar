import { DragScroll } from "@/components/ui/drag-scroll";
import {
	type ReactNode,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { IconChevronLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronLeft";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { Button } from "@/components/ui/button";
import "./folder-strip.css";
import { useCardInput } from "./use-card-input";

export function PortfolioFolderStrip({
	children,
	showControls = true,
}: {
	children: ReactNode;
	showControls?: boolean;
}) {
	const { t } = useTranslation();
	const id = useId();
	const viewportRef = useRef<HTMLDivElement>(null);
	useCardInput(viewportRef);
	const rowRef = useRef<HTMLDivElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const leftButtonRef = useRef<HTMLButtonElement>(null);
	const rightButtonRef = useRef<HTMLButtonElement>(null);
	const [canScroll, setCanScroll] = useState({ left: false, right: false });

	useLayoutEffect(() => {
		const viewport = viewportRef.current;
		const row = rowRef.current;
		const content = contentRef.current;
		if (!viewport || !row || !content) return;
		let frame: number | undefined;
		let previousEdges = "";
		const rtl = getComputedStyle(row).direction === "rtl";
		const update = () => {
			frame = undefined;
			const max = Math.max(0, row.scrollWidth - row.clientWidth);
			row.dataset.overflow = String(max > 1);
			const position = Math.min(
				max,
				Math.max(0, rtl ? -row.scrollLeft : row.scrollLeft),
			);
			const fade = (hidden: number) => (hidden <= 1 ? 0 : Math.min(32, hidden));
			const start = fade(position);
			const end = fade(max - position);
			const left = rtl ? end : start;
			const right = rtl ? start : end;
			viewport.style.setProperty("--folder-fade-left", `${left}px`);
			viewport.style.setProperty("--folder-fade-right", `${right}px`);
			const edges = `${left > 0}:${right > 0}`;
			if (edges !== previousEdges) {
				previousEdges = edges;
				const links = content.querySelectorAll<HTMLAnchorElement>("a[href]");
				if (!left && document.activeElement === leftButtonRef.current) {
					links[rtl ? links.length - 1 : 0]?.focus({ preventScroll: true });
				}
				if (!right && document.activeElement === rightButtonRef.current) {
					links[rtl ? 0 : links.length - 1]?.focus({ preventScroll: true });
				}
				setCanScroll({ left: left > 0, right: right > 0 });
			}
		};
		const schedule = () => {
			frame ??= requestAnimationFrame(update);
		};
		const observer = new ResizeObserver(schedule);
		observer.observe(row);
		observer.observe(content);
		row.addEventListener("scroll", schedule, { passive: true });
		update();
		return () => {
			observer.disconnect();
			row.removeEventListener("scroll", schedule);
			if (frame !== undefined) cancelAnimationFrame(frame);
		};
	}, []);

	function scrollFolder(direction: -1 | 1) {
		const row = rowRef.current;
		const content = contentRef.current;
		const first = content?.firstElementChild;
		if (!row || !content || !first) return;
		const step =
			first.getBoundingClientRect().width +
			(parseFloat(getComputedStyle(content).columnGap) || 0);
		const reducedMotion =
			window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
			document.documentElement.dataset.a11yReduceMotion === "true";
		row.scrollBy({
			left: direction * step,
			behavior: reducedMotion ? "instant" : "smooth",
		});
	}

	return (
		<div
			ref={viewportRef}
			className="relative isolate -m-3 min-w-0"
			style={{ maskImage: "none", WebkitMaskImage: "none" }}
		>
			{/* biome-ignore lint/a11y/useSemanticElements: This groups folder links rather than form fields. */}
			<DragScroll
				ref={rowRef}
				id={id}
				role="group"
				data-slot="portfolio-folder-strip"
				className="relative w-full min-w-0 scroll-px-10 overflow-x-auto overscroll-x-contain scrollbar-none select-none lg:scroll-px-14"
				onFocusCapture={(event) => {
					if (viewportRef.current?.dataset.cardInput !== "keyboard") return;
					// Keep the whole card clear of the edge fades and scroll arrows.
					event.target.closest(".portfolio-folder-item")?.scrollIntoView({
						block: "nearest",
						inline: "nearest",
						behavior: "instant",
					});
				}}
			>
				{/* Match the viewport's negative margin so focus rings fit without indenting the cards. */}
				<div
					ref={contentRef}
					className="flex w-max min-w-full gap-4 p-3 *:w-46 *:shrink-0 *:cursor-inherit!"
				>
					{children}
				</div>
			</DragScroll>
			<div
				aria-hidden="true"
				data-slot="folder-edge-fade"
				data-edge="left"
				className="pointer-events-none absolute inset-y-0 left-0 z-30 w-[var(--folder-fade-left,0px)] bg-linear-to-r from-background to-transparent"
			/>
			<div
				aria-hidden="true"
				data-slot="folder-edge-fade"
				data-edge="right"
				className="pointer-events-none absolute inset-y-0 right-0 z-30 w-[var(--folder-fade-right,0px)] bg-linear-to-l from-background to-transparent"
			/>
			<div className="pointer-events-none absolute inset-x-0 top-1/2 z-40 hidden -translate-y-1/2 items-center justify-between lg:flex">
				{showControls && (
					<div
						className="portfolio-folder-arrow"
						data-visible={canScroll.left}
						aria-hidden={!canScroll.left}
					>
						<Button
							ref={leftButtonRef}
							type="button"
							variant="outline"
							size="icon-xl"
							disabled={!canScroll.left}
							tabIndex={canScroll.left ? 0 : -1}
							className="enabled:pointer-events-auto bg-background shadow-sm hover:bg-muted focus-visible:bg-muted active:translate-y-0! disabled:opacity-100 lg:size-9 dark:bg-background dark:hover:bg-muted"
							aria-label={t(
								"components.portfolio.folder.scroll_left",
								"Scroll folders left",
							)}
							aria-controls={id}
							onClick={() => scrollFolder(-1)}
						>
							<IconChevronLeft aria-hidden="true" />
						</Button>
					</div>
				)}
				{showControls && (
					<div
						className="portfolio-folder-arrow ml-auto"
						data-visible={canScroll.right}
						aria-hidden={!canScroll.right}
					>
						<Button
							ref={rightButtonRef}
							type="button"
							variant="outline"
							size="icon-xl"
							disabled={!canScroll.right}
							tabIndex={canScroll.right ? 0 : -1}
							className="enabled:pointer-events-auto bg-background shadow-sm hover:bg-muted focus-visible:bg-muted active:translate-y-0! disabled:opacity-100 lg:size-9 dark:bg-background dark:hover:bg-muted"
							aria-label={t(
								"components.portfolio.folder.scroll_right",
								"Scroll folders right",
							)}
							aria-controls={id}
							onClick={() => scrollFolder(1)}
						>
							<IconChevronRight aria-hidden="true" />
						</Button>
					</div>
				)}
			</div>
		</div>
	);
}
