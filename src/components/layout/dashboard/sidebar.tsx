import { IconFileText as FilledIconFileText } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFileText";
import { IconSuitcaseWork as FilledIconSuitcaseWork } from "@central-icons-react/round-filled-radius-3-stroke-2/IconSuitcaseWork";
import { IconInboxChecked as FilledIconInboxChecked } from "@central-icons-react/round-filled-radius-3-stroke-2/IconInboxChecked";
import { IconLayoutDashboard as FilledIconLayoutDashboard } from "@central-icons-react/round-filled-radius-3-stroke-2/IconLayoutDashboard";
import { DragScroll } from "@/components/ui/drag-scroll";
import { Link, useLocation } from "@tanstack/react-router";
import { IconFileText } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFileText";
import { IconImages2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages2";
import { IconInboxChecked } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconInboxChecked";
import { IconLayoutDashboard } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLayoutDashboard";
import { IconSettingsGear5 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSettingsGear5";
import { IconSuitcaseWork } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSuitcaseWork";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { localizePath, stripLocaleFromPathname } from "@/lib/i18n";
import { useAuth } from "@/providers/auth";
import type { TUserResponse } from "@/types/user";
import { TRoles } from "@/types/user/roles";

export function DashboardSidebar() {
	const { user } = useAuth();
	const { pathname } = useLocation();
	return <DashboardNavigation user={user} pathname={pathname} />;
}

export function DashboardNavigation({
	user,
	pathname,
}: {
	user: TUserResponse | null;
	pathname: string;
}) {
	const { t, i18n } = useTranslation();
	const path = stripLocaleFromPathname(pathname).replace(/\/$/, "");
	const links = [
		{
			path: "/dashboard",
			label: t("dashboard_workspace.overview"),
			icon: path === "/dashboard" ? FilledIconLayoutDashboard : IconLayoutDashboard,
		},
		...(user?.roles.includes(TRoles.Artist)
			? [
					{
						path: "/dashboard/commissions_requests",
						label: t("ui.commissions_requests"),
						icon: path === "/dashboard/commissions_requests" ? FilledIconInboxChecked : IconInboxChecked,
					},
					{
						path: "/dashboard/services",
						label: t("ui.services"),
						icon: path === "/dashboard/services" ? FilledIconSuitcaseWork : IconSuitcaseWork,
					},
					{
						path: "/dashboard/forms_templates",
						label: t("ui.forms"),
						icon: path === "/dashboard/forms_templates" ? FilledIconFileText : IconFileText,
					},
				]
			: []),
	];
	return (
		<aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
			<p className="mb-3 hidden px-3 text-xs font-medium uppercase tracking-widest text-muted-foreground lg:block">
				{t("dashboard_workspace.workspace")}
			</p>
			<DragScroll asChild>
				<nav
					aria-label={t("dashboard_workspace.navigation")}
					className="flex gap-1 overflow-x-auto rounded-3xl border bg-surface p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col"
				>
					{links.map(({ path: to, label, icon: Icon }) => (
						<Button
							asChild
							key={to}
							variant={path === to ? "default" : "ghost"}
							size="xl"
							className="h-10 shrink-0 justify-start rounded-2xl lg:w-full"
						>
							<Link
								to={localizePath(to, i18n.language)}
								aria-current={path === to ? "page" : undefined}
							>
								<Icon aria-hidden="true" />
								{label}
							</Link>
						</Button>
					))}
				</nav>
			</DragScroll>
			<nav
				aria-label={t("dashboard_workspace.account")}
				className="mt-4 hidden flex-col gap-1 p-2 lg:flex"
			>
				{user?.username && (
					<Button
						asChild
						variant="ghost"
						size="xl"
						className="justify-start rounded-2xl"
					>
						<Link to={localizePath(`/user/${user.username}`, i18n.language)}>
							<IconImages2 aria-hidden="true" />
							{t("ui.portfolio")}
						</Link>
					</Button>
				)}
				<Button
					asChild
					variant="ghost"
					size="xl"
					className="justify-start rounded-2xl"
				>
					<Link to={localizePath("/settings/profile", i18n.language)}>
						<IconSettingsGear5 aria-hidden="true" />
						{t("dashboard_workspace.settings")}
					</Link>
				</Button>
			</nav>
		</aside>
	);
}
