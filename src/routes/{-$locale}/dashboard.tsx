import { IconLayoutDashboard } from "@central-icons-react/round-filled-radius-3-stroke-2/IconLayoutDashboard";
import { IconEnter } from "@central-icons-react/round-filled-radius-3-stroke-2/IconEnter";
import { Surface } from "@heroui/react";
import {
	createFileRoute,
	Link,
	Outlet,
	useLocation,
} from "@tanstack/react-router";
import { IconLock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLock";
import { useTranslation } from "react-i18next";
import Header from "@/components/layout/header";
import { DashboardSidebar } from "@/components/layout/dashboard/sidebar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
	detectLocaleFromPathOrParams,
	localizePath,
	setSSRLanguage,
	stripLocaleFromPathname,
} from "@/lib/i18n";
import { useAuth } from "@/providers/auth";
import { TRoles } from "@/types/user/roles";

export const Route = createFileRoute("/{-$locale}/dashboard")({
	beforeLoad: async ({ params, location }) => {
		await setSSRLanguage(
			detectLocaleFromPathOrParams(params, location.pathname),
		);
	},
	component: DashboardLayout,
});

export function DashboardLayout() {
	const { user, isPending } = useAuth();
	const { t, i18n } = useTranslation();
	const path = stripLocaleFromPathname(useLocation().pathname).replace(
		/\/$/,
		"",
	);
	const overview = path === "/dashboard";
	const allowed = overview || user?.roles.includes(TRoles.Artist);
	return (
		<div className="mobile-dock-layout dashboard-page flex min-h-dvh w-full flex-col">
			<Header />
			{isPending ? (
				<div
					role="status"
					aria-label={t("dashboard_workspace.loading")}
					className="dashboard-grid grid gap-4 px-4 py-4"
				>
					<Skeleton className="h-48 rounded-3xl" />
					<div className="space-y-4">
						<Skeleton className="h-60 rounded-3xl" />
						<Skeleton className="h-40 rounded-3xl" />
					</div>
				</div>
			) : !user ? (
				<Surface className="m-auto w-[calc(100%-2rem)] max-w-md space-y-4 rounded-3xl border p-8 text-center">
					<IconLock
						aria-hidden="true"
						className="mx-auto size-8 text-muted-foreground"
					/>
					<h1 className="text-2xl font-semibold">
						{t("dashboard_workspace.sign_in_title")}
					</h1>
					<p className="text-sm leading-relaxed text-muted-foreground">
						{t("dashboard_workspace.sign_in_description")}
					</p>
					<Button asChild size="2xl">
						<Link to={localizePath("/auth/login", i18n.language)}>
							<IconEnter aria-hidden="true" />
							{t("auth.login.cta")}
						</Link>
					</Button>
				</Surface>
			) : (
				<div className="dashboard-grid grid min-w-0 flex-1 content-start items-start gap-6 px-4 py-4 lg:py-5">
					<DashboardSidebar />
					<div className="mb-6 min-w-0">
						{allowed ? (
							<Outlet />
						) : (
							<Surface className="space-y-4 p-8 text-center">
								<IconLock
									aria-hidden="true"
									className="mx-auto size-8 text-muted-foreground"
								/>
								<h1 className="text-xl font-semibold">
									{t("dashboard_workspace.creator_only")}
								</h1>
								<p className="text-sm text-muted-foreground">
									{t("dashboard_workspace.creator_only_description")}
								</p>
								<Button asChild size="xl">
									<Link to={localizePath("/dashboard", i18n.language)}>
										<IconLayoutDashboard aria-hidden="true" />
										{t("dashboard_workspace.overview")}
									</Link>
								</Button>
							</Surface>
						)}
					</div>
				</div>
			)}
		</div>
	);
}
