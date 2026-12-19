import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { toast } from "sonner";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { notificationChannels, notificationGroups } from "@/api/notifications";
import { NotificationSettings } from "@/components/layout/modal/profile/settings/notification-settings";
import { UserSettingsPanel } from "@/components/layout/modal/profile/settings/settings-modal";
import { useInboxPreference } from "@/hooks/user/use-inbox-preference";
import en from "@/i18n/en";
import pl from "@/i18n/pl";

vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "test" }));
vi.mock("@/providers/auth", () => ({
	useAuth: () => ({
		user: { userId: "me", username: "ki", displayName: "Kiro", roles: [] },
	}),
}));
vi.mock("@/providers/theme", () => ({
	useTheme: () => ({ userTheme: "system" }),
}));
vi.mock("@/hooks/ui/use-mobile", () => ({
	useIsMobile: () => false,
	useIsTablet: () => false,
}));
vi.mock("@/hooks/user/use-update-profile", () => ({
	useUpdateProfile: () => ({ isPending: false }),
}));
vi.mock("@/components/layout/profile/settings-profile-editor", () => ({
	SettingsProfileEditor: () => null,
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const matrix = notificationChannels.flatMap((channel) =>
	Object.values(notificationGroups)
		.flat()
		.map((eventType) => ({
			channel,
			eventType,
			enabled: channel === "EMAIL" && eventType === "COMMISSION_ACCEPTED",
		})),
);
const client = new QueryClient({
	defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
});
const request = vi.fn();
const switchFor = (name: string) => screen.getByRole("switch", { name });
const choose = (name: string) =>
	fireEvent.mouseDown(screen.getByRole("tab", { name }), { button: 0 });

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	vi.stubEnv("VITE_API_URL", "https://local.test/api/v1");
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	vi.stubGlobal("fetch", request);
	request
		.mockReset()
		.mockImplementation(async (_url: string, init?: RequestInit) =>
			init?.method === "PUT"
				? new Response(null, { status: 204 })
				: Response.json(matrix),
		);
});
afterEach(() => {
	cleanup();
	client.clear();
	localStorage.clear();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

async function mount(
	content: ReactNode = <NotificationSettings userId="me" />,
	lng = "en",
) {
	const instance = createInstance();
	await instance.init({
		lng,
		resources: { en: { translation: en }, pl: { translation: pl } },
	});
	return render(
		<I18nextProvider i18n={instance}>
			<QueryClientProvider client={client}>{content}</QueryClientProvider>
		</I18nextProvider>,
	);
}

it("enables the settings tab and only loads the signed-in viewer's matrix on entry", async () => {
	await mount(<UserSettingsPanel layout="page" />);
	expect(
		request.mock.calls.some(([url]) =>
			url.endsWith("notifications/preferences"),
		),
	).toBe(false);
	const button = screen.getByRole("button", { name: "Notifications" });
	expect(button).toHaveProperty("disabled", false);
	fireEvent.click(button);
	await screen.findByRole("tab", { name: "Email" });
	expect(button.getAttribute("aria-current")).toBe("page");
	expect(
		within(screen.getByRole("tabpanel")).getAllByRole("switch"),
	).toHaveLength(6);
	expect(switchFor("Commission accepted").getAttribute("aria-checked")).toBe(
		"true",
	);
	expect(switchFor("Payment failed").getAttribute("aria-checked")).toBe(
		"false",
	);
	expect(client.getQueryData(["notifications", "me", "preferences"])).toEqual(
		matrix,
	);
});

it("keeps autosave feedback in the footer and waits for every delivery request", async () => {
	await mount(
		<UserSettingsPanel
			initialSection="notifications"
			layout="dialog"
			onCancel={() => {}}
		/>,
	);
	await screen.findByRole("tab", { name: "Email" });
	const status = screen.getByText("Changes save automatically");
	const footer = status.closest("footer")!;
	expect(within(footer).getByRole("button", { name: "Close" })).toBeTruthy();
	expect(status.getAttribute("role")).toBe("status");
	const requests: ((response: Response) => void)[] = [];
	request.mockImplementation(
		() => new Promise<Response>((resolve) => requests.push(resolve)),
	);
	fireEvent.click(switchFor("New message"));
	fireEvent.click(
		screen.getByRole("button", { name: "Enable all · Payments" }),
	);
	await waitFor(() => expect(requests).toHaveLength(2));
	expect(status.textContent).toBe("Saving changes…");
	await act(async () => requests[0](Response.json({}, { status: 503 })));
	await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
	expect(status.textContent).toBe("Saving changes…");
	await act(async () => requests[1](new Response(null, { status: 204 })));
	await waitFor(() =>
		expect(status.textContent).toBe("Some changes couldn’t be saved"),
	);
	fireEvent.click(switchFor("New message"));
	await waitFor(() => expect(requests).toHaveLength(3));
	await act(async () => requests[2](new Response(null, { status: 204 })));
	await waitFor(() => expect(status.textContent).toBe("Saved automatically"));
});

it("distinguishes device saves from session-only inbox changes in page settings", async () => {
	await mount(
		<UserSettingsPanel initialSection="notifications" layout="page" />,
		"pl",
	);
	await screen.findByRole("tab", { name: "E-mail" });
	const labels = pl.settings.notifications.status;
	const status = screen.getByText(labels.automatic);
	fireEvent.click(switchFor(pl.community.previews));
	expect(status.textContent).toBe(labels.device);
	const storage = vi
		.spyOn(Storage.prototype, "setItem")
		.mockImplementationOnce(() => {
			throw new DOMException("Storage unavailable");
		});
	try {
		fireEvent.click(switchFor(pl.community.previews));
		expect(status.textContent).toBe(labels.session);
		expect(switchFor(pl.community.previews).getAttribute("aria-checked")).toBe(
			"true",
		);
	} finally {
		storage.mockRestore();
	}
	fireEvent.click(switchFor(pl.community.previews));
	expect(status.textContent).toBe(labels.device);
	expect(request).toHaveBeenCalledTimes(1);
});

it("applies a bulk edit only to the selected channel and group, then saves an individual choice", async () => {
	await mount();
	await screen.findByRole("tab", { name: "Email" });
	choose("SMS");
	fireEvent.click(
		screen.getByRole("button", { name: "Enable all · Payments" }),
	);
	await waitFor(() =>
		expect(
			screen.getByRole("button", { name: "Disable all · Payments" }),
		).toHaveProperty("disabled", false),
	);
	expect(switchFor("Payment confirmed").getAttribute("aria-checked")).toBe(
		"true",
	);
	expect(switchFor("Payment failed").getAttribute("aria-checked")).toBe("true");
	expect(switchFor("Commission accepted").getAttribute("aria-checked")).toBe(
		"false",
	);
	fireEvent.click(switchFor("Payment failed"));
	await waitFor(() =>
		expect(switchFor("Payment failed").getAttribute("aria-checked")).toBe(
			"false",
		),
	);
	choose("Email");
	expect(switchFor("Payment confirmed").getAttribute("aria-checked")).toBe(
		"false",
	);
	choose("SMS");
	expect(switchFor("Payment confirmed").getAttribute("aria-checked")).toBe(
		"true",
	);
	expect(switchFor("Payment failed").getAttribute("aria-checked")).toBe(
		"false",
	);
	expect(
		request.mock.calls.map(([url]) =>
			url.replace("https://local.test/api/v1/", ""),
		),
	).toEqual([
		"notifications/preferences",
		"notifications/preferences/groups/PAYMENT/SMS",
		"notifications/preferences/PAYMENT_FAILED/SMS",
	]);
});

it("rolls back a failed edit without losing a successful change on a different channel", async () => {
	await mount();
	await screen.findByRole("tab", { name: "Telegram" });
	let finish!: (response: Response) => void;
	request.mockImplementationOnce(
		() =>
			new Promise<Response>((resolve) => {
				finish = resolve;
			}),
	);
	choose("Telegram");
	fireEvent.click(switchFor("New message"));
	await waitFor(() =>
		expect(switchFor("New message")).toHaveProperty("disabled", true),
	);
	expect(switchFor("New message").getAttribute("aria-checked")).toBe("true");
	choose("Email");
	fireEvent.click(switchFor("New message"));
	await waitFor(() =>
		expect(switchFor("New message").getAttribute("aria-checked")).toBe("true"),
	);
	choose("Telegram");
	expect(switchFor("New message")).toHaveProperty("disabled", true);
	await act(async () => finish(Response.json({}, { status: 503 })));
	await waitFor(() =>
		expect(switchFor("New message").getAttribute("aria-checked")).toBe("false"),
	);
	expect(toast.error).toHaveBeenCalledOnce();
	choose("Email");
	expect(switchFor("New message").getAttribute("aria-checked")).toBe("true");
});

it("keeps local inbox switches available during a load failure, syncs them and retries in Polish", async () => {
	function Mirror() {
		const [grouped] = useInboxPreference("me", "grouped");
		const [other] = useInboxPreference("other", "grouped");
		return (
			<output>
				{String(grouped)} / {String(other)}
			</output>
		);
	}
	request.mockResolvedValueOnce(Response.json({}, { status: 503 }));
	await mount(
		<>
			<NotificationSettings userId="me" />
			<Mirror />
		</>,
		"pl",
	);
	await screen.findByRole("alert");
	fireEvent.click(switchFor(pl.community.groupActivity));
	expect(screen.getByText("false / true")).toBeTruthy();
	expect(localStorage.getItem("familiar.notifications.me.grouped")).toBe(
		"false",
	);
	expect(request).toHaveBeenCalledTimes(1);
	fireEvent.click(screen.getByRole("button", { name: pl.community.retry }));
	expect(
		await screen.findByRole("switch", {
			name: pl.community.COMMISSION_ACCEPTED,
		}),
	).toBeTruthy();
	expect(request).toHaveBeenCalledTimes(2);
});

it("does not fetch private preferences without a viewer", async () => {
	await mount(<NotificationSettings />);
	expect(
		screen.getByText("Sign in to manage your notifications."),
	).toBeTruthy();
	expect(request).not.toHaveBeenCalled();
});
