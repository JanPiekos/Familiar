import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { MouseEvent } from "react";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { PortfolioFolderStrip } from "@/components/layout/profile/feed/folder-strip";

vi.mock("react-i18next", () => ({
	useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

let resize: ResizeObserverCallback;
beforeEach(() => {
	vi.stubGlobal(
		"ResizeObserver",
		class {
			constructor(callback: ResizeObserverCallback) {
				resize = callback;
			}
			observe() {}
			disconnect() {}
		},
	);
	vi.stubGlobal(
		"PointerEvent",
		class extends MouseEvent {
			pointerId: number;
			pointerType: string;
			constructor(type: string, options: PointerEventInit = {}) {
				super(type, options);
				this.pointerId = options.pointerId ?? 1;
				this.pointerType = options.pointerType ?? "mouse";
			}
		},
	);
	vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
		setTimeout(() => callback(0), 0),
	);
	vi.stubGlobal("cancelAnimationFrame", clearTimeout);
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	delete document.documentElement.dataset.a11yReduceMotion;
});

function setup() {
	const open = vi.fn((event: MouseEvent) => event.preventDefault());
	const { container, rerender } = render(
		<PortfolioFolderStrip>
			<div
				className="portfolio-folder-item"
				role="group"
				aria-label="Folder 1"
				tabIndex={-1}
			>
				<a href="/folder/1" onClick={open}>
					Folder 1
				</a>
				<button type="button">Manage folder</button>
			</div>
		</PortfolioFolderStrip>,
	);
	const row = container.querySelector<HTMLDivElement>(
		'[data-slot="portfolio-folder-strip"]',
	)!;
	const viewport = row.parentElement!;
	const content = row.firstElementChild as HTMLElement;
	content.style.columnGap = "16px";
	vi.spyOn(content.firstElementChild!, "getBoundingClientRect").mockReturnValue(
		{ width: 184 } as DOMRect,
	);
	const metrics = { width: 800, contentWidth: 1208 };
	Object.defineProperties(row, {
		clientWidth: { get: () => metrics.width },
		scrollWidth: { get: () => metrics.contentWidth },
	});
	row.setPointerCapture = vi.fn();
	row.releasePointerCapture = vi.fn();
	row.hasPointerCapture = () => true;
	row.scrollBy = vi.fn((options?: ScrollToOptions | number) => {
		const distance =
			typeof options === "number" ? options : (options?.left ?? 0);
		row.scrollLeft = Math.max(
			0,
			Math.min(metrics.contentWidth - metrics.width, row.scrollLeft + distance),
		);
		fireEvent.scroll(row);
	});
	act(() => resize([], {} as ResizeObserver));
	const scroll = (left: number) => {
		row.scrollLeft = left;
		fireEvent.scroll(row);
	};
	const fades = () => [
		parseFloat(viewport.style.getPropertyValue("--folder-fade-left")),
		parseFloat(viewport.style.getPropertyValue("--folder-fade-right")),
	];
	return {
		row,
		viewport,
		link: screen.getByRole("link"),
		open,
		metrics,
		scroll,
		fades,
		rerender,
	};
}

it("brings the whole folder into view for keyboard focus on either control", () => {
	const { link } = setup();
	const card = screen.getByRole("group", { name: "Folder 1" });
	const options = screen.getByRole("button", { name: "Manage folder" });
	card.scrollIntoView = vi.fn();
	fireEvent.keyDown(document, { key: "Tab" });
	link.focus();
	options.focus();
	expect(card.scrollIntoView).toHaveBeenCalledTimes(2);
	expect(card.scrollIntoView).toHaveBeenCalledWith({
		block: "nearest",
		inline: "nearest",
		behavior: "instant",
	});
	fireEvent.pointerDown(link);
	link.focus();
	expect(card.scrollIntoView).toHaveBeenCalledTimes(2);
});

it("grows each fade only as far as the hidden content and clears it at the reached edge", async () => {
	const { row, viewport, scroll, fades } = setup();
	await waitFor(() => expect(fades()).toEqual([0, 32]));
	scroll(2);
	await waitFor(() => expect(fades()).toEqual([2, 32]));
	scroll(200);
	await waitFor(() => expect(fades()).toEqual([32, 32]));
	scroll(406);
	await waitFor(() => expect(fades()).toEqual([32, 2]));
	scroll(408);
	await waitFor(() => expect(fades()).toEqual([32, 0]));
	// Browser overscroll and fractional pixels must not leave a stale fade.
	scroll(420);
	await waitFor(() => expect(fades()).toEqual([32, 0]));
	scroll(-0.5);
	await waitFor(() => expect(fades()).toEqual([0, 32]));
	scroll(-20);
	await waitFor(() => expect(fades()).toEqual([0, 32]));
	expect(viewport.style.maskImage).toBe("none");
	expect(row.style.maskImage).toBe("");
	expect(
		viewport.querySelectorAll('[data-slot="folder-edge-fade"]'),
	).toHaveLength(2);
});

it("refreshes fades when the viewport or folder content resizes", async () => {
	const { row, metrics, scroll, fades, rerender } = setup();
	await waitFor(() => expect(fades()).toEqual([0, 32]));
	metrics.width = 1208;
	act(() => resize([], {} as ResizeObserver));
	await waitFor(() => expect(fades()).toEqual([0, 0]));
	metrics.width = 390;
	act(() => resize([], {} as ResizeObserver));
	await waitFor(() => expect(fades()).toEqual([0, 32]));
	scroll(818);
	metrics.contentWidth = 184;
	scroll(0);
	rerender(
		<PortfolioFolderStrip>
			<a href="/folder/1">Folder 1</a>
		</PortfolioFolderStrip>,
	);
	act(() => resize([], {} as ResizeObserver));
	await waitFor(() => expect(fades()).toEqual([0, 0]));
	expect(row.dataset.overflow).toBe("false");
});

it("drags with a mouse, releases capture, and suppresses only the click caused by dragging", () => {
	const { row, link, open } = setup();
	fireEvent.pointerDown(link, { clientX: 500, clientY: 100, button: 0 });
	fireEvent.pointerMove(row, { clientX: 260, clientY: 102 });
	expect(row.scrollLeft).toBe(240);
	expect(row.dataset.dragging).toBe("true");
	expect(row.setPointerCapture).toHaveBeenCalledWith(1);
	fireEvent.pointerUp(row);
	expect(row.scrollLeft).toBe(240);
	expect(row.dataset.dragging).toBeUndefined();
	expect(row.releasePointerCapture).toHaveBeenCalledWith(1);
	fireEvent.click(link, { detail: 1 });
	expect(open).not.toHaveBeenCalled();
	// A small hand movement remains a regular folder click.
	fireEvent.pointerDown(link, { clientX: 300, clientY: 100, button: 0 });
	fireEvent.pointerMove(row, { clientX: 297, clientY: 102 });
	fireEvent.pointerUp(link);
	fireEvent.click(link, { detail: 1 });
	expect(open).toHaveBeenCalledTimes(1);
});

it("cleans up cancelled drags without blocking keyboard activation", () => {
	const { row, link, open } = setup();
	fireEvent.pointerDown(link, { clientX: 500, clientY: 100 });
	fireEvent.pointerMove(row, { clientX: 260, clientY: 100 });
	fireEvent.pointerCancel(row);
	expect(row.dataset.dragging).toBeUndefined();
	fireEvent.click(link, { detail: 0 });
	expect(open).toHaveBeenCalledTimes(1);
});

it("preserves native touch scrolling, vertical gestures, and secondary clicks", () => {
	const { row, link } = setup();
	for (const options of [
		{ pointerType: "touch", button: 0 },
		{ pointerType: "mouse", button: 2 },
	]) {
		fireEvent.pointerDown(link, { ...options, clientX: 500, clientY: 100 });
		expect(
			fireEvent.pointerMove(row, { ...options, clientX: 260, clientY: 100 }),
		).toBe(true);
		fireEvent.pointerUp(row, options);
	}
	fireEvent.pointerDown(link, { clientX: 500, clientY: 100 });
	fireEvent.pointerMove(row, { clientX: 490, clientY: 180 });
	fireEvent.pointerUp(row);
	expect(row.scrollLeft).toBe(0);
	expect(row.setPointerCapture).not.toHaveBeenCalled();
});

it("moves one folder per arrow click and hides each arrow at its scroll limit", async () => {
	const { row, link, scroll } = setup();
	await waitFor(() =>
		expect(
			screen.getByRole("button", { name: "Scroll folders right" }),
		).toBeDefined(),
	);
	expect(
		screen.queryByRole("button", { name: "Scroll folders left" }),
	).toBeNull();
	const next = screen.getByRole("button", { name: "Scroll folders right" });
	expect(next.getAttribute("aria-controls")).toBe(row.id);
	fireEvent.click(next);
	expect(row.scrollBy).toHaveBeenLastCalledWith({
		left: 200,
		behavior: "smooth",
	});
	await waitFor(() =>
		expect(
			screen.getByRole("button", { name: "Scroll folders left" }),
		).toBeDefined(),
	);
	expect(row.scrollLeft).toBe(200);
	fireEvent.click(screen.getByRole("button", { name: "Scroll folders left" }));
	expect(row.scrollBy).toHaveBeenLastCalledWith({
		left: -200,
		behavior: "smooth",
	});
	await waitFor(() =>
		expect(
			screen.queryByRole("button", { name: "Scroll folders left" }),
		).toBeNull(),
	);
	scroll(400);
	await waitFor(() =>
		expect(
			screen.getByRole("button", { name: "Scroll folders right" }),
		).toBeDefined(),
	);
	next.focus();
	fireEvent.click(next);
	await waitFor(() =>
		expect(
			screen.queryByRole("button", { name: "Scroll folders right" }),
		).toBeNull(),
	);
	expect(row.scrollLeft).toBe(408);
	expect(document.activeElement).toBe(link);
	expect(next.isConnected).toBe(true);
	expect((next as HTMLButtonElement).disabled).toBe(true);
	expect(next.tabIndex).toBe(-1);
	scroll(200);
	await waitFor(() =>
		expect(screen.getByRole("button", { name: "Scroll folders right" })).toBe(
			next,
		),
	);
	expect((next as HTMLButtonElement).disabled).toBe(false);
});

it("removes arrows when folders fit and respects reduced motion for arrow scrolling", async () => {
	const { row, metrics } = setup();
	await waitFor(() =>
		expect(
			screen.getByRole("button", { name: "Scroll folders right" }),
		).toBeDefined(),
	);
	document.documentElement.dataset.a11yReduceMotion = "true";
	fireEvent.click(screen.getByRole("button", { name: "Scroll folders right" }));
	expect(row.scrollBy).toHaveBeenLastCalledWith({
		left: 200,
		behavior: "instant",
	});
	metrics.width = metrics.contentWidth;
	row.scrollLeft = 0;
	act(() => resize([], {} as ResizeObserver));
	await waitFor(() =>
		expect(
			screen.queryAllByRole("button", { name: /Scroll folders/ }),
		).toHaveLength(0),
	);
});
