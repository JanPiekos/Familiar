import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "@/components/ui/popover";
import { useUserByUsername } from "@/hooks/user/use-user";
import { getUserAccentStylesFromHex } from "@/lib/colors";
import { useAuth } from "@/providers/auth";
import UserAvatar from "../avatar";
import { ageOnDate, remarkProfileBio } from "./remark-profile-bio";
import { ProfileFollowButton } from "../follow-button";

function PreviewBody({ username, href }: { username: string; href: string }) {
	const { t, i18n } = useTranslation();
	const { user, isPending } = useUserByUsername(username);
	const { user: viewer } = useAuth();
	const { coverBgStyle } = getUserAccentStylesFromHex(user?.accentColor);
	if (!user)
		return (
			<div className="p-4 text-sm">
				<Link to={href} className="font-semibold hover:underline">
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
						<img src={user.coverPath} alt="" className="size-full object-cover" />
					)}
				</div>
				<div className="absolute start-3 top-full flex -translate-y-1/2">
					<UserAvatar
						user={user}
						size="xl"
						className="rounded-full ring-4 ring-popover"
					/>
				</div>
			</div>
			<div className="px-4 pb-4">
				<div className="flex min-h-8 justify-end pt-3">
					{viewer?.userId !== user.userId && (
						<ProfileFollowButton size="default" />
					)}
				</div>
				<Link
					to={href}
					className="mt-2 block w-fit max-w-full rounded-sm hover:underline"
				>
					<strong className="block truncate">
						{user.displayName || user.username}
					</strong>
					<span className="block text-xs text-muted-foreground">
						@{user.username}
					</span>
				</Link>
				{user.bio && (
					<div className="mt-2 line-clamp-3 text-sm leading-5 text-foreground/80 [overflow-wrap:anywhere]">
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
			</div>
		</>
	);
}

export function ProfileMention({
	username,
	href,
}: {
	username: string;
	href: string;
}) {
	const [open, setOpen] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const trigger = useRef<HTMLAnchorElement>(null);
	const panel = useRef<HTMLDivElement>(null);
	const touch = useRef(false);
	const restoreFocus = useRef(false);
	const keyboardEntry = useRef(false);
	useEffect(() => () => clearTimeout(timer.current), []);
	function change(next: boolean) {
		clearTimeout(timer.current);
		setOpen(next);
	}
	function schedule(next: boolean) {
		clearTimeout(timer.current);
		timer.current = setTimeout(
			() => {
				if (
					next ||
					(!panel.current?.contains(document.activeElement) &&
						document.activeElement !== trigger.current)
				)
					setOpen(next);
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
					className="link text-[1em]"
					aria-haspopup="dialog"
					aria-expanded={open}
					onPointerEnter={(event) => {
						if (event.pointerType === "mouse") schedule(true);
					}}
					onPointerLeave={() => schedule(false)}
					onPointerDown={(event) => {
						touch.current = event.pointerType === "touch";
					}}
					onFocus={() => {
						if (!touch.current && !restoreFocus.current) change(true);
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
						if (event.key === "Escape") change(false);
						if (
							event.key === "ArrowDown" ||
							(open && event.key === "Tab" && !event.shiftKey)
						) {
							event.preventDefault();
							if (panel.current) panel.current.querySelector("a")?.focus();
							else {
								keyboardEntry.current = true;
								change(true);
							}
						}
					}}
				>
					@{username}
				</Link>
			</PopoverAnchor>
			<PopoverContent
				ref={panel}
				side="top"
				align="start"
				sideOffset={7}
				collisionPadding={12}
				aria-label={`@${username}`}
				className="w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden p-0 shadow-lg"
				onPointerEnter={() => clearTimeout(timer.current)}
				onPointerLeave={() => schedule(false)}
				onInteractOutside={(event) => {
					if (trigger.current?.contains(event.target as Node))
						event.preventDefault();
				}}
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					if (keyboardEntry.current) panel.current?.querySelector("a")?.focus();
					keyboardEntry.current = false;
				}}
				onEscapeKeyDown={() => {
					restoreFocus.current = true;
				}}
				onCloseAutoFocus={(event) => {
					event.preventDefault();
					if (restoreFocus.current)
						trigger.current?.focus({ preventScroll: true });
					restoreFocus.current = false;
				}}
			>
				<PreviewBody username={username} href={href} />
			</PopoverContent>
		</Popover>
	);
}
