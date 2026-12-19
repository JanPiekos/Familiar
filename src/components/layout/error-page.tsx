import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconArrowRight } from "@central-icons-react/round-filled-radius-3-stroke-2/IconArrowRight";
import { IconArrowRotateClockwise } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRotateClockwise";
import { IconArrowRotateClockwise as IconArrowRotateClockwiseFilled } from "@central-icons-react/round-filled-radius-3-stroke-2/IconArrowRotateClockwise";
import { IconCircleInfo } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircleInfo";
import { IconClock3OClock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconClock3OClock";
import { IconHomeCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHomeCircle";
import { IconHomeCircle as FilledIconHomeCircle } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHomeCircle";
import { IconLock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLock";
import { IconOffline } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconOffline";
import { IconPageSearch } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPageSearch";
import { IconServer } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconServer";
import { IconShieldCrossed } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShieldCrossed";
import { IconWifiNoSignal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconWifiNoSignal";
import {
	type ErrorComponentProps,
	useLocation,
	useRouter,
} from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SolidLogo } from "@/components/icons/assets/logo/logo";
import { Button } from "@/components/ui/button";
import { useSingleLineText } from "@/hooks/ui/use-single-line-text";
import { detectLocaleFromPathOrParams, localizePath } from "@/lib/i18n";
import { getPageError, type PageErrorKind } from "@/lib/page-error";
import { cn } from "@/lib/utils";

const icons = {
	not_found: IconPageSearch,
	unauthorized: IconLock,
	forbidden: IconShieldCrossed,
	rate_limit: IconClock3OClock,
	timeout: IconClock3OClock,
	unavailable: IconOffline,
	server: IconServer,
	request: IconPageSearch,
	network: IconWifiNoSignal,
	update: IconArrowRotateClockwise,
	unknown: IconServer,
} satisfies Record<PageErrorKind, typeof IconServer>;

export function ErrorPage({
	error,
	onRetry,
	onBack,
	compact = false,
	embedded = false,
	className,
}: {
	error: unknown;
	onRetry?: () => unknown;
	onBack?: () => void;
	compact?: boolean;
	/** Fit inside the app layout, which already supplies the site header. */
	embedded?: boolean;
	className?: string;
}) {
	const { i18n } = useTranslation();
	const pathname = useLocation({ select: (location) => location.pathname });
	const locale = detectLocaleFromPathOrParams({}, pathname) ?? i18n.language;
	const t = i18n.getFixedT(locale);
	const issue = getPageError(error);
	const Icon = icons[issue.kind];
	const titleId = useId();
	const heading = useRef<HTMLHeadingElement>(null);
	const { textRef: hintRef, fits: hintFits } =
		useSingleLineText<HTMLParagraphElement>();
	useEffect(() => {
		heading.current?.focus({ preventScroll: true });
	}, []);
	const home = localizePath("/", locale);
	return (
		<section
			aria-labelledby={titleId}
			className={cn(
				"mx-auto w-full max-w-5xl flex-1 px-5 py-8 text-foreground sm:px-8 sm:py-12",
				compact
					? "flex min-h-80 flex-col"
					: embedded
						? "flex min-h-0 flex-col"
						: "grid min-h-dvh grid-cols-1 grid-rows-[minmax(4rem,1fr)_auto_minmax(4rem,1fr)]",
				className,
			)}
		>
			{!compact && !embedded && (
				<a
					href={home}
					aria-label="Familiar"
					className="col-start-1 row-start-1 inline-flex w-fit items-center self-start gap-2.5 rounded-full text-sm font-bold tracking-wider focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
				>
					<SolidLogo size={28} className="text-primary" aria-hidden="true" />
					FAMILIAR
				</a>
			)}
			<div
				className={cn(
					"mx-auto flex w-full max-w-lg flex-col items-center justify-center text-center",
					compact || embedded ? "flex-1" : "col-start-1 row-start-2",
				)}
			>
				<div className="mb-5 flex size-20 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
					<Icon aria-hidden="true" className="size-8 stroke-[1.5]" />
				</div>
				<p className="mb-3 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
					{issue.status
						? t("error_pages.status", { status: issue.status })
						: t(errorCategory(issue.kind))}
				</p>
				<h1
					id={titleId}
					ref={heading}
					tabIndex={-1}
					className={cn(
						"text-balance font-semibold tracking-tight outline-none",
						compact ? "text-2xl" : "text-3xl sm:text-4xl",
					)}
				>
					{t(`error_pages.${issue.kind}.title`)}
				</h1>
				<p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-muted-foreground">
					{t(`error_pages.${issue.kind}.description`)}
				</p>
				<ErrorActions issue={issue} locale={locale} onRetry={onRetry} />
				<div
					className={cn(
						"icon-row-4 mt-7 flex w-full gap-3 border bg-secondary/30 p-4 text-left text-sm leading-relaxed",
						hintFits ? "rounded-full" : "rounded-2xl",
					)}
				>
					<IconCircleInfo
						aria-hidden="true"
						className="size-4 shrink-0 text-muted-foreground"
					/>
					<p
						ref={hintRef}
						className="min-w-0 text-sm leading-relaxed wrap-break-word text-muted-foreground"
					>
						{t(`error_pages.${issue.kind}.hint`)}
					</p>
				</div>
				{onBack && (
					<Button
						type="button"
						variant="ghost"
						size="xl"
						className="mt-4"
						onClick={onBack}
					>
						<IconArrowLeft aria-hidden="true" />
						{t("error_pages.back")}
					</Button>
				)}
			</div>
		</section>
	);
}

export function RouteErrorPage({ error, reset }: ErrorComponentProps) {
	const router = useRouter();
	return (
		<ErrorPage
			error={error}
			onRetry={async () => {
				await router.invalidate();
				reset?.();
			}}
			onBack={
				router.history.canGoBack() ? () => router.history.back() : undefined
			}
		/>
	);
}

function errorCategory(kind: ReturnType<typeof getPageError>["kind"]) {
	if (kind === "network") return "error_pages.connection";
	if (kind === "update") return "error_pages.page_update";
	return "error_pages.unexpected";
}

function ErrorActions({
	issue,
	locale,
	onRetry,
}: {
	issue: ReturnType<typeof getPageError>;
	locale: string;
	onRetry?: () => unknown;
}) {
	const { i18n } = useTranslation();
	const t = i18n.getFixedT(locale);
	const [retrying, setRetrying] = useState(false);
	const reload = () => window.location.reload();
	const retry = async () => {
		if (retrying) return;
		setRetrying(true);
		try {
			await (issue.kind === "update" ? reload() : onRetry?.());
		} catch {
			// Keep the explanation visible if the service is still unavailable.
		} finally {
			setRetrying(false);
		}
	};
	const secondaryHome = issue.retryable || issue.kind === "unauthorized";
	const HomeIcon = secondaryHome ? IconHomeCircle : FilledIconHomeCircle;
	const home = localizePath("/", locale);
	const retryLabel = retrying
		? "error_pages.retrying"
		: issue.kind === "update"
			? "error_pages.reload"
			: "error_pages.retry";
	return (
		<div className="mt-7 flex w-full flex-col items-stretch justify-center gap-2 sm:w-auto sm:flex-row">
			{issue.kind === "unauthorized" ? (
				<Button asChild size="2xl">
					<a href={localizePath("/auth/login", locale)}>
						{t("error_pages.sign_in")}
						<IconArrowRight aria-hidden="true" />
					</a>
				</Button>
			) : issue.retryable && (onRetry || issue.kind === "update") ? (
				<Button type="button" size="2xl" disabled={retrying} onClick={retry}>
					<IconArrowRotateClockwiseFilled
						aria-hidden="true"
						className={cn(
							retrying && "animate-spin motion-reduce:animate-none",
						)}
					/>
					{t(retryLabel)}
				</Button>
			) : null}
			<Button
				asChild
				size="2xl"
				variant={secondaryHome ? "outline" : "default"}
			>
				<a href={home}>
					<HomeIcon aria-hidden="true" />
					{t("error_pages.home")}
				</a>
			</Button>
		</div>
	);
}

export function RouteNotFoundPage() {
	return <NotFoundPage />;
}

export function EmbeddedRouteNotFoundPage() {
	return <NotFoundPage embedded />;
}

function NotFoundPage({ embedded = false }: { embedded?: boolean }) {
	const router = useRouter();
	return (
		<ErrorPage
			error={{ status: 404 }}
			embedded={embedded}
			onBack={
				router.history.canGoBack() ? () => router.history.back() : undefined
			}
		/>
	);
}
