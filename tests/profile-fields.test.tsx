import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ProfileEditorValues } from "@/components/layout/profile/profile-editor";
import { SettingsProfileEditor } from "@/components/layout/profile/settings-profile-editor";
import en from "@/i18n/en";
import pl from "@/i18n/pl";

const originalScroll = HTMLElement.prototype.scrollIntoView;
beforeEach(() => {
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
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	HTMLElement.prototype.scrollIntoView = originalScroll;
});
async function mount(values: Partial<ProfileEditorValues> = {}, lng = "en") {
	const i18n = createInstance();
	await i18n.init({
		lng,
		resources: { en: { translation: en }, pl: { translation: pl } },
		interpolation: { escapeValue: false },
	});
	const submit = vi.fn();
	render(
		<I18nextProvider i18n={i18n}>
			<SettingsProfileEditor
				initialValues={{
					username: "example",
					display_name: "Example",
					bio: "",
					pronouns: "He/Him",
					timeZone: "Europe/Warsaw",
					...values,
				}}
				onSubmit={submit}
			/>
			<button type="submit" form="profile-settings-form">
				Save
			</button>
		</I18nextProvider>,
	);
	return submit;
}
const combo = (name: string) => screen.getByRole("combobox", { name });
function counter(field: HTMLElement) {
	const id = field.getAttribute("aria-describedby")?.split(" ").at(-1);
	return id && document.getElementById(id)?.textContent;
}

