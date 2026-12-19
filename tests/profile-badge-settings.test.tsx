import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { toast } from "sonner";
import en from "@/i18n/en";
import { UserSettingsPanel } from "@/components/layout/modal/profile/settings/settings-modal";
import { ProfileBadge } from "@/components/layout/profile/badge";
import UserAvatar from "@/components/layout/profile/avatar";
import { useProfileBadges } from "@/hooks/user/use-profile-badges";
import { parseProfileBadgePreference, profileBadgeStorageKey, saveProfileBadgePreference } from "@/lib/profile-badges";

const { account } = vi.hoisted(() => ({ account: {
  userId: "badge-user", username: "artist", displayName: "Artist", bio: "Old bio",
  isPremium: true, isVerified: true, roles: [], socials: [], createdAt: "2026-01-01",
  avatarPath: null, coverPath: null, accentColor: null, pronouns: null,
} }));
vi.mock("@/providers/auth", () => ({ useAuth: () => ({ user: account, authEmail: "artist@example.test" }) }));
vi.mock("@/providers/theme", () => ({ useTheme: () => ({ userTheme: "system", setTheme: vi.fn() }) }));
vi.mock("@/hooks/ui/use-mobile", () => ({ useIsMobile: () => false, useIsTablet: () => false }));
vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "test-token" }));
vi.mock("sonner", () => ({ toast: { loading: vi.fn(() => "save-toast"), success: vi.fn(), info: vi.fn(), error: vi.fn() } }));

const fetchMock = vi.fn();
const clients: QueryClient[] = [];
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("VITE_API_URL", "https://example.test/api/v1");
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => { cleanup(); clients.splice(0).forEach(client => client.clear()); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); localStorage.clear(); });

