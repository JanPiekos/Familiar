import { IconRotate360Left } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconRotate360Left";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { useProfileContent } from "@/hooks/user/use-profile-content";

export type PortfolioPaginationState = ReturnType<
	typeof useProfileContent
>["pagination"];

export function PortfolioPagination({
	pagination: { isFetching, isFetchNextPageError, fetchNextPage },
}: {
	pagination: PortfolioPaginationState;
}) {
	const { t } = useTranslation();
	const endRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const end = endRef.current;
		if (
			!end ||
			isFetching ||
			isFetchNextPageError ||
			typeof IntersectionObserver === "undefined"
		)
			return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					observer.disconnect();
					void fetchNextPage({ cancelRefetch: false });
				}
			},
			{ rootMargin: `0px 0px ${document.documentElement.clientHeight}px 0px` },
		);
		observer.observe(end);
		return () => observer.disconnect();
	}, [fetchNextPage, isFetching, isFetchNextPageError]);

	return (
		<div ref={endRef} className="flex justify-center py-2">
			<Button
				variant="ghost"
				disabled={isFetching}
				onClick={() => void fetchNextPage({ cancelRefetch: false })}
			>
				<IconRotate360Left aria-hidden="true" />
				{isFetching
					? t("ui.loading")
					: isFetchNextPageError
						? t("components.portfolio.retry_loading")
						: t("components.portfolio.load_more")}
			</Button>
		</div>
	);
}
