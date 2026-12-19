import { ScriptOnce } from "@tanstack/react-router";
import {
	createContext,
	use,
	useLayoutEffect,
	useMemo,
	useSyncExternalStore,
} from "react";
import { UserThemeSchema } from "@/schemas/theme";
import type {
	AppTheme,
	ThemeContextProps,
	ThemeProviderProps,
	UserTheme,
} from "@/types/theme";

const themeStorageKey = "familiar-theme";

function getStoredUserTheme(): UserTheme {
	return UserThemeSchema.parse(localStorage.getItem(themeStorageKey));
}

function getSystemTheme(): AppTheme {
	return window.matchMedia?.("(prefers-color-scheme: dark)").matches
		? "dark"
		: "light";
}

function handleThemeChange(userTheme: UserTheme, appTheme: AppTheme) {
	const validatedTheme = UserThemeSchema.parse(userTheme);

	const root = document.documentElement;
	root.classList.remove("light", "dark", "oled", "system");

	if (validatedTheme === "system") {
		root.classList.add(appTheme, "system");
	} else if (validatedTheme === "oled") {
		root.classList.add("dark", "oled");
	} else {
		root.classList.add(validatedTheme);
	}
}

function subscribeToTheme(onChange: () => void) {
	window.addEventListener("storage", onChange);
	window.addEventListener("familiar-theme-change", onChange);
	return () => {
		window.removeEventListener("storage", onChange);
		window.removeEventListener("familiar-theme-change", onChange);
	};
}

function subscribeToSystemTheme(onChange: () => void) {
	const query = window.matchMedia?.("(prefers-color-scheme: dark)");
	query?.addEventListener("change", onChange);
	return () => query?.removeEventListener("change", onChange);
}

function setTheme(theme: UserTheme) {
	const validated = UserThemeSchema.parse(theme);
	localStorage.setItem(themeStorageKey, validated);
	window.dispatchEvent(new Event("familiar-theme-change"));
}

const themeScript = (() => {
	function themeFn() {
		try {
			const storedTheme = localStorage.getItem("familiar-theme") || "system";
			const validTheme = ["light", "dark", "oled", "system"].includes(
				storedTheme,
			)
				? storedTheme
				: "system";

			if (validTheme === "system") {
				const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
					.matches
					? "dark"
					: "light";
				document.documentElement.classList.add(systemTheme, "system");
			} else if (validTheme === "oled") {
				document.documentElement.classList.add("dark", "oled");
			} else {
				document.documentElement.classList.add(validTheme);
			}
		} catch {
			const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
				.matches
				? "dark"
				: "light";
			document.documentElement.classList.add(systemTheme, "system");
		}
	}
	return `(${themeFn.toString()})();`;
})();

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);

export function ThemeProvider({ children }: ThemeProviderProps) {
	const userTheme = useSyncExternalStore(
		subscribeToTheme,
		getStoredUserTheme,
		() => "system" as const,
	);
	const systemTheme = useSyncExternalStore(
		subscribeToSystemTheme,
		getSystemTheme,
		() => "light" as const,
	);
	const appTheme = userTheme === "system" ? systemTheme : userTheme;
	useLayoutEffect(() => {
		handleThemeChange(userTheme, appTheme);
	}, [userTheme, appTheme]);
	const value = useMemo(
		() => ({
			userTheme,
			appTheme,
			setTheme,
			isDark: appTheme === "dark" || appTheme === "oled",
		}),
		[userTheme, appTheme],
	);

	return (
		<ThemeContext value={value}>
			<ScriptOnce>{themeScript}</ScriptOnce>
			{children}
		</ThemeContext>
	);
}

export const useTheme = () => {
	const context = use(ThemeContext);
	if (!context) {
		throw new Error("useTheme must be used within a ThemeProvider");
	}
	return context;
};
