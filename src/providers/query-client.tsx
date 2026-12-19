import { getQueryClient } from "@/lib/query-client";
import {
	type QueryClient,
	QueryClientProvider as TanStackQueryClientProvider,
} from "@tanstack/react-query";
import type { ReactNode } from "react";

export function QueryClientProvider({
	children,
	client,
}: {
	children: ReactNode;
	client?: QueryClient;
}) {
	const queryClient = client ?? getQueryClient();
	return (
		<TanStackQueryClientProvider client={queryClient}>
			{children}
		</TanStackQueryClientProvider>
	);
}
