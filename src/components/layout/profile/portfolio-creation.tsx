import { IconAddImage } from "@central-icons-react/round-filled-radius-3-stroke-2/IconAddImage";
import { IconFolderAddRight as FilledIconFolderAddRight } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFolderAddRight";
import { IconCrossMedium } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCrossMedium";
import { IconFolderAddRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolderAddRight";
import { IconPlusLarge } from "@central-icons-react/round-filled-radius-3-stroke-2/IconPlusLarge";
import { useLocation, useNavigate, useParams } from "@tanstack/react-router";
import { Dialog } from "radix-ui";
import {
	type CSSProperties,
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { getCreationPageOptions } from "@/lib/portfolio-creation";
import { useAuth } from "@/providers/auth";
import { TRoles } from "@/types/user/roles";
import "./portfolio-creation.css";

export type PortfolioCreationActions = {
	username: string;
	pathname: string;
	onCreatePost?: () => void;
	onCreateFolder?: () => void;
};
type CreationRegistration = { actions: PortfolioCreationActions };
const ActionsContext = createContext<CreationRegistration[]>([]);
const PublishContext = createContext<
	((actions: PortfolioCreationActions) => () => void) | null
>(null);
const creationCardClassName = [
	// Put the first keyboard action beside the + trigger at the right edge.
	"flex min-h-24 min-w-0 cursor-pointer select-none flex-col items-start justify-between gap-4 rounded-2xl p-3.5 first:col-start-2 first:row-start-1 sm:min-h-28 sm:p-4",
	"bg-primary/70 text-left text-sm/5 font-medium wrap-break-word text-primary-foreground outline-hidden",
	"hover:bg-primary/90 active:bg-primary/90 focus-visible:bg-primary/90",
	"focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary",
].join(" ");

export function PortfolioCreationProvider({
	children,
}: {
	children: ReactNode;
}) {
	const [registrations, setRegistrations] = useState<CreationRegistration[]>(
		[],
	);
	const publish = useCallback((actions: PortfolioCreationActions) => {
		const registration = { actions };
		setRegistrations((current) => [...current, registration]);
		// A departing route must not clear another route's creation actions.
		return () =>
			setRegistrations((current) =>
				current.filter((entry) => entry !== registration),
			);
	}, []);
	return (
		<PublishContext.Provider value={publish}>
			<ActionsContext.Provider value={registrations}>
				{children}
			</ActionsContext.Provider>
		</PublishContext.Provider>
	);
}

/** Register only the actions supported by the currently rendered portfolio. */
export function usePublishPortfolioCreation(
	actions: PortfolioCreationActions | null,
) {
	const publish = useContext(PublishContext);
	useEffect(() => {
		if (actions) return publish?.(actions);
	}, [actions, publish]);
}

export function PortfolioCreationMenu() {
	const registrations = useContext(ActionsContext);
	const { user, isPending } = useAuth();
	const { pathname, href } = useLocation();
	const { locale } = useParams({ strict: false });
	const navigate = useNavigate();
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);
	const trigger = useRef<HTMLButtonElement>(null);
	const [anchor, setAnchor] = useState<DOMRectReadOnly | null>(null);
	const pendingAction = useRef<{ source: string; run: () => void } | null>(
		null,
	);
	useLayoutEffect(() => {
		const button = trigger.current;
		if (!open || !button) return;

		const measure = () => {
			const currentButton = trigger.current;
			if (currentButton) setAnchor(currentButton.getBoundingClientRect());
		};
		let frame = 0;
		const measureAfterLayout = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(measure);
		};
		measure();
		window.addEventListener("resize", measureAfterLayout);
		window.visualViewport?.addEventListener("resize", measureAfterLayout);
		const observer =
			typeof ResizeObserver === "undefined"
				? null
				: new ResizeObserver(measureAfterLayout);
		observer?.observe(button.closest("header") ?? button);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("resize", measureAfterLayout);
			window.visualViewport?.removeEventListener("resize", measureAfterLayout);
			observer?.disconnect();
		};
	}, [open]);
	useEffect(() => {
		return () => {
			if (pendingAction.current?.source === href) pendingAction.current = null;
		};
	}, [href]);
	if (isPending || !user?.roles?.includes(TRoles.Artist)) return null;

	const username = user.username.toLowerCase();
	const actions = registrations.findLast(
		({ actions }) =>
			actions.pathname === pathname &&
			actions.username.toLowerCase() === username,
	)?.actions;
	const createLabel = t("ui.add_to_portfolio", "Add to portfolio");
	const cards = [
		{
			kind: "post",
			Icon: IconAddImage,
			label: t("components.profile.actions.add_post", "Create post"),
			action: actions?.onCreatePost,
		},
		{
			kind: "folder",
			Icon: FilledIconFolderAddRight,
			label: t("ui.create_folder", "Create folder"),
			action: actions?.onCreateFolder,
		},
	] as const;
	const select = (kind: "post" | "folder", action?: () => void) => {
		if (!open || pendingAction.current) return;
		pendingAction.current = {
			source: href,
			run:
				action ??
				(() => void navigate(getCreationPageOptions(kind, locale, href))),
		};
		setOpen(false);
	};
	return (
		<div data-slot="button-group" className="pointer-events-auto flex shrink-0 items-center rounded-full border border-border/60 bg-background/95 p-1 shadow-lg backdrop-blur-xl lg:border-transparent lg:bg-background lg:shadow-none">
			<Dialog.Root open={open} onOpenChange={setOpen}>
				<Dialog.Trigger asChild>
					<Button
						ref={trigger}
						type="button"
						size="icon-xl"
						className="size-10 shrink-0 bg-clip-border"
						aria-label={createLabel}
					>
						<IconPlusLarge aria-hidden="true" />
					</Button>
				</Dialog.Trigger>
				<Dialog.Portal>
					<Dialog.Overlay
						data-slot="portfolio-creation-overlay"
						className="fixed inset-0 z-80 bg-background/65 backdrop-blur-lg"
					/>
					<Dialog.Content
						data-slot="portfolio-creation-picker"
						aria-describedby={undefined}
						inert={!open}
						className="fixed z-[81] outline-hidden"
						style={
							anchor
								? ({
										"--creation-anchor-left": `${anchor.left}px`,
										left: anchor.left,
										top: anchor.top,
										width: anchor.width,
										height: anchor.height,
									} as CSSProperties)
								: undefined
						}
						onCloseAutoFocus={() => {
							// Open the form after the cards have finished exiting.
							const action = pendingAction.current;
							pendingAction.current = null;
							if (action?.source === href) action.run();
						}}
					>
						<Dialog.Title className="sr-only">{createLabel}</Dialog.Title>
						<Dialog.Close asChild>
							<Button
								type="button"
								size="icon-xl"
								className="absolute inset-0 size-full bg-clip-border active:translate-y-0!"
								aria-label={t("ui.close", "Close")}
							>
								<IconCrossMedium aria-hidden="true" />
							</Button>
						</Dialog.Close>
						<div
							data-slot="portfolio-creation-cards"
							className="absolute bottom-full mb-3 grid grid-cols-2 gap-2.5 lg:top-full lg:bottom-auto lg:mt-3 lg:mb-0"
						>
							{cards.map(({ kind, Icon, label, action }) => (
								<button
									key={kind}
									type="button"
									data-slot="portfolio-creation-card"
									className={creationCardClassName}
									onClick={() => select(kind, action)}
								>
									<Icon aria-hidden="true" className="size-6 shrink-0" />
									<span>{label}</span>
								</button>
							))}
						</div>
					</Dialog.Content>
				</Dialog.Portal>
			</Dialog.Root>
		</div>
	);
}

export function PortfolioEmptyActions({
	onCreatePost,
	onCreateFolder,
}: Pick<PortfolioCreationActions, "onCreatePost" | "onCreateFolder">) {
	const { t } = useTranslation();
	return (
		<div className="flex w-full flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center">
			{onCreatePost && (
				<Button type="button" size="xl" onClick={onCreatePost}>
					<IconAddImage aria-hidden="true" className="size-4" />
					{t("components.profile.actions.add_post", "Create post")}
				</Button>
			)}
			{onCreateFolder && (
				<Button
					type="button"
					size="xl"
					variant="outline"
					onClick={onCreateFolder}
				>
					<IconFolderAddRight aria-hidden="true" className="size-4" />
					{t("ui.create_folder", "Create folder")}
				</Button>
			)}
		</div>
	);
}
