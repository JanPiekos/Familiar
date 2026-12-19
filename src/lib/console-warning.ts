import i18n from "@/lib/i18n";

const crown = `              ▄  █  ▄
              ▀█████▀`;
const bird = `  ▄     ▄▄▄▄▄▄▄▄▄
  ██▄██████▀   ▀████▄
▄█████████  ▄█▄  █████▄
   ██  ▀▀██████████████
   ▀██   ████████▀   ▀██
  ▄▄    ▀████████▄   ▄██
 ███▄    ▀██████████████
 ▀███▄▄  ▄█████▀   ▀███▀
  ▀██████▀   ██▄   ▄██▀
    ▀████▄   ▄██████▀
       ▀▀████████▀
         ██    ██▄
       ▄▄███▄▄  ▀██▄▄`;
const mascotFont = "font: 14px/1 monospace";

let shown = false;

export function showConsoleWarning() {
	if (shown) return;
	shown = true;

	// DevTools indents the first line and paints styled newlines as extra blocks.
	const message = [
		"",
		`%c${crown}\n%c${bird}`,
		"",
		`%c${i18n.t("console_warning.title")}%c`,
		"",
		`%c${i18n.t("console_warning.instruction")}`,
		`%c${i18n.t("console_warning.risk")}`,
		i18n.t("console_warning.support"),
		"",
	].join("\n");

	console.warn(
		message,
		`${mascotFont}; color: #d98b00`,
		mascotFont,
		"font: bold 16px system-ui; background-color: #ffbf47; color: #10131c; padding: 2px 8px; border-radius: 6px",
		"",
		"font: bold 14px system-ui",
		"font: 13px system-ui",
	);
}
