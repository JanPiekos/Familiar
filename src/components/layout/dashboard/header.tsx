import type { ReactNode } from "react";

export function DashboardHeader({
	title,
	actions,
}: {
	title: string;
	actions?: ReactNode;
}) {
	return (
		<header className="flex min-h-11 flex-wrap items-center justify-between gap-3">
			<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
			{actions && (
				<div className="flex flex-wrap items-center gap-2">{actions}</div>
			)}
		</header>
	);
}
