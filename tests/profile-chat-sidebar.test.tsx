import { afterEach, describe, expect, it, vi } from "vitest";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import { type ReactNode } from "react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import en from "@/i18n/en";
import pl from "@/i18n/pl";

vi.mock("@/components/layout/content-warning-overlay", () => ({
	ContentWarningOverlay: ({ children }: { children: ReactNode }) => (
		<>{children}</>
	),
}));
import { ChatSidebar } from "@/components/layout/chat/chat-sidebar";

afterEach(cleanup);
async function language(locale = "en") {
	const instance = createInstance();
	await instance.init({
		lng: locale,
		fallbackLng: "en",
		resources: { en: { translation: en }, pl: { translation: pl } },
		interpolation: { escapeValue: false },
	});
	return instance;
}

describe("translated chat sidebar", () => {
	const props = {
		conversations: [],
		activeConversationId: null,
		searchQuery: "",
		isAuthPending: false,
		isPending: false,
		error: null,
		onSearchChange: vi.fn(),
		onSelectConversation: vi.fn(),
	};
	it("updates compact labels, accessible names, and the active empty state when switching language", async () => {
		const i18n = await language("en");
		render(
			<I18nextProvider i18n={i18n}>
				<ChatSidebar {...props} />
			</I18nextProvider>,
		);
		expect(
			screen.getByRole("tab", { name: "Direct messages (0)" }),
		).toHaveProperty("textContent", "DMs");
		expect(screen.getByText("No conversations yet")).toBeDefined();
		await act(async () => i18n.changeLanguage("pl"));
		expect(
			screen.getByRole("tab", { name: "Wiadomości prywatne (0)" }),
		).toHaveProperty("textContent", "Prywatne");
		expect(screen.getByText("Brak rozmów")).toBeDefined();
		fireEvent.mouseDown(screen.getByRole("tab", { name: "Zapytania (0)" }), {
			button: 0,
			ctrlKey: false,
		});
		expect(await screen.findByText("Brak próśb o wiadomość")).toBeDefined();
	});

	it("shows conversation placeholders during the first fetch and the empty state once it resolves", async () => {
		const i18n = await language();
		const sidebar = (isPending: boolean) => (
			<I18nextProvider i18n={i18n}>
				<ChatSidebar {...props} isPending={isPending} />
			</I18nextProvider>
		);
		const { rerender } = render(sidebar(true));
		expect(screen.getByRole("status").querySelector('[data-slot="skeleton"]')).toBeTruthy();
		expect(screen.getByRole("tab", { name: "Direct messages" })).toBeDefined();
		expect(screen.queryByText("No conversations yet")).toBeNull();
		rerender(sidebar(false));
		expect(screen.queryByRole("status")).toBeNull();
		expect(screen.getByText("No conversations yet")).toBeDefined();
	});

	it("distinguishes an empty search from having no conversations", async () => {
		render(
			<I18nextProvider i18n={await language("pl")}>
				<ChatSidebar {...props} searchQuery="missing" />
			</I18nextProvider>,
		);
		expect(screen.getByText("Brak pasujących rozmów")).toBeDefined();
		expect(screen.queryByText("Brak rozmów")).toBeNull();
	});

	it("hides untouched DMs while keeping attachment-only threads and commission requests", async () => {
		const empty = {
			id: "empty", otherParticipant: { userId: "artist", username: "artist", displayName: "Artist", avatarPath: null },
			commissionRequestId: null, createdAt: "2026-01-01", lastMessageAt: null, lastMessagePreview: null, unreadCount: 0,
		};
		render(<I18nextProvider i18n={await language()}>
			<ChatSidebar {...props} conversations={[empty, { ...empty, id: "attachment", lastMessageAt: "2026-01-02" }, { ...empty, id: "inquiry", commissionRequestId: "request" },{...empty,id:"request",messageRequest:"RECEIVED"}]} />
		</I18nextProvider>);
		expect(screen.getByRole("tab", { name: "Direct messages (2)" })).toBeDefined();
		expect(screen.getByRole("tab", { name: "Requests (1)" })).toBeDefined();
	});
});
