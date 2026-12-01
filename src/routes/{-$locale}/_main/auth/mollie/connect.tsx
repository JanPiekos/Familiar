import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/{-$locale}/_main/auth/mollie/connect")({
	component: RouteComponent,
});

function RouteComponent() {
	return <div>Hello "/_main/auth/mollie/connect"!</div>;
}
