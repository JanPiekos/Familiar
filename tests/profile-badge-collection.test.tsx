import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import en from "@/i18n/en";
import pl from "@/i18n/pl";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ProfileBadgeCollectionPreview } from "@/components/layout/profile/badge-collection";
import { ProfileBadgePicker } from "@/components/layout/profile/badge-editor";
import { PROFILE_BADGE_CATALOG } from "@/components/layout/profile/badge-showcase";
import { PROFILE_BADGE_IDS, type ProfileBadgeId } from "@/lib/profile-badges";

// Model a future larger collection without adding unearned awards to real profiles.
const catalog = PROFILE_BADGE_CATALOG as Record<string, unknown>;
const expanded = ["helper", "premium", "bug", "verified", "pioneer", "artist", "mentor", "curator"] as ProfileBadgeId[];
beforeEach(() => {
  catalog.mentor = { ...PROFILE_BADGE_CATALOG.helper, category: "community", label: "Community mentor", description: "Sharing experience.", detail: "Recognized for guiding new community members." };
  catalog.curator = { ...PROFILE_BADGE_CATALOG.artist, category: "achievements", label: "Art curator", description: "Collecting creative work.", detail: "Celebrating great artwork." };
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => { cleanup(); delete catalog.mentor; delete catalog.curator; vi.unstubAllGlobals(); });

async function show(children: ReactNode, locale = "en") {
  const i18n = createInstance();
  await i18n.init({ lng: locale, resources: { en: { translation: en }, pl: { translation: pl } }, interpolation: { escapeValue: false } });
  return render(<I18nextProvider i18n={i18n}>{children}</I18nextProvider>);
}
const labels = (list: HTMLElement) => within(list).getAllByRole("listitem").map(el => el.querySelector("[data-badge-id]")?.getAttribute("aria-label"));

describe("full badge collection", () => {
  it("previews at most six, opens all badges, combines search and categories, and clears empty results", async () => {
    await show(<ProfileBadgeCollectionPreview ids={expanded} displayName="Mika" />);
    expect(labels(screen.getByRole("list", { name: "All badges" }))).toEqual(["Kindred spirit", "Familiar +", "Bug hunter", "Verified", "Beta pioneer", "Founding artist"]);
    const trigger = screen.getByRole("button", { name: "View all badges (8)" });
    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Badge collection" });
    const results = within(dialog).getByRole("region", { name: "Badge collection results" });
    expect(labels(within(results).getByRole("list"))).toHaveLength(8);
    fireEvent.change(within(dialog).getByRole("searchbox"), { target: { value: "  CURATOR  " } });
    expect(labels(within(results).getByRole("list"))).toEqual(["Art curator"]);
    fireEvent.click(within(dialog).getByRole("button", { name: "Membership" }));
    expect(within(results).queryByRole("list")).toBeNull();
    expect(within(results).getByText(en.profile_badges.browse.no_results)).toBeDefined();
    fireEvent.click(within(results).getByRole("button", { name: "Clear filters" }));
    expect(labels(within(results).getByRole("list"))).toHaveLength(8);
    fireEvent.click(within(dialog).getByRole("button", { name: "Community" }));
    expect(labels(within(results).getByRole("list"))).toEqual(["Kindred spirit", "Beta pioneer", "Community mentor"]);
    fireEvent.change(within(dialog).getByRole("searchbox"), { target: { value: "closed beta" } });
    expect(labels(within(results).getByRole("list"))).toEqual(["Beta pioneer"]);
    expect(within(dialog).getByRole("status").textContent).toBe("1 of 8 badges");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close badge collection" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(within(screen.getByRole("list", { name: "All badges" })).getAllByRole("listitem")).toHaveLength(6);
  });

  it("returns to the still-open About me dialog after closing the full collection", async () => {
    await show(<Dialog defaultOpen><DialogContent showCloseButton={false}><DialogTitle>About me</DialogTitle><DialogDescription>About Mika</DialogDescription><ProfileBadgeCollectionPreview ids={expanded} displayName="Mika" /></DialogContent></Dialog>);
    const trigger = screen.getByRole("button", { name: "View all badges (8)" });
    fireEvent.click(trigger);
    const collection = await screen.findByRole("dialog", { name: "Badge collection" });
    fireEvent.keyDown(collection, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Badge collection" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "About me" })).toBeDefined();
    expect(document.activeElement).toBe(trigger);
  });

  it("searches translated badge names and descriptions in Polish", async () => {
    await show(<ProfileBadgeCollectionPreview ids={[...PROFILE_BADGE_IDS]} displayName="Mika" />, "pl");
    fireEvent.click(screen.getByRole("button", { name: "Zobacz wszystkie odznaki (6)" }));
    const dialog = await screen.findByRole("dialog", { name: "Kolekcja odznak" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Osiągnięcia" }));
    fireEvent.change(within(dialog).getByRole("searchbox"), { target: { value: "ulepszac" } });
    const results = within(dialog).getByRole("region", { name: "Wyniki wyszukiwania odznak" });
    expect(labels(within(results).getByRole("list"))).toEqual(["Łowca błędów"]);
  });
});

function SettingsPicker({ onChange }: { onChange: (ids: ProfileBadgeId[]) => void }) {
  const [value, setValue] = useState<ProfileBadgeId[]>(["premium", "verified", "helper"]);
  return <ProfileBadgePicker value={value} available={[...PROFILE_BADGE_IDS]} displayName="Mika" localPreview onChange={ids => { setValue(ids); onChange(ids); }} />;
}

describe("pinned choices in badge settings", () => {
  it("keeps the three choices and their order while filtering, replacing, and reordering", async () => {
    const onChange = vi.fn();
    await show(<SettingsPicker onChange={onChange} />);
    const pinned = screen.getByRole("group", { name: "Pinned profile badges" });
    const chosen = () => within(pinned).getAllByRole("button", { name: /^Replace / }).map(el => el.getAttribute("aria-label"));
    const results = screen.getByRole("region", { name: "Available badge results" });
    expect(pinned.contains(results)).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Achievements" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "bug" } });
    expect(chosen()).toEqual(["Replace Familiar +", "Replace Verified", "Replace Kindred spirit"]);
    expect(within(results).getAllByRole("button").map(el => el.getAttribute("aria-label"))).toEqual(["Show Bug hunter badge"]);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(within(results).getByRole("button", { name: "Show Bug hunter badge" }));
    fireEvent.click(within(pinned).getByRole("button", { name: "Replace Verified" }));
    expect(chosen()).toEqual(["Replace Familiar +", "Replace Bug hunter", "Replace Kindred spirit"]);
    expect(onChange).toHaveBeenLastCalledWith(["premium", "bug", "helper"]);
    expect(within(results).getByText(en.profile_badges.browse.no_results)).toBeDefined();
    fireEvent.keyDown(within(pinned).getByRole("button", { name: "Options for Bug hunter" }), { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Move Bug hunter earlier" }));
    await waitFor(() => expect(chosen()).toEqual(["Replace Bug hunter", "Replace Familiar +", "Replace Kindred spirit"]));
    expect(onChange).toHaveBeenLastCalledWith(["bug", "premium", "helper"]);
    fireEvent.click(within(results).getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("searchbox").getAttribute("value")).toBe("");
    expect(screen.getByRole("button", { name: "All" }).getAttribute("aria-pressed")).toBe("true");
    expect(within(results).getAllByRole("button").map(el => el.getAttribute("aria-label"))).toEqual(["Show Verified badge", "Show Beta pioneer badge", "Show Founding artist badge"]);
    expect(chosen()).toHaveLength(3);
  });
});
