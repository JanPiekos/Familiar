import { createFileRoute } from "@tanstack/react-router";
import { UserSettingsPanel } from "@/components/layout/modal/profile/settings/settings-modal";

export const Route = createFileRoute("/{-$locale}/_main/settings/profile")({
	validateSearch: (search): { settings?: "profile" | "notifications" } =>
		search.settings === "profile" || search.settings === "notifications"
			? { settings: search.settings }
			: {},
	component: RouteComponent,
});

function RouteComponent() {
	const { settings } = Route.useSearch();
	return (
		<UserSettingsPanel key={settings} initialSection={settings} layout="page" />
	);
}
