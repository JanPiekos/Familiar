import { IconChecklist as FilledIconChecklist } from "@central-icons-react/round-filled-radius-3-stroke-2/IconChecklist";
import { IconSettingsGear5 as FilledIconSettingsGear5 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconSettingsGear5";
import { Link, useLocation } from "@tanstack/react-router";
import { IconFileText as FilledIconFileText } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFileText";
import { IconNewspaper5 as FilledIconNewspaper5 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconNewspaper5";
import { IconNewspaper5 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconNewspaper5";
import { IconChecklist } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChecklist";
import { IconFileText } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFileText";
import { IconHomeCircle as FilledIconHomeCircle } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHomeCircle";
import { IconHomeCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHomeCircle";
import { IconSettingsGear5 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSettingsGear5";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { localizePath, stripLocaleFromPathname } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type NavigationItem = { path: string; label: string; icon: ReactNode };

export function SiteNavigationLinks({
	layout = "menu",
	includeDashboard = false,
	includeRequests = false,
	onNavigate,
}: {
	layout?: "header" | "menu";
	includeDashboard?: boolean;
	includeRequests?: boolean;
	onNavigate?: () => void;
}) {
	const { t, i18n } = useTranslation();
	const location = useLocation();
	const pathname = stripLocaleFromPathname(location.pathname);
	const isActive = (path: string) =>
		pathname === path || (path !== "/" && pathname.startsWith(`${path}/`));
	const primary: NavigationItem[] = [
		{
			path: "/",
			label: t("header.navigation.home", "Home"),
			icon: isActive("/") ? (
				<FilledIconHomeCircle aria-hidden="true" />
			) : (
				<IconHomeCircle aria-hidden="true" />
			),
		},
		{
			path: "/release-notes",
			label: t("footer.links.release-notes"),
			icon: isActive("/release-notes") ? (
				<FilledIconNewspaper5 aria-hidden="true" />
			) : (
				<IconNewspaper5 aria-hidden="true" />
			),
		},
	];
	if (includeRequests)
		primary.push({
			path: "/my-requests",
			label: t("ui.requests", "Requests"),
			icon: isActive("/my-requests") ? <FilledIconChecklist aria-hidden="true" /> : <IconChecklist aria-hidden="true" />,
		});
	const dashboard: NavigationItem[] = [
		{
			path: "/dashboard/commissions_requests",
			label: t("ui.commissions_requests", "Commissions Requests"),
			icon: isActive("/dashboard/commissions_requests") ? <FilledIconChecklist aria-hidden="true" /> : <IconChecklist aria-hidden="true" />,
		},
		{
			path: "/dashboard/services",
			label: t("ui.services", "Services"),
			icon: isActive("/dashboard/services") ? <FilledIconSettingsGear5 aria-hidden="true" /> : <IconSettingsGear5 aria-hidden="true" />,
		},
		{
			path: "/dashboard/forms_templates",
			label: t("ui.forms", "Forms"),
			icon: isActive("/dashboard/forms_templates") ? <FilledIconFileText aria-hidden="true" /> : <IconFileText aria-hidden="true" />,
		},
	];
	const renderLinks = (items: NavigationItem[]) =>
		items.map((item) => (
			<Button
				key={item.path}
				asChild
				size="xl"
				variant={
					isActive(item.path)
						? layout === "header"
							? "default"
							: "secondary"
						: "ghost"
				}
				className={cn(
					"justify-start",
					layout === "menu" && "w-full gap-3 rounded-xl px-3",
				)}
			>
				<Link
					to={localizePath(item.path, i18n.language)}
					activeOptions={{ exact: item.path === "/" }}
					preload={false}
					aria-current={isActive(item.path) ? "page" : undefined}
					onClick={onNavigate}
				>
					<span aria-hidden="true" className="inline-flex shrink-0">
						{item.icon}
					</span>
					<span>{item.label}</span>
				</Link>
			</Button>
		));
	return (
		<>
			{renderLinks(primary)}
			{includeDashboard && (
				<>
					<Separator className="my-2" />
					<p className="px-3 py-1 text-xs font-medium text-muted-foreground">
						{t("header.artist-dashboard", "Dashboard")}
					</p>
					{renderLinks(dashboard)}
				</>
			)}
		</>
	);
}
