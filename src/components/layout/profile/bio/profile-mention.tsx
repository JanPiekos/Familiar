import { Link } from "@tanstack/react-router";
import {
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useSyncExternalStore,
} from "react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "@/components/ui/popover";
import { useProfileBadges } from "@/hooks/user/use-profile-badges";
import { useUserByUsername } from "@/hooks/user/use-user";
import { getUserAccentStylesFromHex } from "@/lib/colors";
import { useAuth } from "@/providers/auth";
import UserAvatar from "../avatar";
import { BadgeNameMarks } from "../badge-showcase";
import { ProfileFollowButton } from "../follow-button";
import {
	ProfileFollowStats,
	ProfileMessageButton,
	ProfileQueueButton,
} from "../profile-actions";
import { ageOnDate, remarkProfileBio } from "./remark-profile-bio";

function PreviewBody({
	username,
	href,
	onDialogChange,
}: {
	username: string;
	href: string;
	onDialogChange: (open: boolean) => void;
}) {
	const { t, i18n } = useTranslation();
	const { user, isPending } = useUserByUsername(username);
	const { selected } = useProfileBadges(user);
	const { user: viewer } = useAuth();
	const { coverBgStyle } = getUserAccentStylesFromHex(user?.accentColor);
	if (!user)
		return (
			<div className="p-4 text-sm">
				<Link to={href} className="font-semibold no-underline">
					@{username}
				</Link>
				<p role="status" className="mt-1 text-muted-foreground">
					{t(
						isPending ? "ui.loading" : "components.profile.mention.unavailable",
					)}
				</p>
			</div>
		);
	return (
		<>
			<div className="relative mx-1 mt-1">
				<div
					className="aspect-[4/1] overflow-hidden rounded-[calc(var(--popover-content-radius)-0.25rem)] bg-muted"
					style={coverBgStyle}
				>
					{user.coverPath && (
						<img
							src={user.coverPath}
							alt=""
							className="size-full object-cover"
						/>
					)}
				</div>
				<Link
					to={href}
					aria-label={user.displayName || user.username}
					className="absolute start-3 top-full flex -translate-y-1/2 rounded-full focus-visible:ring-2 focus-visible:ring-ring"
				>
					<UserAvatar
						user={user}
						size="xl"
						className="rounded-full ring-4 ring-popover"
					/>
				</Link>
			</div>
			<div className="px-4 pb-4">
				<div className="flex min-h-11 items-center justify-end gap-1.5 ps-18 pt-2">
					{viewer?.userId !== user.userId && (
						<>
							<ProfileMessageButton userId={user.userId} size="icon" iconOnly />
							<ProfileFollowButton
								userId={user.userId}
								username={user.username}
								onDialogChange={onDialogChange}
								size="default"
							/>
						</>
					)}
					<ProfileQueueButton user={user} size="icon" />
				</div>
				<div className="mt-2 flex min-w-0 items-center gap-1.5">
					<Link
						to={href}
						className="min-w-0 rounded-sm underline-offset-2 hover:underline focus-visible:underline"
					>
						<strong className="block truncate">
							{user.displayName || user.username}
						</strong>
					</Link>
					<BadgeNameMarks ids={selected} compact />
				</div>
				<span className="block text-xs text-muted-foreground">
					@{user.username}
				</span>
				{user.bio && (
					<div className="mt-2 line-clamp-3 text-sm leading-5 text-foreground [overflow-wrap:anywhere]">
						<ReactMarkdown
							remarkPlugins={[
								[
									remarkProfileBio,
									{ locale: i18n.language, age: ageOnDate(user.dateOfBirth) },
								],
							]}
							allowedElements={["p", "strong", "em", "del", "br", "code"]}
							unwrapDisallowed
						>
							{user.bio}
						</ReactMarkdown>
					</div>
				)}
				<ProfileFollowStats user={user} compact />
			</div>
		</>
	);
}

// The sidebar and About me can both render mentions for the same username.
// Track the active trigger instance so only its card owns the popover.
let activeMention: string | null = null;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
const getActiveMention = () => activeMention;
const getServerMention = () => null;
function setActiveMention(id: string | null) {
	if (activeMention === id) return;
	activeMention = id;
	for (const notify of listeners) notify();
}

