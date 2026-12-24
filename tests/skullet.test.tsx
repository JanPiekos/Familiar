import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RequestList } from "@/components/commissions/requests/list";
import { PortfolioContentSkeleton } from "@/components/layout/profile/feed/portfolio-skeleton";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

function serverMarkup(content: React.ReactNode) {
	return new DOMParser().parseFromString(renderToString(content), "text/html");
}

describe("Skullet placeholders", () => {
	it("keeps block and inline dimensions in the server markup", () => {
		const doc = serverMarkup(
			<>
				<Skeleton className="size-10 rounded-full" data-testid="avatar" />
				<p>
					<SkeletonText className="w-24" />
				</p>
			</>,
		);
		const avatar = doc.querySelector('[data-testid="avatar"]');
		expect(avatar?.classList.contains("rounded-full")).toBe(true);
		expect(doc.querySelector("p [skullet-bar]")).not.toBeNull();
		const bars = doc.querySelectorAll<HTMLElement>("[skullet-bar]");
		expect(bars).toHaveLength(2);
		for (const bar of bars) {
			expect(bar.style.width).toBe("100%");
			expect(bar.style.height).toBe("100%");
			expect(bar.style.borderRadius).toBe("inherit");
			expect(bar.closest('[aria-hidden="true"]')).not.toBeNull();
		}
	});

	it("renders every portfolio placeholder before any measurements", () => {
		const doc = serverMarkup(<PortfolioContentSkeleton />);
		const shapes = doc.querySelectorAll('[data-slot="skeleton"]');
		expect(shapes.length).toBeGreaterThan(0);
		expect(doc.querySelectorAll("[skullet-bar]")).toHaveLength(shapes.length);
	});

	it("fills the request grid only while waiting for the first page", () => {
		const list = (pending: boolean) =>
			serverMarkup(
				<RequestList
					requests={[]}
					isPending={pending}
					onRequestClick={() => {}}
				/>,
			);
		const pending = list(true);
		expect(pending.querySelector("tbody [skullet-bar]")).not.toBeNull();
		expect(pending.querySelector('[role="status"]')).not.toBeNull();
		expect(list(false).querySelector("[skullet-bar]")).toBeNull();
	});
});
