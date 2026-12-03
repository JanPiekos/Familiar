import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/{-$locale}/_main/roadmap")({
	beforeLoad: ({ params }) => {
		throw redirect({ to: "/{-$locale}/release-notes", params, replace: true });
	},
});
