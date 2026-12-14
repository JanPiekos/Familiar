import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import type { ReactNode } from "react";
import { saveProfileSettings } from "@/hooks/user/save-profile-settings";
import { SettingsProfileEditor } from "@/components/layout/profile/settings-profile-editor";
import en from "@/i18n/en";
import { useUpdateProfile } from "@/hooks/user/use-update-profile";

vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "test-token" }));
const initialValues = { username: "hasira", display_name: "Hasira", bio: "Old bio", avatar_url: "", cover_url: "", accent_color: "" };
const savedUser = { userId: "user-1", username: "hasira", displayName: "Hasira", bio: "New bio", roles: [], socials: [], createdAt: "2026-01-01" };
const fetchMock = vi.fn();
function json(body: unknown, status = 200) {
 return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
beforeEach(() => {
 vi.stubGlobal("fetch", fetchMock);
 vi.stubEnv("VITE_API_URL", "https://example.test/api");
 fetchMock.mockReset();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("settings profile persistence", () => {
 it("saves a bio from the profile editor for an existing two-character handle", async () => {
  const account = { ...initialValues, username: "ki" };
  fetchMock.mockResolvedValue(json({ ...savedUser, username: account.username }));
  const i18n = createInstance();
  await i18n.init({ lng: "en", resources: { en: { translation: en } } });
  render(<I18nextProvider i18n={i18n}>
   <SettingsProfileEditor initialValues={account} onSubmit={async (values, baseline) => {
    await saveProfileSettings({ initialValues: baseline, values });
   }} />
   <button type="submit" form="profile-settings-form">Save changes</button>
  </I18nextProvider>);
  const handle = screen.getByRole("textbox", { name: /^username$/i });
  expect(handle).toHaveProperty("value", "ki");
  expect(handle).toHaveProperty("disabled", false);
  fireEvent.change(screen.getByRole("textbox", { name: "Bio" }), { target: { value: "New bio" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ bio: "New bio" });
  expect(screen.queryByText(/Username must be 3-32/)).toBeNull();
 });
 it.each(["https://example.test", "https://example.test/api", "https://example.test/api/v1"])("sends authenticated PATCH at the v1 path with base %s", async (base) => {
  vi.stubEnv("VITE_API_URL", base);
  fetchMock.mockResolvedValue(json(savedUser));
  await saveProfileSettings({ initialValues, values: { ...initialValues, bio: " New bio " } });
  const [url, request] = fetchMock.mock.calls[0];
  expect(url).toBe("https://example.test/api/v1/users/me");
  expect(request.method).toBe("PATCH");
  expect(request.headers.get("Authorization")).toBe("Bearer test-token");
  expect(JSON.parse(request.body)).toEqual({ bio: "New bio" });
 });
 it("does not send an empty PATCH when nothing changed", async () => {
  expect(await saveProfileSettings({ initialValues, values: { ...initialValues } })).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
 });
 it("does not accept a 200 response that still contains the old bio", async () => {
  fetchMock.mockResolvedValue(json({ ...savedUser, bio: initialValues.bio }));
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData(["users", "me"], { bio: "Old bio" });
  const { result } = renderHook(useUpdateProfile, { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await act(async () => { await expect(result.current.mutateAsync({ initialValues, values: { ...initialValues, bio: "New bio" } })).rejects.toThrow("different bio"); });
  expect(client.getQueryData(["users", "me"])).toEqual({ bio: "Old bio" });
  client.clear();
 });

 it("clears bio using an empty string and omits unchanged media", async () => {
  fetchMock.mockResolvedValue(json({ ...savedUser, bio: "" }));
  await saveProfileSettings({ initialValues, values: { ...initialValues, bio: "" } });
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ bio: "" });
 });
 it("uploads and polls an image, then PATCHes the multimedia ID rather than the job ID or preview", async () => {
  vi.useFakeTimers();
  fetchMock.mockResolvedValueOnce(json([{ jobId: "job-1", status: "pending" }], 202))
   .mockResolvedValueOnce(json({ jobId: "job-1", status: "completed", fullSizeId: "image-1" }))
   .mockResolvedValueOnce(json(savedUser));
  const pending = saveProfileSettings({ initialValues, values: { ...initialValues, avatar_url: "data:image/png;base64,YQ==" } });
  await vi.advanceTimersByTimeAsync(750);
  await pending;
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
   "https://example.test/api/v1/media/upload", "https://example.test/api/v1/media/jobs/job-1", "https://example.test/api/v1/users/me",
  ]);
  expect(fetchMock.mock.calls[0][1].body.get("files")).toBeInstanceOf(Blob);
  expect(fetchMock.mock.calls[0][1].headers.has("Content-Type")).toBe(false);
  expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ avatarMultimediaId: "image-1" });
 });
 it("stops immediately on media processing failure without PATCHing", async () => {
  fetchMock.mockResolvedValueOnce(json([{ jobId: "job-1", status: "failed", errorMessage: "Invalid image" }], 202));
  await expect(saveProfileSettings({ initialValues, values: { ...initialValues, cover_url: "data:image/png;base64,YQ==" } })).rejects.toThrow("Invalid image");
  expect(fetchMock).toHaveBeenCalledTimes(1);
 });
 it("rejects invalid form data before making requests", async () => {
  await expect(saveProfileSettings({ initialValues, values: { ...initialValues, bio: "x".repeat(151) } })).rejects.toThrow();
  expect(fetchMock).not.toHaveBeenCalled();
 });
 it("saves the profile first and sends a separate PUT only for a changed username",async()=>{
 fetchMock.mockResolvedValueOnce(json(savedUser)).mockResolvedValueOnce(json({username:"new_artist"}));
 const result = await saveProfileSettings({ initialValues, values: { ...initialValues, bio: "New bio", username: "new_artist" } });
 expect(fetchMock.mock.calls.map(([url,request])=>[url,request.method,JSON.parse(request.body)])).toEqual([
  ["https://example.test/api/v1/users/me","PATCH",{bio:"New bio"}],
  ["https://example.test/api/v1/users/me/username","PUT",{username:"new_artist"}],
 ]);
 expect(result).toMatchObject({username:"new_artist",bio:"New bio"});
 });
 it("rejects invalid changes before a PATCH and skips the rename on failed profile saves",async()=>{
 await expect(saveProfileSettings({initialValues,values:{...initialValues,username:"xx",bio:"New bio"}})).rejects.toThrow("Username");
 expect(fetchMock).not.toHaveBeenCalled();
 fetchMock.mockResolvedValueOnce(json({},400));
 await expect(saveProfileSettings({initialValues,values:{...initialValues,username:"new_artist",bio:"New bio"}})).rejects.toThrow("400");
 expect(fetchMock).toHaveBeenCalledTimes(1);
 });
 it("saves only a changed username and moves the cached user to the new handle",async()=>{
 const client=new QueryClient();
 const previous={...savedUser,bio:"Old bio",avatarPath:null,coverPath:null,accentColor:null,pronouns:null,isVerified:false,isPremium:false};
 client.setQueryData(["users","username","hasira"],previous);
 const {result}=renderHook(()=>useUpdateProfile(previous),{wrapper:({children}:{children:ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>});
 fetchMock.mockResolvedValueOnce(json({username:"new_artist"}));
 await act(async()=>{await result.current.mutateAsync({initialValues,values:{...initialValues,username:"new_artist"}})});
 expect(fetchMock).toHaveBeenCalledTimes(1);
 expect(fetchMock.mock.calls[0][1].method).toBe("PUT");
 expect(client.getQueryData(["users","username","hasira"])).toBeUndefined();
 for(const key of [["users","username","new_artist"],["users","session","user-1"],["users","id","user-1"]])
 expect(client.getQueryData(key)).toMatchObject({username:"new_artist",bio:"Old bio"});
 client.clear();
 });
 it("keeps a confirmed profile edit after a rename conflict, retries only the PUT and explains cooldowns",async()=>{
 const i18n=createInstance();
 await i18n.init({lng:"en",resources:{en:{translation:en}}});
 const client=new QueryClient();
 function Editor(){
  const save=useUpdateProfile();
  return <SettingsProfileEditor initialValues={initialValues} onSubmit={async(values,baseline)=>{await save.mutateAsync({values,initialValues:baseline})}}/>;
 }
 render(<I18nextProvider i18n={i18n}><QueryClientProvider client={client}><Editor/><button form="profile-settings-form" type="submit">Save</button></QueryClientProvider></I18nextProvider>);
 const handle=screen.getByRole("textbox",{name:/^username$/i});
 const save=screen.getByText("Save");
 fireEvent.change(screen.getByLabelText("Bio"),{target:{value:"New bio"}});
 fireEvent.change(handle,{target:{value:"x"}});
 fireEvent.click(save);
 await screen.findByText(en.community.nameRules);
 expect(fetchMock).not.toHaveBeenCalled();
 fireEvent.change(handle,{target:{value:"new_artist"}});
 fetchMock.mockResolvedValueOnce(json(savedUser)).mockResolvedValueOnce(json({},409));
 fireEvent.click(save);
 await screen.findByText(/Your profile changes were saved.*taken or reserved/);
 expect(client.getQueryData(["users","session","user-1"])).toMatchObject({username:"hasira",bio:"New bio"});
 expect(handle).toHaveProperty("value","new_artist");
 fireEvent.change(handle,{target:{value:"artist_2"}});
 fetchMock.mockResolvedValueOnce(json({nextAllowedAt:"2030-01-02T00:00:00Z"},429));
 fireEvent.click(save);
 await screen.findByText(/You can change your username after/);
 expect(fetchMock.mock.calls.map(([,req])=>req.method)).toEqual(["PATCH","PUT","PUT"]);
 expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({username:"artist_2"});
 client.clear();
 });
 it("keeps profile-only changes in one PATCH",async()=>{
 fetchMock.mockResolvedValueOnce(json({...savedUser,displayName:"Other"}))
 await saveProfileSettings({initialValues,values:{...initialValues,display_name:"Other",bio:"New bio",pronouns:"  He/Him ",spokenLanguages:[{locale:"en",experience:"native"}]}})
 expect(fetchMock).toHaveBeenCalledTimes(1)
 expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({displayName:"Other",bio:"New bio",pronouns:"He/Him",spokenLanguages:[{locale:"en",experience:"native"}]})
 });
 it("never sends null to pretend that a saved avatar was deleted", async () => {
  await expect(saveProfileSettings({ initialValues: { ...initialValues, avatar_url: "/old.png" }, values: initialValues })).rejects.toThrow("Removing an existing avatar");
  expect(fetchMock).not.toHaveBeenCalled();
 });
 it("updates own, ID, and public username caches after a successful save", async () => {
  fetchMock.mockResolvedValue(json(savedUser));
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const { result } = renderHook(useUpdateProfile, { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await act(async () => { await result.current.mutateAsync({ initialValues, values: { ...initialValues, bio: "New bio" } }); });
  for (const key of [["users", "me"], ["users", "id", "user-1"], ["users", "username", "hasira"]]) {
   expect(client.getQueryData(key)).toMatchObject({ bio: "New bio" });
  }
  client.clear();
 });
 it("preserves cached profile on PATCH failure and rejects the mutation", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockResolvedValue(json({ message: "Not allowed" }, 403));
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData(["users", "me"], { bio: "Old bio" });
  const { result } = renderHook(useUpdateProfile, { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await act(async () => { await expect(result.current.mutateAsync({ initialValues, values: { ...initialValues, bio: "New bio" } })).rejects.toThrow("403"); });
  expect(client.getQueryData(["users", "me"])).toEqual({ bio: "Old bio" });
  client.clear();
 });
});
