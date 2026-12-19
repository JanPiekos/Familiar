import { IconEyeOpen } from "@central-icons-react/round-filled-radius-3-stroke-2/IconEyeOpen";
import { IconEyeSlash } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeSlash";
import { IconShieldCrossed } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShieldCrossed";
import type { ReactNode } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ContentWarningVariant = "default" | "compact" | "folder";

interface ContentWarningOverlayProps {
	children: ReactNode;
	warnings?: readonly string[] | null;
	className?: string;
	defaultRevealed?: boolean;
	revealed?: boolean;
	onRevealedChange?: (revealed: boolean) => void;
	showHideButton?: boolean;
	hideButtonClassName?: string;
	variant?: ContentWarningVariant;
	hasMedia?: boolean;
	onOverlayClick?: () => void;
}

function formatWarning(warning: string) {
	return warning
		.replace(/[_-]+/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.replace(/\b\w/g, (character) => character.toUpperCase());
}

interface WarningLabelsProps {
	warnings?: readonly string[];
	additionalCount?: number;
	variant?: ContentWarningVariant;
}

// TODO: if post will have more than 3 warnings, show 2 and +N

function WarningLabels({
	warnings,
	additionalCount = 0,
	variant = "default",
}: WarningLabelsProps) {
	if (!warnings?.length) {
		return null;
	}

	const isCompact = variant === "compact";
	const isFolder = variant === "folder";

	return (
		<div
			className={cn(
				"flex max-w-full flex-wrap justify-center",
				isFolder ? "mt-1 gap-0.5" : isCompact ? "mt-2 gap-1" : "mt-4 gap-2",
			)}
		>
			{warnings.map((warning) => (
				<span
					key={warning}
					className={cn(
						"max-w-full truncate rounded-full bg-white/10 font-medium text-white/90 ring-1 ring-white/15",
						isFolder
							? "max-w-28 px-1.5 py-px text-[9px] leading-3"
							: isCompact
								? "px-2 py-0.5 text-[11px]"
								: "px-3 py-1 text-xs",
					)}
				>
					{formatWarning(warning)}
				</span>
			))}

			{additionalCount > 0 ? (
				<span
					className={cn(
						"rounded-full bg-white/10 font-medium text-white/90 ring-1 ring-white/15",
						isFolder
							? "px-1.5 py-px text-[9px] leading-3"
							: "px-2 py-0.5 text-[11px]",
					)}
				>
					+{additionalCount}
				</span>
			) : null}
		</div>
	);
}

export function ContentWarningOverlay({
	children,
	warnings,
	className,
	defaultRevealed = false,
	revealed: controlledRevealed,
	onRevealedChange,
	showHideButton = true,
	hideButtonClassName,
	variant = "default",
	hasMedia = true,
	onOverlayClick,
}: ContentWarningOverlayProps) {
	const { t } = useTranslation();
	const { isRevealed, setRevealed } = useWarningVisibility(
		warnings,
		defaultRevealed,
		controlledRevealed,
		onRevealedChange,
	);
	const isSmall = variant !== "default";

	if (!warnings?.length) {
		return (
			<div className={cn("relative isolate overflow-hidden", className)}>
				{children}
			</div>
		);
	}

	return (
		<div className={cn("relative isolate overflow-hidden", className)}>
			<div
				aria-hidden={!isRevealed}
				inert={!isRevealed || undefined}
				className={cn(
					"size-full transition-[filter,transform] duration-200",
					!isRevealed && "pointer-events-none select-none",
					!isRevealed &&
						(hasMedia
							? "scale-110 transform-gpu blur-lg brightness-50"
							: "opacity-0"),
				)}
			>
				{children}
			</div>
			{!isRevealed && (
				<WarningCover
					{...{ warnings, variant, hasMedia, onOverlayClick, setRevealed }}
				/>
			)}

			{isRevealed && showHideButton ? (
				<Button
					type="button"
					variant="secondary"
					size="icon"
					aria-label={t(
						"components.portfolio.content_warning.hide",
						"Hide sensitive content",
					)}
					className={cn(
						"absolute right-2 top-2 z-30 rounded-full border-0",
						"bg-black/55 text-white backdrop-blur-md",
						"hover:bg-black/70 hover:text-white",
						isSmall && "size-8",
						hideButtonClassName,
					)}
					onClick={(event) => {
						event.stopPropagation();
						setRevealed(false);
					}}
				>
					<IconEyeSlash
						aria-hidden="true"
						className={cn(isSmall && "size-4")}
					/>
				</Button>
			) : null}
		</div>
	);
}

function useWarningVisibility(
	warnings: ContentWarningOverlayProps["warnings"],
	defaultRevealed: boolean,
	controlledRevealed: boolean | undefined,
	onRevealedChange: ContentWarningOverlayProps["onRevealedChange"],
) {
	const warningKey = JSON.stringify(warnings ?? []);
	const [internal, setInternal] = useState({
		key: warningKey,
		revealed: defaultRevealed,
	});

	const isRevealed =
		controlledRevealed ??
		(internal.key === warningKey ? internal.revealed : defaultRevealed);

	const setRevealed = (nextRevealed: boolean) => {
		if (controlledRevealed === undefined) {
			setInternal({ key: warningKey, revealed: nextRevealed });
		}

		onRevealedChange?.(nextRevealed);
	};
	return { isRevealed, setRevealed };
}

type WarningCoverProps = {
	warnings: readonly string[];
	variant: ContentWarningVariant;
	hasMedia: boolean;
	onOverlayClick?: () => void;
	setRevealed: (visible: boolean) => void;
};

function WarningCover({
	warnings,
	variant,
	hasMedia,
	onOverlayClick,
	setRevealed,
}: WarningCoverProps) {
	const { t } = useTranslation();
	const isFolder = variant === "folder";
	const warningBackdropClassName = !hasMedia
		? "bg-neutral-900"
		: isFolder
			? "bg-black/45"
			: "bg-black/45 backdrop-blur-lg";
	if (variant === "default")
		return (
			<section
				onKeyDown={(event) => {
					if (event.key === "Enter" || event.key === " ")
						event.stopPropagation();
				}}
				aria-label={t(
					"components.portfolio.content_warning.title",
					"Content warning",
				)}
				className={cn(
					"absolute -inset-px z-30",
					"flex items-center justify-center",
					"p-6 text-center text-white",
					warningBackdropClassName,
				)}
				onClick={(event) => event.stopPropagation()}
			>
				<div className="flex w-full max-w-sm flex-col items-center">
					<div className="flex size-12 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
						<IconShieldCrossed aria-hidden="true" className="size-6" />
					</div>

					<h2 className="mt-4 text-lg font-semibold">
						{t(
							"components.portfolio.content_warning.sensitive_content",
							"Sensitive content",
						)}
					</h2>

					<p className="mt-1 max-w-xs text-sm leading-relaxed text-white/70">
						{t(
							"components.portfolio.content_warning.description",
							"This post contains material that some viewers may prefer not to see.",
						)}
					</p>

					<WarningLabels warnings={warnings} variant="default" />

					<Button
						type="button"
						className="mt-6 min-w-36 bg-white text-black hover:bg-white/90"
						onClick={(event) => {
							event.stopPropagation();
							setRevealed(true);
						}}
					>
						<IconEyeOpen aria-hidden="true" />
						{t("components.portfolio.content_warning.show", "Show content")}
					</Button>
				</div>
			</section>
		);

	const content = (
		<CompactWarningLabels warnings={warnings} variant={variant} />
	);
	if (onOverlayClick)
		return (
			<button
				type="button"
				aria-label={t(
					"components.portfolio.content_warning.open",
					"Open post with sensitive content",
				)}
				className={cn(
					"absolute -inset-px z-30",
					"flex cursor-pointer flex-col items-center justify-center",
					isFolder ? "p-1.5" : "p-3",
					"text-center text-white transition-colors",
					warningBackdropClassName,
					hasMedia && "hover:bg-black/50",
					"focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white",
				)}
				onClick={(event) => {
					event.stopPropagation();
					onOverlayClick();
				}}
			>
				{content}
			</button>
		);
	return (
		<section
			onKeyDown={(event) => {
				if (event.key === "Enter" || event.key === " ") event.stopPropagation();
			}}
			aria-label={t(
				"components.portfolio.content_warning.title",
				"Content warning",
			)}
			className={cn(
				"absolute -inset-px z-30",
				"flex flex-col items-center justify-center",
				isFolder ? "p-1.5" : "p-3",
				"text-center text-white",
				warningBackdropClassName,
			)}
			onClick={(event) => event.stopPropagation()}
		>
			{content}
			{!isFolder ? (
				<Button
					type="button"
					size="sm"
					className="mt-3 h-7 rounded-full bg-white px-3 text-xs text-black hover:bg-white/90"
					onClick={(event) => {
						event.stopPropagation();
						setRevealed(true);
					}}
				>
					<IconEyeOpen aria-hidden="true" className="size-3.5" />
					{t("components.portfolio.content_warning.show", "Show")}
				</Button>
			) : null}
		</section>
	);
}

function CompactWarningLabels({
	variant,
	warnings,
}: Pick<WarningCoverProps, "variant" | "warnings">) {
	const { t } = useTranslation();
	const isFolder = variant === "folder";
	const displayedWarnings = warnings.slice(0, 2);
	const additionalWarningCount = warnings.length - displayedWarnings.length;
	return (
		<>
			<div
				className={cn(
					"flex items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15",
					isFolder ? "size-6" : "size-8",
				)}
			>
				<IconEyeSlash
					aria-hidden="true"
					className={isFolder ? "size-3" : "size-4"}
				/>
			</div>

			<p
				className={cn(
					"font-semibold leading-tight",
					isFolder ? "mt-1 text-[11px]" : "mt-2 text-sm",
				)}
			>
				{t(
					"components.portfolio.content_warning.sensitive_content",
					"Sensitive content",
				)}
			</p>

			{!isFolder ? (
				<WarningLabels
					warnings={displayedWarnings}
					additionalCount={additionalWarningCount}
					variant={variant}
				/>
			) : null}
		</>
	);
}