async function mount() {
  const i18n = createInstance();
  await i18n.init({ lng: "en", resources: { en: { translation: en } }, interpolation: { escapeValue: false } });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  clients.push(client);
  return render(<I18nextProvider i18n={i18n}><QueryClientProvider client={client}>
    <section aria-label="Public profile"><UserAvatar user={account} /><ProfileBadge user={account} /></section>
    <UserSettingsPanel layout="page" />
  </QueryClientProvider></I18nextProvider>);
}
const displayed = () => Array.from(screen.getByRole("region", { name: "Public profile" }).querySelectorAll("[data-badge-id]")).map(el => el.getAttribute("data-badge-id"));
async function click(name: string) {
  const button = screen.queryByRole("button", { name });
  if (button) { fireEvent.click(button); return; }
  const badge = name.replace(/^Move |^Hide /, "").replace(/ (earlier|later)$/, "");
  const order = () => within(screen.getByRole("list", { name: "Badge display order" })).getAllByRole("listitem").map(el => el.textContent);
  const before = order();
  fireEvent.keyDown(screen.getByRole("button", { name: "Options for " + badge }), { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("menuitem", { name }));
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  await waitFor(() => expect(screen.queryByRole("list", { name: "Badge display order" }) ? order() : []).not.toEqual(before));
}
const stored = () => localStorage.getItem(profileBadgeStorageKey(account.userId));

describe("badges in real profile settings", () => {
  it("keeps the profile draft while jumping between account sections", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    await mount();
    const bio = screen.getByRole("textbox", { name: "Bio" });
    fireEvent.change(bio, {target: {value: "Keep this draft"}});
    expect(screen.getAllByRole("textbox", { name: "Username" })).toHaveLength(1);
    for (const name of ["Links & payments", "Profile badges", "Profile thought", "Sign-in & security", "Profile details"]) {
      const item = screen.getByRole("button", {name});
      fireEvent.click(item);
      expect(item.getAttribute("aria-current")).toBe("location");
    }
    expect(screen.getByRole("textbox", { name: "Bio" })).toHaveProperty("value", "Keep this draft");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the profile section menu mounted for animation and removes collapsed items from navigation", async () => {
    const { container } = await mount();
    const menu = container.querySelector(".settings-profile-menu")!;
    const current = () => menu.querySelector('[aria-current="location"]')?.textContent;
    expect(current()).toBe("Profile details");
    await click("Appearance");
    expect(menu.isConnected).toBe(true);
    expect(menu.hasAttribute("inert")).toBe(true);
    expect(current()).toBeUndefined();
    expect(screen.queryByRole("button", { name: "Profile thought" })).toBeNull();
    await click("Profile");
    expect(menu.hasAttribute("inert")).toBe(false);
    expect(current()).toBe("Profile details");
    expect(screen.getByRole("button", { name: "Profile thought" })).toBeTruthy();
  });

  it("tracks Profile thought between badges and security even when both last sections fit on screen", async () => {
    vi.stubGlobal("innerHeight", 900);
    vi.stubGlobal("scrollY", 0);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(2000);
    vi.spyOn(window, "scrollTo").mockImplementation((options?: ScrollToOptions | number) => {
      if (typeof options === "object") vi.stubGlobal("scrollY", Math.min(1100, options.top ?? 0));
    });
    const { container } = await mount();
    const positions = { details: 0, links: 600, badges: 1050, thought: 1500, security: 1770 };
    for (const [id, top] of Object.entries(positions)) {
      const section = container.querySelector(`[data-profile-section="${id}"]`)!;
      vi.spyOn(section, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, top - window.scrollY, 700, 200));
    }
    const current = () => container.querySelector('[aria-current="location"]')?.textContent;
    await click("Profile badges");
    const badges = window.scrollY;
    await click("Profile thought");
    const thought = window.scrollY;
    await click("Sign-in & security");
    const security = window.scrollY;
    expect(badges).toBeLessThan(thought);
    expect(thought).toBeLessThan(security);
    for (const [top, label] of [
      [badges, "Profile badges"],
      [(thought + security) / 2, "Profile thought"],
      [security, "Sign-in & security"],
    ] as const) {
      vi.stubGlobal("scrollY", top);
      fireEvent.scroll(window);
      expect(current()).toBe(label);
    }
    fireEvent.focusIn(screen.getByRole("button", { name: "Payment links" }));
    expect(current()).toBe("Links & payments");
    fireEvent.focusIn(screen.getByRole("textbox", { name: "Profile thought" }));
    expect(current()).toBe("Profile thought");
    fireEvent.focusIn(screen.getByRole("button", { name: "Reveal" }));
    expect(current()).toBe("Sign-in & security");
  });

  it("previews the draft bio and badges and returns to the editor without saving", async () => {
    await mount();
    const bio = screen.getByRole("textbox", { name: "Bio" });
    fireEvent.change(bio, { target: { value: "A new **portfolio**" } });
    await click("Show Beta pioneer badge");
    const trigger = screen.getByRole("button", { name: "Preview profile" });
    trigger.focus();
    fireEvent.click(trigger);
    const preview = await screen.findByRole("dialog", { name: "Preview profile" });
    const dialog = within(preview);
    expect(await dialog.findByText("portfolio", { selector: "strong" })).toBeDefined();
    expect(dialog.getByText("@artist")).toBeDefined();
    const close = dialog.getByRole("button", { name: "Close" });
    await waitFor(() => expect(document.activeElement).toBe(close));
    expect(screen.queryByRole("tooltip")).toBeNull();
    const badge = dialog.getByRole("img", { name: "Beta pioneer" });
    act(() => badge.focus());
    expect((await screen.findByRole("tooltip")).textContent).toContain("Joined Familiar during the closed beta.");
    fireEvent.click(close);
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect((bio as HTMLTextAreaElement).value).toBe("A new **portfolio**");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("saves three ordered badges locally only on Save, restores them on remount, and shares their order with About me", async () => {
    const view = await mount();
    await click("Show Beta pioneer badge");
    await click("Show Founding artist badge");
    expect(screen.getByRole("button", { name: "Show Founding artist badge" }).getAttribute("aria-pressed")).toBe("true");
    await click("Move Beta pioneer earlier");
    await click("Move Beta pioneer earlier");
    expect(stored()).toBeNull();
    expect(displayed()).toEqual(["premium", "verified"]);
    const save = screen.getByRole("button", { name: "Save changes" }) as HTMLButtonElement;
    expect(save.closest('[data-slot="sidebar"]')).not.toBeNull();
    expect(save.form?.id).toBe("profile-settings-form");
    fireEvent.click(save);
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(JSON.parse(stored()!)).toEqual(["pioneer", "premium", "verified"]);
    expect(displayed()).toEqual(["pioneer", "premium", "verified"]);
    expect(fetchMock).not.toHaveBeenCalled();
    view.unmount();
    await mount();
    expect(displayed()).toEqual(["pioneer", "premium", "verified"]);
    fireEvent.click(within(screen.getByRole("region", { name: "Public profile" })).getByRole("button", { name: "Beta pioneer" }));
    const list = await screen.findByRole("list", { name: "All badges" });
    expect(within(list).getAllByRole("listitem").map(el => el.querySelector("[data-badge-id]")?.getAttribute("aria-label"))).toEqual(["Beta pioneer", "Familiar +", "Verified", "Founding artist", "Kindred spirit", "Bug hunter"]);
    fireEvent.focus(within(screen.getByRole("dialog")).getAllByRole("img", { name: "Beta pioneer" })[0]);
    expect((await screen.findByRole("tooltip")).textContent).toContain("Joined Familiar during the closed beta.");
  });

  it("discards unsaved choices when settings are closed", async () => {
    const view = await mount();
    await click("Hide Familiar +");
    await click("Show Founding artist badge");
    view.unmount();
    await mount();
    expect(displayed()).toEqual(["premium", "verified"]);
    expect(screen.getByRole("button", { name: "Options for Familiar +" })).toBeDefined();
    expect(stored()).toBeNull();
  });

  it("persists an empty selection while keeping the active subscriber's avatar crown", async () => {
    const view = await mount();
    await click("Hide Familiar +"); await click("Hide Verified"); await click("Save changes");
    await waitFor(() => expect(stored()).toBe("[]"));
    expect(displayed()).toEqual([]);
    expect(screen.getByRole("region", { name: "Public profile" }).querySelector('[data-slot="premium-avatar-crown"]')).not.toBeNull();
    view.unmount(); await mount();
    expect(displayed()).toEqual([]);
  });

  it("retains the draft and public badges when device storage fails", async () => {
    await mount();
    await click("Hide Familiar +");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
    await click("Save changes");
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.profile_badges.save_failed, { id: "save-toast" }));
    expect(toast.success).not.toHaveBeenCalled();
    expect(displayed()).toEqual(["premium", "verified"]);
    expect(stored()).toBeNull();
    expect(screen.queryByRole("button", { name: "Options for Familiar +" })).toBeNull();
  });

  it("keeps badge preferences out of the third-party request and waits for a successful profile save", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ message: "Unavailable" }), { status: 500 }));
    await mount();
    await click("Show Beta pioneer badge");
    fireEvent.change(screen.getByLabelText("Bio"), { target: { value: "New bio" } });
    await click("Save changes");
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(stored()).toBeNull();
    expect(displayed()).toEqual(["premium", "verified"]);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ bio: "New bio" });
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ ...account, bio: "New bio" }), { status: 200, headers: { "Content-Type": "application/json" } }));
    await click("Save changes");
    await waitFor(() => expect(stored()).toBe(JSON.stringify(["premium", "verified", "pioneer"])));
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ bio: "New bio" });
    expect(toast.success).toHaveBeenCalledTimes(1);
  });
});

