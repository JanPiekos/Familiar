import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { createInstance } from "i18next";
import { IconTag } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTag";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	FilterBar,
	type FilterGroup,
	type ManagedFilterValue,
} from "@/components/layout/filter-bar";
import en from "@/i18n/en";
import pl from "@/i18n/pl";

vi.mock("@/hooks/ui/use-mobile", () => ({ useIsMobile: () => false }));
const change = vi.fn();
const rows = [{ tags: ["horror"] }];
const groups: FilterGroup<(typeof rows)[number]>[] = [
	{
		id: "date",
		label: "Date",
		type: "date",
		icon: IconTag,
		getItemValue: () => new Date(2026, 1, 13),
	},
	{
		id: "liked",
		label: "Liked",
		type: "boolean",
		icon: IconTag,
		getItemValue: () => false,
	},
	{
		id: "tags",
		label: "Tags",
		type: "multiselect",
		icon: IconTag,
		getItemValue: (row) => row.tags,
		options: [
			{ id: "horror", label: "Horror" },
			{ id: "fantasy", label: "Fantasy" },
		],
	},
];
beforeEach(() => {
	change.mockReset();
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
	vi.unstubAllGlobals();
});
function Controls() {
	const [values, setValues] = useState<Record<string, ManagedFilterValue>>({
		tags: { value: ["horror"], operator: "include" },
	});
	return (
		<FilterBar
			data={rows}
			groups={groups}
			values={values}
			onFilterChange={(id, value, operator) => {
				change(id, value, operator);
				setValues((current) => ({ ...current, [id]: { value, operator } }));
			}}
			searchPlaceholder="Search portfolio"
		/>
	);
}
async function app(locale: string) {
	const i18n = createInstance();
	await i18n.init({
		lng: locale,
		fallbackLng: "en",
		resources: { en: { translation: en }, pl: { translation: pl } },
		interpolation: { escapeValue: false },
	});
	render(
		<I18nextProvider i18n={i18n}>
			<Controls />
		</I18nextProvider>,
	);
	return i18n;
}
describe("filter control translations", () => {
	it("keeps the next month available for unrestricted dates", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(2026, 11, 31, 12));
		await app("en");
		fireEvent.click(screen.getByRole("button", { name: "Filter" }));
		fireEvent.click(await screen.findByRole("option", { name: "Date" }));
		const months = await screen.findAllByRole("grid");
		expect(months.map((month) => month.getAttribute("aria-label"))).toEqual([
			"December 2026",
			"January 2027",
		]);
	});

	it.each([
		["en", "Filter", "Back"],
		["pl", "Filtr", "Wstecz"],
	])("keeps the date selection when returning to the %s filter menu", async (locale, filter, back) => {
		await app(locale);
		fireEvent.click(screen.getByRole("button", { name: filter }));
		fireEvent.click(await screen.findByRole("option", { name: "Date" }));
		const calendars = await screen.findAllByRole("grid");
		expect(calendars).toHaveLength(2);
		const button = screen.getByRole("button", { name: back });
		expect(button.textContent).toBe("");
		fireEvent.click(within(calendars[0]).getByText("13"));
		expect(change).toHaveBeenLastCalledWith(
			"date",
			expect.objectContaining({ from: expect.any(Date) }),
			"is",
		);
		fireEvent.click(button);
		expect(await screen.findByRole("option", { name: "Date" })).toBeTruthy();
		expect(screen.queryByRole("grid")).toBeNull();
		expect(screen.getByRole("button", { name: /^Date: / })).toBeTruthy();
	});

	it("keeps a boolean exclusive when selected from quick search or changed inline", async () => {
		await app("pl");
		expect(screen.queryByRole("button", { name: "Tags" })).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "Filtr" }));
		fireEvent.change(screen.getByPlaceholderText("Szukaj..."), {
			target: { value: "Nie" },
		});
		fireEvent.click(await screen.findByRole("option", { name: /Liked.*Nie/ }));
		expect(change).toHaveBeenLastCalledWith("liked", false, undefined);
		const group = within(await screen.findByRole("radiogroup", { name: "Liked" }));
		expect(group.getByRole("radio", { name: "Nie", checked: true })).toBeTruthy();
		fireEvent.click(group.getByRole("radio", { name: "Tak" }));
		expect(change).toHaveBeenLastCalledWith("liked", true, undefined);
		expect(screen.getByRole("button", { name: "zawiera" })).toBeTruthy();
	});

	it.each(["en", "pl"])(
		"translates and searches operator labels while preserving their API values in %s",
		async (locale) => {
			await app(locale);
			const include = locale === "pl" ? "zawiera" : "includes";
			const exclude = locale === "pl" ? "nie zawiera" : "excludes";
			const search = locale === "pl" ? "Szukaj..." : "Search...";
			fireEvent.click(screen.getByRole("button", { name: include }));
			expect(
				screen.getByText(locale === "pl" ? "Operatory" : "Operators"),
			).toBeDefined();
			fireEvent.change(screen.getByPlaceholderText(search), {
				target: { value: exclude },
			});
			fireEvent.click(await screen.findByRole("option", { name: exclude }));
			await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
			expect(change).toHaveBeenLastCalledWith("tags", ["horror"], "exclude");
			expect(screen.getByRole("button", { name: exclude })).toBeDefined();
			fireEvent.click(
				screen.getByRole("button", {
					name: locale === "pl" ? "Filtr" : "Filter",
				}),
			);
			expect(await screen.findByPlaceholderText(search)).toBeDefined();
			fireEvent.keyDown(screen.getByPlaceholderText(search), { key: "Escape" });
			await waitFor(() =>
				expect(screen.queryByPlaceholderText(search)).toBeNull(),
			);
			const label = locale === "pl" ? "Wyczyść" : "Clear";
			const clear = screen.getByRole("button", { name: label });
			fireEvent.click(clear);
			const prompt = screen.getByRole("alertdialog", {
				name: locale === "pl" ? "Wyczyścić wszystkie filtry?" : "Clear all filters?",
			});
			fireEvent.click(within(prompt).getByRole("button", {
				name: locale === "pl" ? "Anuluj" : "Cancel",
			}));
			expect(change).toHaveBeenLastCalledWith("tags", ["horror"], "exclude");
			fireEvent.click(clear);
			fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: label }));
			await waitFor(() =>
				expect(screen.queryByRole("button", { name: exclude })).toBeNull(),
			);
			expect(change).toHaveBeenLastCalledWith("tags", [], undefined);
		},
	);
	it("updates active operators and menu labels when the app language changes", async () => {
		const i18n = await app("en");
		expect(screen.getByRole("button", { name: "includes" })).toBeDefined();
		await act(async () => {
			await i18n.changeLanguage("pl");
		});
		expect(screen.queryByRole("button", { name: "includes" })).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "zawiera" }));
		expect(screen.getByText("Operatory")).toBeDefined();
		expect(screen.getByPlaceholderText("Szukaj...")).toBeDefined();
		expect(screen.getByRole("option", { name: "nie zawiera" })).toBeDefined();
		expect(change).not.toHaveBeenCalled();
	});
});

