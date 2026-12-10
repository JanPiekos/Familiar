import { createFileRoute } from "@tanstack/react-router";
import { UserSettingsPanel } from "@/components/layout/modal/profile/settings/settings-modal";

export const Route = createFileRoute("/{-$locale}/_main/settings/profile")({
	component: RouteComponent,
});

function RouteComponent() {
	return <UserSettingsPanel layout="page" />;
}