export function ProfileMention({
	username,
	href,
	children,
	className = "link text-[1em]",
}: {
	username: string;
	href: string;
	children?: ReactNode;
	className?: string;
}) {
	const id = useId();
	const active = useSyncExternalStore(
		subscribe,
		getActiveMention,
		getServerMention,
	);
	const open = active === id;
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const trigger = useRef<HTMLAnchorElement>(null);
	const panel = useRef<HTMLDivElement>(null);
	const touch = useRef(false);
	const confirming = useRef(false);
	useEffect(
		() => () => {
			clearTimeout(timer.current);
			if (activeMention === id) setActiveMention(null);
		},
		[id],
	);
	function change(next: boolean) {
		clearTimeout(timer.current);
		// The confirmation lives in a portal outside the hover card.
		if (confirming.current) return;
		if (next) setActiveMention(id);
		else if (activeMention === id) setActiveMention(null);
	}
	function schedule(next: boolean) {
		clearTimeout(timer.current);
		timer.current = setTimeout(
			() => {
				const focused = document.activeElement;
				if (
					next ||
					!focused?.matches(":focus-visible") ||
					(focused !== trigger.current && !panel.current?.contains(focused))
				) {
					change(next);
				}
			},
			next ? 180 : 160,
		);
	}
	return (
		<Popover open={open} onOpenChange={change}>
			<PopoverAnchor asChild>
				<Link
					ref={trigger}
					to={href}
					className={className}
					aria-haspopup="dialog"
					aria-expanded={open}
					aria-keyshortcuts="ArrowDown"
					onPointerEnter={(event) => {
						if (event.pointerType === "mouse") schedule(true);
					}}
					onPointerLeave={() => schedule(false)}
					onPointerDown={(event) => {
						touch.current = event.pointerType === "touch";
					}}
					onFocus={(event) => {
						if (!touch.current && event.currentTarget.matches(":focus-visible"))
							change(true);
					}}
					onBlur={() => schedule(false)}
					onClick={(event) => {
						if (touch.current && !event.ctrlKey && !event.metaKey && !open) {
							event.preventDefault();
							change(true);
						}
						touch.current = false;
					}}
					onKeyDown={(event) => {
						if (event.key === "Escape" || event.key === "Tab") change(false);
						if (event.key === "ArrowDown") {
							event.preventDefault();
							const enterPreview = () => {
								if (
									activeMention === id &&
									document.activeElement === trigger.current
								)
									panel.current
										?.querySelector("a")
										?.focus({ preventScroll: true });
							};
							if (open && panel.current) return enterPreview();
							change(true);
							// The panel may still be inert from a previous close animation.
							requestAnimationFrame(enterPreview);
						}
					}}
				>
					{children ?? `@${username}`}
				</Link>
			</PopoverAnchor>
			{(open || active === null) && (
				<PopoverContent
					ref={panel}
					side="top"
					align="start"
					sideOffset={7}
					collisionPadding={12}
					aria-label={`@${username}`}
					inert={!open}
					className="w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden p-0 shadow-lg"
					onKeyDown={(event) => {
						if (
							event.key !== "Tab" ||
							event.defaultPrevented ||
							event.altKey ||
							event.ctrlKey ||
							event.metaKey ||
							confirming.current
						)
							return;
						const stops = event.currentTarget.querySelectorAll(
							':is(a[href], button:enabled, [tabindex="0"])',
						);
						if (event.target !== stops[event.shiftKey ? 0 : stops.length - 1])
							return;

						// Resume the page's tab order at the mention before the popover loops.
						// Shift+Tab stops on the mention. Tab continues to the next control.
						if (event.shiftKey) event.preventDefault();
						trigger.current?.focus({ preventScroll: true });
						change(false);
					}}
					onPointerEnter={() => clearTimeout(timer.current)}
					onPointerLeave={() => schedule(false)}
					onInteractOutside={(event) => {
						if (trigger.current?.contains(event.target as Node))
							event.preventDefault();
					}}
					onOpenAutoFocus={(event) => event.preventDefault()}
					onCloseAutoFocus={(event) => event.preventDefault()}
					onEscapeKeyDown={() => {
						if (panel.current?.contains(document.activeElement))
							trigger.current?.focus({ preventScroll: true });
					}}
				>
					<PreviewBody
						username={username}
						href={href}
						onDialogChange={(shown) => {
							confirming.current = shown;
							if (!shown && !panel.current?.matches(":hover")) schedule(false);
						}}
					/>
				</PopoverContent>
			)}
		</Popover>
	);
}
