import { useDialogSessionKey } from "@/hooks/use-dialog-session-key";
import { ScrollShadow } from "@heroui/react";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogDescription,
	DialogOverlay,
	DialogPortal,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import "./post-viewer-layout.css";

interface PostViewerLayoutProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	mediaContent: ReactNode;
	detailsContent: ReactNode;
	detailsHeaderContent?: ReactNode;
	detailsFooterContent?: ReactNode;
	moreMenuContent?: ReactNode;
}

/** Sizes the frame around the first artwork, keeping gallery navigation stable. */
export function PostViewerLayout(props: PostViewerLayoutProps) {
	const session = useDialogSessionKey(props.open);
	return <PostViewerLayoutContent key={session} {...props} />;
}

function PostViewerLayoutContent({
	open,
	onOpenChange,
	title,
	mediaContent,
	detailsContent,
	detailsHeaderContent,
	detailsFooterContent,
	moreMenuContent,
}: PostViewerLayoutProps) {
	const { t } = useTranslation();
	const content = useRef<HTMLDivElement>(null);
	const measured = useRef(false);
	const mounted = useRef(true);
	const closeRequested = useRef(false);
	const returnFocus = useRef<HTMLElement | null>(null);
	const [closing, setClosing] = useState(false);
	const [ratio, setRatio] = useState(1);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	const handleOpenChange = (next: boolean) => {
		if (next) return onOpenChange(true);
		if (!open || closeRequested.current) return;
		closeRequested.current = true;
		setClosing(true);
	};
	const measure = (width: number, height: number) => {
		if (
			measured.current ||
			!Number.isFinite(width) ||
			!Number.isFinite(height) ||
			width <= 0 ||
			height <= 0
		)
			return;
		measured.current = true;
		setRatio(Math.min(6, Math.max(0.12, width / height)));
	};

	const sizing = {
		"--post-ratio": ratio,
		// Wide artwork can expand the frame, but never shorten it below a square.
		"--post-height-ratio": Math.min(ratio, 1),
		"--post-limit": "min(72rem, calc(100vw - 2rem))",
		"--post-details": "22rem",
		"--post-compact-height":
			"min(50dvh, max(12rem, calc((100vw - 2rem - 2px) / var(--post-height-ratio))))",
		"--post-height":
			"min(42rem, max(28rem, calc((var(--post-limit) - var(--post-details) - 2px) / var(--post-height-ratio))), calc(100dvh - 7rem))",
		"--post-width":
			"min(var(--post-limit), max(36rem, calc(var(--post-height) * var(--post-ratio) + var(--post-details) + 2px)))",
	} as CSSProperties;

	return (
		<Dialog open={open && !closing} onOpenChange={handleOpenChange}>
			<DialogPortal>
				<DialogOverlay className="post-viewer-overlay" />
				<DialogPrimitive.Content
					ref={content}
					data-slot="dialog-content"
					data-post-viewer=""
					tabIndex={-1}
					style={sizing}
					onOpenAutoFocus={(event) => {
						event.preventDefault();
						returnFocus.current =
							document.activeElement instanceof HTMLElement
								? document.activeElement
								: null;
						content.current?.focus({ preventScroll: true });
					}}
					onCloseAutoFocus={(event) => {
						if (!closeRequested.current || !mounted.current) return;
						event.preventDefault();
						closeRequested.current = false;
						if (returnFocus.current?.isConnected)
							returnFocus.current.focus({ preventScroll: true });
						// Radix fires this after its exit animation and portal have finished.
						onOpenChange(false);
					}}
					onInteractOutside={(event) => {
						if (
							event.target instanceof Element &&
							event.target.closest(
								'[data-sonner-toast], [data-radix-menu-content], [data-slot="dialog-content"], [role="alertdialog"]',
							)
						)
							event.preventDefault();
					}}
					className="post-viewer-dialog fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-6xl flex-col gap-0 overflow-hidden rounded-3xl border bg-background p-0 shadow-lg outline-none lg:w-[var(--post-width)]"
				>
					<DialogTitle className="sr-only">{title}</DialogTitle>
					<DialogDescription className="sr-only">
						{t("ui.view_details", "View details")}
					</DialogDescription>
					<header className="flex min-h-18 shrink-0 items-center gap-3 border-b px-4 py-3">
						<div className="min-w-0 flex-1">{detailsHeaderContent}</div>
						{moreMenuContent && (
							<DropdownMenu modal={false}>
								<DropdownMenuTrigger asChild>
									<Button
										type="button"
										variant="ghost"
										size="icon-xl"
										aria-label={t("ui.more_options", "More options")}
									>
										<IconDotGrid1x3Horizontal aria-hidden="true" />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									{moreMenuContent}
								</DropdownMenuContent>
							</DropdownMenu>
						)}
						<Button
							type="button"
							variant="ghost"
							size="icon-xl"
							aria-label={t("ui.close", "Close")}
							onClick={() => handleOpenChange(false)}
						>
							<IconCrossMedium aria-hidden="true" />
						</Button>
					</header>
					<div className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto] lg:h-[var(--post-height)] lg:grid-cols-[minmax(0,1fr)_var(--post-details)]">
						<ScrollShadow
							size={24}
							className="min-h-0 min-w-0 overscroll-contain lg:contents"
						>
							<section
								ref={(element) => {
									if (!element || measured.current) return;
									// Portal children mount after the parent's layout effects.
									const image = element.querySelector("img");
									if (image) measure(image.naturalWidth, image.naturalHeight);
									const video = element.querySelector("video");
									if (video?.readyState)
										measure(video.videoWidth, video.videoHeight);
								}}
								onLoadCapture={(event) => {
									if (event.target instanceof HTMLImageElement)
										measure(
											event.target.naturalWidth,
											event.target.naturalHeight,
										);
								}}
								onLoadedMetadataCapture={(event) => {
									if (event.target instanceof HTMLVideoElement)
										measure(event.target.videoWidth, event.target.videoHeight);
								}}
								className="relative h-[var(--post-compact-height)] min-h-48 min-w-0 shrink-0 bg-muted/30 lg:row-span-2 lg:h-full lg:min-h-0"
							>
								<div className="size-full overflow-hidden">{mediaContent}</div>
							</section>
							<aside className="min-h-0 min-w-0 border-t bg-background lg:border-t-0 lg:border-s">
								<ScrollShadow
									size={24}
									className="min-h-0 overscroll-contain max-lg:contents lg:h-full"
								>
									{detailsContent}
								</ScrollShadow>
							</aside>
						</ScrollShadow>
						{detailsFooterContent && (
							<footer className="min-w-0 border-t bg-background lg:col-start-2 lg:border-s">
								{detailsFooterContent}
							</footer>
						)}
					</div>
				</DialogPrimitive.Content>
			</DialogPortal>
		</Dialog>
	);
}