it("keeps live counts and actual character limits in sync", async () => {
	await mount({ links: [{ label: "Art", url: "https://example.com" }] });
	const name = screen.getByLabelText("Display Name");
	const pronouns = screen.getByLabelText("Pronouns");
	const bio = screen.getByLabelText("Bio");
	const label = screen.getByLabelText("Link label 1");
	const url = screen.getByLabelText("Web address 1");
	for (const [field, limit] of [
		[name, 32],
		[pronouns, 50],
		[bio, 150],
		[label, 80],
		[url, 2048],
	] as const) {
		expect(field).toHaveProperty("maxLength", limit);
		fireEvent.change(field, { target: { value: "abc" } });
		expect(counter(field)).toBe("3 / " + limit);
	}
});
it("searches city names, chooses the actual IANA value and can clear it", async () => {
	const submit = await mount({ isPremium: true });
	expect(counter(screen.getByLabelText("Bio"))).toBe("0 / 300");
	const zone = combo("Time zone");
	fireEvent.click(zone);
	expect(screen.getByRole("option", { name: "Europe" })).toBeTruthy();
	const selected = screen.getByRole("option", {
		name: "Europe/Warsaw",
		current: true,
	});
	expect(selected.querySelector(":scope > svg")).toBeTruthy();
	expect(selected.hasAttribute("aria-checked")).toBe(false);
	expect(
		screen.getByRole("option", { name: "UTC" }).querySelector("svg"),
	).toBeNull();
	expect(screen.queryByRole("option", { name: "Europe/Amsterdam" })).toBeNull();
	const search = await screen.findByPlaceholderText(
		"Search by city or time zone",
	);
	fireEvent.change(search, { target: { value: "new york" } });
	fireEvent.click(screen.getByRole("option", { name: "America/New York" }));
	fireEvent.click(screen.getByText("Save"));
	await waitFor(() =>
		expect(submit).toHaveBeenCalledWith(
			expect.objectContaining({ timeZone: "America/New_York" }),
			expect.anything(),
		),
	);
	await waitFor(() => expect(zone.closest("fieldset")?.disabled).toBe(false));
	fireEvent.click(zone);
	fireEvent.click(await screen.findByText("Clear time zone"));
	fireEvent.click(screen.getByText("Save"));
	await waitFor(() =>
		expect(submit).toHaveBeenLastCalledWith(
			expect.objectContaining({ timeZone: "" }),
			expect.anything(),
		),
	);
});
it("opens one time zone folder, scopes search and saves the full zone ID", async () => {
	const submit = await mount();
	const zone = combo("Time zone");
	fireEvent.click(zone);
	const europe = () => screen.getByRole("option", { name: "Europe" });
	fireEvent.click(europe());
	const input = screen.getByPlaceholderText("Search by city or time zone");
	expect(document.activeElement).toBe(input);
	expect(screen.queryByRole("option", { name: "Africa" })).toBeNull();
	expect(screen.queryByRole("option", { name: "UTC" })).toBeNull();
	expect(screen.getByText("Amsterdam")).toBeTruthy();
	fireEvent.change(input, { target: { value: "America/New_York" } });
	expect(screen.getByText("No results found.")).toBeTruthy();
	fireEvent.click(screen.getByRole("button", { name: "Back" }));
	expect(input).toHaveProperty("value", "");
	expect(screen.getByRole("option", { name: "Africa" })).toBeTruthy();
	fireEvent.click(europe());
	fireEvent.click(screen.getByText("Amsterdam"));
	expect(zone.textContent).toBe("Europe/Amsterdam");
	fireEvent.click(screen.getByText("Save"));
	await waitFor(() =>
		expect(submit).toHaveBeenCalledWith(
			expect.objectContaining({ timeZone: "Europe/Amsterdam" }),
			expect.anything(),
		),
	);
});
it("keeps the language list intact until the popover finishes closing", async () => {
	// jsdom doesn't expose live animation names to Radix Presence.
	const getStyle = globalThis.getComputedStyle;
	vi.stubGlobal("CSS", { escape: (value: string) => value });
	vi.spyOn(globalThis, "getComputedStyle").mockImplementation(
		(element, pseudo) => {
			const style = getStyle(element, pseudo);
			if (element.getAttribute("data-slot") === "popover-content") {
				Object.defineProperty(style, "animationName", {
					configurable: true,
					get: () =>
						element.getAttribute("data-state") === "closed" ? "exit" : "enter",
				});
			}
			return style;
		},
	);

	await mount({ spokenLanguages: [{ locale: "en", experience: "native" }] });
	const trigger = combo("Language 1");
	fireEvent.click(trigger);
	const menu = screen.getByRole("dialog", { name: "Language 1" });
	const options = () => menu.querySelectorAll('[role="option"]');
	const count = options().length;
	expect(count).toBeGreaterThan(1);
	fireEvent.click(screen.getByRole("option", { name: "Afrikaans af" }));
	expect(trigger.textContent).toContain("Afrikaans");
	expect(menu.getAttribute("data-state")).toBe("closed");
	expect(options()).toHaveLength(count);
	expect(menu.querySelector('[aria-current="true"]')?.textContent).toContain(
		"English",
	);

	const end = new Event("animationend", { bubbles: true });
	Object.defineProperty(end, "animationName", { value: "exit" });
	fireEvent(menu, end);
	expect(menu.isConnected).toBe(false);
	fireEvent.click(trigger);
	expect(
		screen.getByRole("option", { name: "Afrikaans af", current: true }),
	).toBeTruthy();
});
it("supports localized language names and regional codes without offering duplicates", async () => {
	const submit = await mount(
		{ spokenLanguages: [{ locale: "en", experience: "native" }] },
		"pl",
	);
	fireEvent.click(screen.getByRole("button", { name: "Dodaj język" }));
	fireEvent.click(combo("Język 2"));
	const input = await screen.findByRole("combobox", {
		name: pl.components.language_select.search,
	});
	expect(screen.getByText(pl.community.allLanguages)).toBeTruthy();
	fireEvent.change(input, { target: { value: "angielski" } });
	expect(screen.queryByRole("option", { name: /^angielski en$/i })).toBeNull();
	fireEvent.change(input, { target: { value: "polski" } });
	expect(
		screen
			.getByRole("option", { name: /polski pl/i })
			.querySelector("img")
			?.getAttribute("src"),
	).toBe("/assets/twemoji/pl.svg");
	fireEvent.change(input, { target: { value: "pt-BR" } });
	fireEvent.click(screen.getByRole("option", { name: /pt-BR/ }));
	fireEvent.click(combo("Język 2"));
	const selected = screen.getByRole("option", { name: /pt-BR/, current: true });
	expect(selected.querySelector(":scope > svg")).toBeTruthy();
	expect(selected.hasAttribute("aria-checked")).toBe(false);
	fireEvent.click(selected);
	fireEvent.click(screen.getByText("Save"));
	await waitFor(() =>
		expect(submit).toHaveBeenCalledWith(
			expect.objectContaining({
				spokenLanguages: [
					{ locale: "en", experience: "native" },
					{ locale: "pt-BR", experience: "basic" },
				],
			}),
			expect.anything(),
		),
	);
});
it("opens proficiency at the current level and saves a keyboard selection", async () => {
	const submit = await mount({
		spokenLanguages: [{ locale: "pl", experience: "native" }],
	});
	const trigger = combo("Proficiency 1");
	fireEvent.keyDown(trigger, { key: "ArrowDown" });
	const list = screen.getByRole("listbox", { name: "Proficiency 1" });
	await waitFor(() => expect(document.activeElement).toBe(list));
	expect(
		screen.getByRole("option", {
			name: "Native",
			current: true,
			selected: true,
		}),
	).toBeTruthy();
	expect(screen.getAllByRole("option")).toHaveLength(5);
	fireEvent.keyDown(list, { key: "ArrowDown" });
	fireEvent.keyDown(list, { key: "Enter" });
	expect(trigger.textContent).toBe("Fluent");
	fireEvent.click(trigger);
	const reopened = screen.getByRole("listbox", { name: "Proficiency 1" });
	fireEvent.keyDown(reopened, { key: "c" });
	fireEvent.keyDown(reopened, { key: " " });
	expect(trigger.textContent).toBe("Communicative");
	fireEvent.click(screen.getByText("Save"));
	await waitFor(() =>
		expect(submit).toHaveBeenCalledWith(
			expect.objectContaining({
				spokenLanguages: [{ locale: "pl", experience: "communicative" }],
			}),
			expect.anything(),
		),
	);
});
it("places drag controls only on the handles and retains row limits and removal", async () => {
	await mount({
		spokenLanguages: ["en", "cs", "pl", "es", "it"].map((locale) => ({
			locale,
			experience: "basic",
		})),
		links: Array.from({ length: 10 }, (_, i) => ({
			label: "Link" + i,
			url: "https://example.com/" + i,
		})),
	});
	const addLanguage = screen.getByRole("button", { name: "Add language" });
	const addLink = screen.getByRole("button", { name: "Add link" });
	expect(addLanguage).toHaveProperty("disabled", true);
	expect(addLink).toHaveProperty("disabled", true);
	expect(screen.queryByRole("button", { name: "Move down" })).toBeNull();
	for (const name of ["Drag English to reorder", "Drag Link0 to reorder"]) {
		const handle = screen.getByRole("button", { name });
		expect(handle.getAttribute("data-slot")).toBe("sortable-item-handle");
	}
	expect(
		screen
			.getByLabelText("Link label 1")
			.closest("[data-slot=sortable-item-handle]"),
	).toBeNull();
	for (const name of ["Remove Link1", "Remove cs"]) {
		const remove = screen.getByRole("button", { name });
		expect(remove.getAttribute("data-variant")).toBe("secondary");
		fireEvent.click(remove);
		expect(screen.queryByRole("alertdialog")).toBeNull();
	}
	expect(addLink).toHaveProperty("disabled", false);
	expect(addLanguage).toHaveProperty("disabled", false);
});

it("keeps a payment method until its removal is confirmed and the draft is saved", async () => {
	const submit = await mount({
		paymentLinks: [{ label: "PayPal", url: "https://paypal.me/test" }],
	});
	fireEvent.click(screen.getByRole("button", { name: "Payment links" }));
	const remove = await screen.findByRole("button", { name: "Remove PayPal" });
	expect(remove.getAttribute("aria-haspopup")).toBe("dialog");
	expect(remove.getAttribute("data-variant")).toBe("destructive_ghost");
	fireEvent.click(remove);
	fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
	expect(screen.getByDisplayValue("PayPal")).toBeTruthy();
	fireEvent.click(remove);
	fireEvent.click(screen.getByRole("button", { name: "Delete" }));
	expect(screen.queryByDisplayValue("PayPal")).toBeNull();
	expect(submit).not.toHaveBeenCalled();
	fireEvent.click(screen.getByText("Save"));
	await waitFor(() =>
		expect(submit).toHaveBeenCalledWith(
			expect.objectContaining({ paymentLinks: [] }),
			expect.anything(),
		),
	);
});