describe("filter option picker", () => {
	it("keeps Back beside Search and preserves focus when returning", async () => {
		await app("en");
		fireEvent.click(screen.getByRole("button", { name: "Filter" }));
		fireEvent.click(await screen.findByRole("option", { name: "Tags" }));

		const search = screen.getByPlaceholderText("Search...");
		const header = search.closest('[data-slot="command-input-wrapper"]')!;
		const back = within(header as HTMLElement).getByRole("button", {
			name: "Back",
		});
		expect(document.activeElement).toBe(search);

		fireEvent.change(search, { target: { value: "no matching option" } });
		expect(screen.getByRole("button", { name: "Back" })).toBe(back);
		fireEvent.click(back);

		expect(await screen.findByRole("option", { name: "Tags" })).toBeDefined();
		expect(document.activeElement).toBe(screen.getByPlaceholderText("Search..."));
		expect(change).not.toHaveBeenCalled();
	});

	it("reports checked options and toggles the selected value once per click", async () => {
		await app("en");
		fireEvent.click(screen.getByRole("button", { name: "Filter" }));
		fireEvent.click(await screen.findByRole("option", { name: "Tags" }));

		const horror = screen.getByRole("option", { name: /^Horror/ });
		const fantasy = screen.getByRole("option", { name: /^Fantasy/ });
		expect(horror.getAttribute("aria-checked")).toBe("true");
		expect(fantasy.getAttribute("aria-checked")).toBe("false");
		expect(horror.lastElementChild?.tagName).toBe("svg");
		expect(fantasy.querySelector("svg")).toBeNull();

		fireEvent.click(fantasy);
		await waitFor(() =>
			expect(
				screen.getByRole("option", { name: /^Fantasy/ }).getAttribute("aria-checked"),
			).toBe("true"),
		);
		expect(change).toHaveBeenCalledExactlyOnceWith(
			"tags",
			["horror", "fantasy"],
			"include any of",
		);
	});

	it("reports checked state for quick search options", async () => {
		await app("en");
		fireEvent.click(screen.getByRole("button", { name: "Filter" }));
		fireEvent.change(screen.getByPlaceholderText("Search..."), {
			target: { value: "fan" },
		});
		const fantasy = await screen.findByRole("option", { name: /Fantasy/ });
		expect(fantasy.getAttribute("aria-checked")).toBe("false");

		fireEvent.click(fantasy);
		await waitFor(() =>
			expect(
				screen.getByRole("option", { name: /Fantasy/ }).getAttribute("aria-checked"),
			).toBe("true"),
		);
		expect(change).toHaveBeenCalledTimes(1);
	});
});
