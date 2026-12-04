import { Link } from "@tanstack/react-router";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { TUserProfile } from "@/types/user";

interface ProfileBioProps {
	user: TUserProfile;
	previewAction?: ReactNode;
	className?: string;
}

export function ProfileBio({
	user,
	previewAction,
	className,
}: ProfileBioProps) {
	const previewRef = useRef<HTMLDivElement>(null);
	const actionRef = useRef<HTMLSpanElement>(null);
	const hasPreview = Boolean(previewAction);
	useLayoutEffect(() => {
		const preview = previewRef.current;
		const action = actionRef.current;
		if (!preview || !action) return;

		const alignAction = () => {
			const bounds = preview.getBoundingClientRect();
			const secondLine = bounds.top + bounds.height / 2;
			const rtl = getComputedStyle(preview).direction === "rtl";
			// The float reserves the end of line two even when its contents move.
			const gap = parseFloat(getComputedStyle(action).paddingInlineStart);
			let usedWidth = -gap;
			const range = document.createRange();
			const walker = document.createTreeWalker(preview, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
				acceptNode(node) {
					if (node === action) return NodeFilter.FILTER_REJECT;
					return node.nodeType === Node.TEXT_NODE || node instanceof HTMLImageElement
						? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
				},
			});
			for (let node = walker.nextNode(); node; node = walker.nextNode()) {
				range.selectNode(node);
				for (const rect of range.getClientRects()) {
					if (!rect.width || !rect.height) continue;
					const center = (rect.top + rect.bottom) / 2;
					if (center >= bounds.bottom) {
						action.style.insetInlineEnd = "0px";
						return;
					}
					if (center >= secondLine) {
						usedWidth = Math.max(usedWidth, rtl ? bounds.right - rect.left : rect.right - bounds.left);
					}
				}
			}
			action.style.insetInlineEnd = `${Math.max(0, bounds.width - action.offsetWidth - usedWidth)}px`;
		};

		alignAction();
		const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(alignAction);
		observer?.observe(preview);
		observer?.observe(action);
		document.fonts?.addEventListener("loadingdone", alignAction);
		preview.addEventListener("load", alignAction, true);
		return () => {
			observer?.disconnect();
			document.fonts?.removeEventListener("loadingdone", alignAction);
			preview.removeEventListener("load", alignAction, true);
		};
	}, [hasPreview, user.bio]);

	if (!user.bio?.trim()) return previewAction ?? null;

	return (
		<div
			ref={hasPreview ? previewRef : undefined}
			className={cn(
				"text-sm whitespace-pre-wrap prose-p:m-0 prose prose-sm dark:prose-invert max-w-none",
				previewAction && "min-h-[2lh] line-clamp-2 leading-5 [overflow-wrap:anywhere] [&_*]:[text-box-trim:none]",
				className,
			)}
		>
			{previewAction && (
				// Only the second line wraps around the action. Its width follows the translated label.
				<span ref={actionRef} className="relative float-end flex h-[2lh] items-end ps-1.5 [shape-outside:inset(50%_0_0)]">
					{previewAction}
				</span>
			)}
			<ReactMarkdown
				remarkPlugins={[remarkGfm, remarkBreaks]}
				components={{
					a: ({ href, children }) => {
						if (!href) return <span>{children}</span>;

						return (
							<TooltipProvider>
								<Tooltip>
									<TooltipTrigger asChild>
										<Link
											to={href}
											target="_blank"
											rel="noopener noreferrer"
											className="link font-medium"
										>
											{children}
										</Link>
									</TooltipTrigger>
									<TooltipContent>
										<p className="max-w-xs break-all">{href}</p>
									</TooltipContent>
								</Tooltip>
							</TooltipProvider>
						);
					},
				}}
			>
				{user.bio}
			</ReactMarkdown>
		</div>
	);
}
