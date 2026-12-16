import { ProfileThoughtDraftContext } from "@/components/layout/profile/thought-draft-context";
import { IconFloppyDisk1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFloppyDisk1";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconEmail1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEmail1";
import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeOpen";
import { IconEyeSlash } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeSlash";
import { IconGlobe } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconGlobe";
import { IconKey1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconKey1";
import { IconLoadingCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLoadingCircle";
import { IconLock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLock";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	type ReactNode,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { removeThought, saveThought } from "@/api/users";
import { PasswordUpdateForm } from "@/components/layout/auth/form/password";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import {
	CharacterCount,
	ProfileRemoveButton,
} from "@/components/layout/profile/profile-fields";

import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupTextArea } from "@/components/ui/input-group";
import { MorphingButtonContent } from "@/components/ui/morphing-button-content";
import { useAuth } from "@/providers/auth";

function ProfileThoughtEditor({
	text,
	setText,
}: {
	text: string | undefined;
	setText: (text: string | undefined) => void;
}) {
	const { user } = useAuth();
	const { t } = useTranslation();
	const client = useQueryClient();
	const id = useId();
	const field = useRef<HTMLTextAreaElement>(null);
	const [remove, setRemove] = useState(false);
	const thought = text ?? user?.thought?.text ?? "";
	const editThought = useMutation({
		mutationFn: async (value: string | null) => {
			if (value === null) await removeThought();
			else await saveThought(value);
		},
		onSuccess: async () => {
			await client.invalidateQueries({ queryKey: ["users"] });
			setText(undefined);
			setRemove(false);
			toast.success(t("community.saved"));
		},
		onError: () => toast.error(t("community.failed")),
	});
	if (!user) return null;
	const saving = editThought.isPending && editThought.variables !== null;
	const canSave = !!thought.trim() && thought.trim() !== user.thought?.text;
	return (
		<section
			data-profile-section="thought"
			aria-labelledby={`${id}-title`}
			className="@container grid min-w-0 gap-4 border-t pt-6"
		>
			<div className="settings-copy flex items-center justify-between gap-3">
				<h3 id={`${id}-title`} className="text-lg font-semibold">
					<label htmlFor={id}>{t("community.thought")}</label>
				</h3>
				<CharacterCount
					id={`${id}-count`}
					length={thought.length}
					limit={500}
				/>
			</div>
			<InputGroup className="rounded-2xl">
				<InputGroupTextArea
					ref={field}
					id={id}
					aria-describedby={`${id}-hint ${id}-count`}
					className="min-h-24 max-h-56"
					maxLength={500}
					placeholder={t("settings.profile.thought_placeholder")}
					disabled={editThought.isPending}
					value={thought}
					onChange={(event) => setText(event.target.value)}
				/>
			</InputGroup>
			<div className="grid items-center gap-3 @md:grid-cols-[minmax(0,1fr)_auto]">
				<p
					id={`${id}-hint`}
					className="icon-row-4 flex gap-2 ps-(--settings-text-inset) text-sm text-muted-foreground"
				>
					<IconGlobe aria-hidden="true" className="size-4" />
					{t("community.thoughtHint")}
				</p>
				<fieldset
					disabled={editThought.isPending}
					className="flex min-w-0 items-center gap-2"
				>
					{user.thought && (
						<ProfileRemoveButton
							label={t("settings.profile.delete_thought")}
							onRequestDelete={() => setRemove(true)}
						/>
					)}
					<Button
						type="button"
						size="responsive-xl"
						variant="secondary"
						className="flex-1 active:translate-y-0!"
						disabled={!canSave || editThought.isPending}
						aria-busy={saving}
						onClick={() => editThought.mutate(thought)}
					>
						<MorphingButtonContent
							active={saving}
							from={{
								label: t("settings.profile.save_thought"),
								icon: <IconFloppyDisk1 />,
							}}
							to={{
								label: t("ui.saving"),
								icon: (
									<IconLoadingCircle
										className={saving ? "animate-spin" : undefined}
									/>
								),
							}}
						/>
					</Button>
				</fieldset>
			</div>
			<ConfirmDialog
				open={remove}
				onOpenChange={setRemove}
				isPending={editThought.isPending}
				title={t("community.thoughtRemove")}
				description={user.thought?.text}
				confirmText={t("ui.delete")}
				confirmIcon={<IconTrashCan aria-hidden="true" />}
				restoreFocus={() => field.current?.focus({ preventScroll: true })}
				onConfirm={() => editThought.mutate(null)}
			/>
		</section>
	);
}

export function ProfileAccountSections({
	email,
	children,
}: {
	email: string;
	children?: ReactNode;
}) {
	// Thoughts have their own save action, but the preview includes unsaved edits.
	const [thoughtDraft, setThoughtDraft] = useState<string>();
	const { t } = useTranslation();
	const id = useId();
	const [revealed, setRevealed] = useState(false);
	const [editingPassword, setEditingPassword] = useState(false);
	const passwordRow = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		if (!editingPassword) return;
		passwordRow.current?.scrollIntoView?.({ block: "start" });
		passwordRow.current?.querySelector("input")?.focus({ preventScroll: true });
	}, [editingPassword]);
	return (
		<>
			<ProfileThoughtDraftContext value={thoughtDraft}>
				{children}
			</ProfileThoughtDraftContext>
			<ProfileThoughtEditor text={thoughtDraft} setText={setThoughtDraft} />
			<section
				data-profile-section="security"
				aria-labelledby={id}
				className="@container grid min-w-0 gap-4 border-t pt-6"
			>
				<h3 id={id} className="ps-(--settings-text-inset) text-lg font-semibold">
					{t("settings.profile.security", "Sign-in & security")}
				</h3>
				<div className="min-w-0 divide-y rounded-3xl border px-4">
					{email && (
						<div className="grid items-center gap-3 py-4 @md:grid-cols-[minmax(0,1fr)_auto]">
							<div className="icon-row-5 flex min-w-0 gap-3 text-sm leading-5">
								<IconEmail1
									aria-hidden="true"
									className="size-5 shrink-0 text-muted-foreground"
								/>
								<div className="row-copy min-w-0">
									<h4 className="font-semibold [text-box-trim:none]">
										{t("settings.account.email.title", "Email address")}
									</h4>
									<p
										id={`${id}-email`}
										className="mt-1 text-sm wrap-anywhere text-muted-foreground"
									>
										{revealed ? email : email.replace(/^[^@]+/, "••••")}
									</p>
								</div>
							</div>
							<Button
								variant="secondary"
								size="responsive-xl"
								className="min-w-0 active:translate-y-0! @max-sm:px-2 @max-sm:text-sm"
								type="button"
								aria-controls={`${id}-email`}
								onClick={() => setRevealed(!revealed)}
							>
								<MorphingButtonContent
									active={revealed}
									from={{
										label: t("settings.account.email.reveal"),
										icon: <IconEyeOpen />,
									}}
									to={{
										label: t("settings.account.email.hide"),
										icon: <IconEyeSlash />,
									}}
								/>
							</Button>
						</div>
					)}
					<div
						ref={passwordRow}
						className="min-w-0 scroll-mt-20 py-4 in-[.settings-dialog]:scroll-mt-0"
					>
						<div className="grid items-center gap-3 @md:grid-cols-[minmax(0,1fr)_auto]">
							<div className="icon-row-5 flex min-w-0 gap-3 text-sm leading-5">
								<IconLock
									aria-hidden="true"
									className="size-5 shrink-0 text-muted-foreground"
								/>
								<div className="row-copy min-w-0">
									<h4 className="font-semibold [text-box-trim:none]">
										{t("settings.account.password.title", "Password")}
									</h4>
									<p className="mt-1 text-sm text-muted-foreground">
										{t("settings.account.password.description")}
									</p>
								</div>
							</div>
							<Button
								type="button"
								variant="secondary"
								size="responsive-xl"
								className="min-w-0 active:translate-y-0! @max-sm:px-2 @max-sm:text-sm"
								aria-expanded={editingPassword}
								aria-controls={`${id}-password`}
								onClick={() => setEditingPassword(!editingPassword)}
							>
								<MorphingButtonContent
									active={editingPassword}
									from={{
										label: t("settings.account.password.change"),
										icon: <IconKey1 />,
									}}
									to={{
										label: t("settings.profile.hide_password_form"),
										icon: <IconCrossMedium />,
									}}
								/>
							</Button>
						</div>
						<div
							className="pt-5"
							id={`${id}-password`}
							hidden={!editingPassword}
						>
							{editingPassword && <PasswordUpdateForm />}
						</div>
					</div>
				</div>
			</section>
		</>
	);
}
