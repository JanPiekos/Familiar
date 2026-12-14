import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { Surface } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { IconArrowUpRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowUpRight";
import { IconFileText } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFileText";
import { IconImages2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconImages2";
import { IconInboxChecked } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconInboxChecked";
import { IconSettingsGear5 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSettingsGear5";
import { IconSuitcaseWork } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSuitcaseWork";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { localizePath } from "@/lib/i18n";
import { useAuth } from "@/providers/auth";
import type { TUserResponse } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import UserAvatar from "../profile/avatar";

export function DashboardOverview() {
	const { user } = useAuth();
	if (!user) return null;
	return <DashboardOverviewContent user={user} />;
}

export function DashboardOverviewContent({ user }: { user: TUserResponse }) {
	const { t, i18n } = useTranslation();
	const creator = user.roles.includes(TRoles.Artist);
	const cards = creator
		? [
				{
					title: t("ui.commissions_requests"),
					description: t("dashboard_workspace.requests_description"),
					path: "/dashboard/commissions_requests",
					icon: IconInboxChecked,
				},
				{
					title: t("ui.services"),
					description: t("dashboard_workspace.services_description"),
					path: "/dashboard/services",
					icon: IconSuitcaseWork,
				},
				{
					title: t("ui.forms"),
					description: t("dashboard_workspace.forms_description"),
					path: "/dashboard/forms_templates",
					icon: IconFileText,
				},
			]
		: [
				{
					title: t("dashboard_workspace.settings"),
					description: t("dashboard_workspace.settings_description"),
					path: "/settings/profile",
					icon: IconSettingsGear5,
				},
			];
	return (
		<main className="space-y-7">
			<section className="space-y-1">
				<h1 className="break-words text-2xl font-semibold tracking-tight text-foreground [overflow-wrap:anywhere]">
					{t("dashboard_workspace.welcome", {
						name: user.displayName || user.username,
					})}
				</h1>
				<p className="max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground">
					{t("dashboard_workspace.description")}
				</p>
			</section>
			<Surface
				variant="secondary"
				className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] bg-muted/60 p-4 sm:p-5"
			>
				<div className="flex min-w-0 items-center gap-4">
					<UserAvatar user={user} size="xl" />
					<div className="min-w-0">
						<h2 className="break-words text-lg font-semibold text-foreground [overflow-wrap:anywhere]">
							{user.displayName || user.username}
						</h2>
						<p className="text-sm text-muted-foreground">@{user.username}</p>
					</div>
				</div>
				<div className="flex flex-wrap gap-2">
					{user.username && (
						<Button asChild size="xl">
							<Link
								to={localizePath(`/user/${user.username}`, i18n.language)}
							>
								<IconImages2 aria-hidden="true" />
								{t("dashboard_workspace.open_portfolio")}
							</Link>
						</Button>
					)}
					<Button asChild variant="outline" size="xl">
						<Link to={localizePath("/settings/profile", i18n.language)}>
							<IconPencil aria-hidden="true" />
							{t("dashboard_workspace.edit_profile")}
						</Link>
					</Button>
				</div>
			</Surface>
			<section className="space-y-3">
				<h2 className="text-lg font-semibold text-foreground">
					{t(
						creator
							? "dashboard_workspace.manage_work"
							: "dashboard_workspace.account",
					)}
				</h2>
				<div className="workspace-navigation grid gap-1">
					{cards.map(({ title, description, path, icon: Icon }) => (
						<Link
							key={path}
							to={localizePath(path, i18n.language)}
							className="group grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-(--workspace-nav-item-radius) px-3 py-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							<div className="flex size-10 items-center justify-center rounded-full bg-muted">
								<Icon aria-hidden="true" className="size-5 text-foreground" />
							</div>
							<div>
								<h3 className="font-semibold text-foreground">{title}</h3>
								<p className="mt-0.5 text-sm leading-5 text-muted-foreground">
									{description}
								</p>
							</div>
							<IconArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
						</Link>
					))}
				</div>
			</section>
		</main>
	);
}
