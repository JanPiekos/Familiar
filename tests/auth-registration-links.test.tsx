import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";
import { RegisterStepSocials } from "@/components/layout/auth/form/register/step/socials";
import i18n from "@/lib/i18n";
import type { RegisterData } from "@/types/auth/schema/register";

function LinksStep() {
	const { control } = useForm<RegisterData>({ defaultValues: { links: [] } });
	return <RegisterStepSocials control={control} />;
}

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

it("keeps Add link outside the scroll area and scrolls to the new row", async () => {
	await i18n.changeLanguage("en");
	vi.stubGlobal("ResizeObserver", class {
		observe() {}
		unobserve() {}
		disconnect() {}
	});
	render(
		<I18nextProvider i18n={i18n}>
			<LinksStep />
		</I18nextProvider>,
	);
	const list = screen.getByRole("region", { name: i18n.t("community.links") });
	const add = screen.getByRole("button", { name: i18n.t("settings.payment_links.add") });
	expect(list.contains(add)).toBe(false);
	Object.defineProperty(list, "scrollHeight", { value: 640 });
	fireEvent.click(add);
	expect(within(list).getAllByRole("textbox")).toHaveLength(2);
	expect(list.scrollTop).toBe(640);
	list.scrollTop = 42;
	fireEvent.change(within(list).getAllByRole("textbox")[0], {
		target: { value: "Portfolio" },
	});
	expect(list.scrollTop).toBe(42);
});
