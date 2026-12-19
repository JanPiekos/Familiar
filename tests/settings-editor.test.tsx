import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SettingsProfileEditor } from "@/components/layout/profile/settings-profile-editor";
import { toast } from "sonner";
vi.mock("sonner", () => ({ toast: { loading: vi.fn(() => "save-toast"), success: vi.fn(), info: vi.fn(), error: vi.fn() } }));
vi.mock("react-i18next", async (importOriginal) => ({...await importOriginal<typeof import("react-i18next")>(), useTranslation: () => ({ i18n:{language:"en"},t: (key: string, fallback?: string | Record<string, unknown>) => typeof fallback === "string" ? fallback : key }) }));
vi.mock("@heroui/react", () => ({ Typography: { Paragraph: ({ size: _size, ...props }: any) => <p {...props} /> } }));
vi.mock("@/components/layout/profile/avatar", () => ({ default: () => null }));

const initialValues = { username: "hasira", display_name: "Hasira", bio: "Old bio", avatar_url: "", cover_url: "", accent_color: "" };
function editor(onSubmit: () => Promise<void>) {
 return render(<><SettingsProfileEditor initialValues={initialValues} onSubmit={onSubmit} /><button type="submit" form="profile-settings-form">Save changes</button></>);
}
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("profile settings Save feedback", () => {
 it.each(["Second saved bio", "Old bio"])("saves a second bio edit (%s) against the confirmed baseline", async (nextBio) => {
  const first = { ...initialValues, bio: "First saved bio" };
  const second = { ...initialValues, bio: nextBio };
  const submit = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
  const { rerender } = editor(submit);
  fireEvent.change(screen.getByLabelText("Bio"), { target: { value: first.bio } });
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
  rerender(<><SettingsProfileEditor initialValues={first} onSubmit={submit} /><button type="submit" form="profile-settings-form">Save changes</button></>);
  fireEvent.change(screen.getByLabelText("Bio"), { target: { value: second.bio } });
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(2));
  expect(submit).toHaveBeenNthCalledWith(1, first, initialValues);
  expect(submit).toHaveBeenNthCalledWith(2, second, first);
  expect(toast.info).not.toHaveBeenCalled();
 });

 it("submits from the external footer button, shows loading, then success only when resolved", async () => {
  let resolve!: () => void;
  const submit = vi.fn(() => new Promise<void>((done) => { resolve = done; }));
  editor(submit);
  fireEvent.change(screen.getByLabelText("Bio"), { target: { value: "New bio" } });
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  expect(toast.loading).toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
  expect(document.querySelector("fieldset")?.disabled).toBe(true);
  await act(async () => resolve());
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Profile changes saved.", { id: "save-toast" }));
 });
 it("shows an error toast, retains edits, and allows retry after a failed save", async () => {
  const submit = vi.fn().mockRejectedValueOnce(new Error("Could not save")).mockResolvedValueOnce(undefined);
  editor(submit);
  fireEvent.change(screen.getByLabelText("Bio"), { target: { value: "New bio" } });
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not save", { id: "save-toast" }));
  expect((screen.getByLabelText("Bio") as HTMLTextAreaElement).value).toBe("New bio");
  expect(toast.success).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(toast.success).toHaveBeenCalled());
 });
 it("keeps draft text and its original baseline when a background query refreshes", async () => {
  const submit = vi.fn().mockResolvedValue(undefined);
  const { rerender } = editor(submit);
  fireEvent.change(screen.getByLabelText("Bio"), { target: { value: "My draft" } });
  rerender(<><SettingsProfileEditor initialValues={{ ...initialValues, bio: "Background value" }} onSubmit={submit} /><button type="submit" form="profile-settings-form">Save changes</button></>);
  expect((screen.getByLabelText("Bio") as HTMLTextAreaElement).value).toBe("My draft");
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(submit).toHaveBeenCalledWith(expect.objectContaining({ bio: "My draft" }), initialValues));
 });
 it("uses the confirmed response as the baseline for the next save", async () => {
  const saved = { ...initialValues, bio: "New bio" };
  const submit = vi.fn().mockResolvedValueOnce(saved).mockResolvedValueOnce(null);
  editor(submit);
  fireEvent.change(screen.getByLabelText("Bio"), { target: { value: "New bio" } });
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(toast.info).toHaveBeenCalledWith("No changes to save.", { id: "save-toast" }));
  expect(submit).toHaveBeenLastCalledWith(saved, saved);
  expect(toast.success).toHaveBeenCalledTimes(1);
 });

 it.each([
  ["avatar_url", "Edit profile picture", "Change profile picture", "Remove profile picture"],
  ["cover_url", "Edit cover image", "Change cover image", "Remove cover image"],
 ] as const)("changes %s through its image menu and defers removal until Save", async (field, editLabel, changeLabel, removeLabel) => {
  const images = { ...initialValues, avatar_url: "/avatar.png", cover_url: "/cover.png" };
  const submit = vi.fn().mockResolvedValue(undefined);
  render(<><SettingsProfileEditor initialValues={images} onSubmit={submit} /><button type="submit" form="profile-settings-form">Save changes</button></>);
  const upload = screen.getByLabelText(changeLabel) as HTMLInputElement;
  const picker = vi.spyOn(upload, "click").mockImplementation(() => {});
  fireEvent.click(screen.getByRole("button", { name: editLabel }));
  fireEvent.click(await screen.findByRole("menuitem", { name: changeLabel }));
  expect(picker).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: editLabel }));
  fireEvent.click(await screen.findByRole("menuitem", { name: removeLabel }));
  expect(submit).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(submit).toHaveBeenCalledWith({ ...images, [field]: "" }, images));
  picker.mockRestore();
 });

 it("opens the avatar menu on a completed touch tap and still supports keyboard opening", async () => {
  editor(vi.fn());
  const trigger = screen.getByRole("button", { name: "Edit profile picture" });
  const upload = screen.getByLabelText("Change profile picture") as HTMLInputElement;
  const picker = vi.spyOn(upload, "click").mockImplementation(() => {});

  fireEvent.pointerDown(trigger, { button: 0, pointerType: "touch", ctrlKey: false });
  expect(screen.queryByRole("menu")).toBeNull();
  fireEvent.pointerUp(trigger, { button: 0, pointerType: "touch" });
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole("menuitem", { name: "Change profile picture" }));
  expect(picker).toHaveBeenCalledTimes(1);

  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  expect(await screen.findByRole("menuitem", { name: "Change profile picture" })).toBeDefined();
  expect(screen.queryByRole("menuitem", { name: "Remove profile picture" })).toBeNull();
  picker.mockRestore();
 });
 it("shows validation feedback without calling the save handler", async () => {
  const submit = vi.fn();
  editor(submit);
  fireEvent.change(screen.getByLabelText("Bio"), { target: { value: "x".repeat(151) } });
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Please correct the highlighted fields before saving."));
  expect(submit).not.toHaveBeenCalled();
  expect(toast.loading).not.toHaveBeenCalled();
 });
});
