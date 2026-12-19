import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
	vi.restoreAllMocks();
	vi.resetModules();
});

it.each(["en", "en-GB", "pl"])("prints the console warning once in %s", async (locale) => {
	const { default: i18n } = await import("@/lib/i18n");
	const { showConsoleWarning } = await import("@/lib/console-warning");
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	await i18n.changeLanguage(locale);

	showConsoleWarning();
	showConsoleWarning();

	expect(warn).toHaveBeenCalledOnce();
	const [message, ...styles] = warn.mock.calls[0];
	const title = locale === "pl" ? "Chroń swoje konto Familiar" : "Stay safe with Familiar";
	expect(message).toContain(`%c${title}%c\n`);
	expect(message).toContain(i18n.t("console_warning.instruction"));
	expect(message).toContain(i18n.t("console_warning.risk"));
	expect(message).toContain(i18n.t("console_warning.support"));
	expect(message.match(/%c/g)).toHaveLength(styles.length);
});