describe("device badge preferences", () => {
  it("isolates account preferences and responds to changes in another tab", () => {
    const first = renderHook(() => useProfileBadges(account));
    const second = renderHook(() => useProfileBadges({ ...account, userId: "other-user" }));
    act(() => first.result.current.save(["artist", "premium"]));
    expect(first.result.current.selected).toEqual(["artist", "premium"]);
    expect(second.result.current.selected).toEqual(["premium", "verified"]);
    act(() => { localStorage.setItem(profileBadgeStorageKey(account.userId), JSON.stringify(["bug"])); window.dispatchEvent(new StorageEvent("storage", { key: profileBadgeStorageKey(account.userId) })); });
    expect(first.result.current.selected).toEqual(["bug"]);
    act(() => first.result.current.save([]));
    expect(first.result.current.collection).toEqual(["premium", "verified", "pioneer", "artist", "helper", "bug"]);
  });
  it("removes Familiar + and Verified when their account flags change", () => {
    const hook = renderHook((flags) => useProfileBadges({ ...account, ...flags }), { initialProps: { isPremium: true, isVerified: true } });
    act(() => hook.result.current.save(["premium", "pioneer", "verified"]));
    hook.rerender({ isPremium: false, isVerified: false });
    expect(hook.result.current.selected).toEqual(["pioneer"]);
    expect(hook.result.current.available).toEqual(["pioneer", "artist", "helper", "bug"]);
  });
  it("handles invalid stored data without adding fake awards by default", () => {
    expect(parseProfileBadgePreference("broken", account)).toEqual(["premium", "verified"]);
    expect(parseProfileBadgePreference('[]', account)).toEqual([]);
    expect(parseProfileBadgePreference('["unknown","artist","artist","pioneer","bug","helper"]', account)).toEqual(["artist", "pioneer", "bug"]);
    expect(parseProfileBadgePreference(null, { isPremium: false, isVerified: false })).toEqual([]);
  });
  it("rejects duplicate, excessive, and unavailable badges before persisting", () => {
    expect(() => saveProfileBadgePreference(account, ["artist", "artist"])).toThrow();
    expect(() => saveProfileBadgePreference(account, ["artist", "pioneer", "bug", "helper"])).toThrow();
    expect(() => saveProfileBadgePreference({ ...account, isPremium: false }, ["premium"])).toThrow();
    expect(stored()).toBeNull();
  });
});
