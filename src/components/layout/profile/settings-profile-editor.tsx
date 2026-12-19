import { formatTimestamp } from "@/lib/formatters";
import { IconAt } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconAt";
import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import { useForm } from "@tanstack/react-form";
import {
	type ChangeEvent,
	type RefObject,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { usernameAvailability } from "@/api/users";
import UserAvatar from "@/components/layout/profile/avatar";
import type { ProfileEditorValues } from "@/components/layout/profile/profile-editor";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupTextArea,
} from "@/components/ui/input-group";
import { PROFILE_COVER_CLASS_NAME } from "@/lib/image-crop";
import { paymentLinksSchema } from "@/lib/payment-methods";
import {
	availableProfileBadges,
	equalProfileBadges,
} from "@/lib/profile-badges";
import {
	profileError,
	UsernameSaveError,
	usernameErrorMessage,
} from "@/lib/profile-error";
import { cn } from "@/lib/utils";
import {
	languagesSchema,
	PROFILE_LIMITS,
	profileLinksSchema,
	profileSettingsSchema,
	validProfileUsername,
	validZone,
} from "@/schemas/user/profile";
import type { TUserProfile } from "@/types/user";
import { PaymentLinkFields } from "../modal/profile/settings/payment-links-preview";
import { ProfileBadgePicker } from "./badge-editor";
import { BadgeNameMarks } from "./badge-showcase";
import { TimeZoneCombobox } from "./profile-combobox";
import { CharacterCount } from "./profile-fields";
import { useProfileImageCrop } from "./profile-image-crop-dialog";
import { ProfileImageMenu } from "./profile-image-menu";
import { ProfileLinksEditor } from "./profile-links-editor";
import { SettingsProfilePreview } from "./settings-profile-preview";
import { SpokenLanguagesEditor } from "./spoken-languages-editor";

const EMPTY_PROFILE_VALUES: ProfileEditorValues = {
	avatar_url: "",
	cover_url: "",
	display_name: "",
	username: "",
	bio: "",
	accent_color: "",
};

interface SettingsProfileEditorProps {
	badgeUser?: TUserProfile | null;
	initialValues?: ProfileEditorValues;
	displayNameRef?: RefObject<HTMLInputElement | null>;
	bioClassName?: string;
	onSubmit?: (
		values: ProfileEditorValues,
		initialValues: ProfileEditorValues,
	) =>
		| void
		| ProfileEditorValues
		| null
		| Promise<void | ProfileEditorValues | null>;
}

type UsernameCheckResult = Awaited<ReturnType<typeof usernameAvailability>>;

function watchUsername(
	name: string,
	onResult: (value: UsernameCheckResult) => void,
	onError: () => void,
) {
	const controller = new AbortController();
	let timer = window.setTimeout(check, 350);
	async function check() {
		try {
			const response = await usernameAvailability(name, controller.signal);
			if (controller.signal.aborted) return;
			onResult(response);
			const delay = Date.parse(response.nextAllowedAt ?? "") - Date.now();
			if (delay > 0) timer = window.setTimeout(check, delay + 500);
		} catch {
			if (!controller.signal.aborted) onError();
		}
	}
	return () => {
		controller.abort();
		window.clearTimeout(timer);
	};
}

function useUsernameCheck(userId?: string) {
	const { t, i18n } = useTranslation();
	const [name, setName] = useState("");
	const [result, setResult] = useState<UsernameCheckResult>();
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		if (!userId || !name) return;
		return watchUsername(name, setResult, () => setFailed(true));
	}, [name, userId]);

	function checkName(next: string) {
		if (next === name) return;
		setName(next);
		setResult(undefined);
		setFailed(false);
	}
	const blocked =
		result?.nextAllowedAt && Date.parse(result.nextAllowedAt) > Date.now()
			? t("community.cooldown", {
					time: formatTimestamp(result.nextAllowedAt, i18n.language),
				})
			: result?.available === false
				? t("community.taken")
				: undefined;
	const status =
		!name || !userId
			? undefined
			: failed
				? t("community.failed")
				: result
					? t("community.available")
					: t("ui.loading");
	return { name, checkName, blocked, status };
}

export function SettingsProfileEditor({
	badgeUser,
	initialValues,
	displayNameRef,
	bioClassName,
	onSubmit,
}: SettingsProfileEditorProps) {
	const { t } = useTranslation();
	const bioFormatId = useId();
	const fieldId = useId();
	const maxBio = initialValues?.isPremium
		? PROFILE_LIMITS.premiumBio
		: PROFILE_LIMITS.bio;
	const editor = useProfileEditorForm({ initialValues, badgeUser, onSubmit });
	const { form, handleFileChange, submitError, attempted, cropDialog } = editor;

	return (
		<form
			id="profile-settings-form"
			data-profile-section="details"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				void form.handleSubmit();
			}}
		>
			{cropDialog}
			{submitError && (
				<p role="alert" className="settings-copy mb-4 text-sm text-destructive">
					{submitError}
				</p>
			)}
			<form.Subscribe selector={(state) => state.isSubmitting}>
				{(isSubmitting) => (
					<fieldset disabled={isSubmitting} className="min-w-0 border-0 p-0">
						<form.Subscribe selector={(state) => state.values}>
							{(values) => {
								return (
									<div className="flex flex-col gap-6">
										<EditorProfileHeader
											values={values}
											badgeUser={badgeUser}
											isSubmitting={isSubmitting}
											handleFileChange={handleFileChange}
											onRemove={(field) => form.setFieldValue(field, "")}
										/>

										<FieldGroup>
											<h3 className="text-lg font-semibold">
												{t("settings.profile.details", "Profile details")}
											</h3>
											<form.Field name="display_name">
												{(field) => {
													const isInvalid =
														field.state.meta.isTouched &&
														!field.state.meta.isValid;

													return (
														<Field data-invalid={isInvalid}>
															<div className="settings-copy flex items-center justify-between gap-2">
																<FieldLabel htmlFor={field.name}>
																	{t("auth.display_name.label", "Display name")}
																</FieldLabel>
																<CharacterCount
																	id={fieldId + "-name-count"}
																	length={field.state.value.length}
																	limit={PROFILE_LIMITS.displayName}
																/>
															</div>
															<InputGroup>
																<InputGroupAddon>
																	<IconUser />
																</InputGroupAddon>
																<InputGroupInput
																	maxLength={PROFILE_LIMITS.displayName}
																	aria-describedby={fieldId + "-name-count"}
																	id={field.name}
																	name={field.name}
																	value={field.state.value}
																	onBlur={field.handleBlur}
																	onChange={(event) =>
																		field.handleChange(event.target.value)
																	}
																	aria-invalid={isInvalid}
																	placeholder={t(
																		"auth.display_name.placeholder",
																		"Display name",
																	)}
																	ref={displayNameRef}
																/>
															</InputGroup>
															{isInvalid ? (
																<FieldError errors={field.state.meta.errors} />
															) : null}
														</Field>
													);
												}}
											</form.Field>

											<UsernameField editor={editor} fieldId={fieldId} />

											<form.Field name="bio">
												{(field) => {
													const isInvalid =
														field.state.meta.isTouched &&
														!field.state.meta.isValid;

													return (
														<Field data-invalid={isInvalid}>
															<FieldLabel htmlFor={field.name}>
																{t("auth.bio.label", "Bio")}
															</FieldLabel>
															<InputGroup className="rounded-2xl">
																<InputGroupTextArea
																	id={field.name}
																	name={field.name}
																	value={field.state.value ?? ""}
																	onBlur={field.handleBlur}
																	onChange={(event) =>
																		field.handleChange(event.target.value)
																	}
																	aria-invalid={isInvalid}
																	className={bioClassName}
																	aria-describedby={
																		bioFormatId + " " + bioFormatId + "-count"
																	}
																	placeholder={t(
																		"auth.bio.placeholder",
																		"Tell us about yourself...",
																	)}
																	maxLength={maxBio}
																/>
															</InputGroup>
															<div className="settings-copy flex items-start justify-between gap-3 text-xs text-muted-foreground">
																<span id={bioFormatId}>
																	{t("auth.bio.format_hint")}
																</span>
																<CharacterCount
																	id={bioFormatId + "-count"}
																	length={field.state.value?.length ?? 0}
																	limit={maxBio}
																/>
															</div>
															{isInvalid ? (
																<FieldError errors={field.state.meta.errors} />
															) : null}
														</Field>
													);
												}}
											</form.Field>
											<div className="grid min-w-0 gap-4 sm:grid-cols-2">
												<Field className="min-w-0">
													<div className="settings-copy flex items-center justify-between gap-2">
														<FieldLabel htmlFor={fieldId + "-pronouns"}>
															{t("components.profile.info.pronouns")}
														</FieldLabel>
														<CharacterCount
															id={fieldId + "-pronouns-count"}
															length={values.pronouns?.length ?? 0}
															limit={PROFILE_LIMITS.pronouns}
														/>
													</div>
													<InputGroup className="h-12">
														<InputGroupInput
															id={fieldId + "-pronouns"}
															aria-describedby={fieldId + "-pronouns-count"}
															maxLength={PROFILE_LIMITS.pronouns}
															value={values.pronouns ?? ""}
															onChange={(event) =>
																form.setFieldValue(
																	"pronouns",
																	event.target.value,
																)
															}
														/>
													</InputGroup>
												</Field>
												<Field className="min-w-0">
													<FieldLabel htmlFor={fieldId + "-zone"}>
														{t("settings.language.time_zone.label")}
													</FieldLabel>
													<TimeZoneCombobox
														id={fieldId + "-zone"}
														value={values.timeZone ?? ""}
														onChange={(zone) =>
															form.setFieldValue("timeZone", zone)
														}
													/>
													{attempted &&
														values.timeZone?.trim() &&
														!validZone(values.timeZone.trim()) && (
															<p
																role="alert"
																className="text-sm text-destructive"
															>
																{t("community.zoneError")}
															</p>
														)}
												</Field>
											</div>
											<SpokenLanguagesEditor
												rows={values.spokenLanguages ?? []}
												onChange={(rows) =>
													form.setFieldValue("spokenLanguages", rows)
												}
												invalid={
													attempted &&
													!languagesSchema.safeParse(
														values.spokenLanguages ?? [],
													).success
												}
											/>
										</FieldGroup>
										<ProfileExtras
											{...{
												paymentsOpen: editor.paymentsOpen,
												setPaymentsOpen: editor.setPaymentsOpen,
												badgeUser,
												values,
												form,
												attempted,
												isSubmitting,
											}}
										/>
									</div>
								);
							}}
						</form.Subscribe>
					</fieldset>
				)}
			</form.Subscribe>
		</form>
	);
}

function useProfileEditorForm({
	initialValues,
	badgeUser,
	onSubmit,
}: Pick<
	SettingsProfileEditorProps,
	"initialValues" | "badgeUser" | "onSubmit"
>) {
	const { t, i18n } = useTranslation();
	const [renameError, setRenameError] = useState<string>();
	const usernameCheck = useUsernameCheck(badgeUser?.userId);
	const [attempted, setAttempted] = useState(false);
	const { requestCrop, cropDialog } = useProfileImageCrop();
	const [submitError, setSubmitError] = useState<string | null>(null);
	const submittingRef = useRef(false);
	// Keep the edit baseline stable when background profile queries refresh.
	const baselineRef = useRef(initialValues ?? EMPTY_PROFILE_VALUES);
	const validateUsername = ({ value }: { value: string }) =>
		validProfileUsername(value, baselineRef.current.username)
			? undefined
			: t("community.nameRules");
	const [paymentsOpen, setPaymentsOpen] = useState(false);
	const form = useForm({
		defaultValues: baselineRef.current,
		validators: {
			onSubmit: profileSettingsSchema,
			onChange: profileSettingsSchema,
			onBlur: profileSettingsSchema,
		},
		onSubmitInvalid: () => {
			setAttempted(true);
			if (
				!paymentLinksSchema.safeParse(form.state.values.paymentLinks ?? [])
					.success
			)
				setPaymentsOpen(true);
			toast.error(
				t(
					"settings.profile.validation_failed",
					"Please correct the highlighted fields before saving.",
				),
			);
		},
		onSubmit: async ({ value, formApi }) => {
			if (submittingRef.current) return;
			if (
				usernameCheck.blocked &&
				usernameCheck.name === value.username.trim()
			) {
				toast.error(usernameCheck.blocked);
				return;
			}
			submittingRef.current = true;
			setSubmitError(null);
			setRenameError(undefined);
			const toastId = toast.loading(
				t("settings.profile.saving", "Saving profile…"),
			);
			try {
				if (!onSubmit) {
					throw new Error(
						t(
							"settings.profile.save_unavailable",
							"Saving profile changes is not available yet.",
						),
					);
				}
				const parsed = profileSettingsSchema.parse(value);
				const saved = await onSubmit(parsed, baselineRef.current);
				const nextValues = saved ?? parsed;
				baselineRef.current = nextValues;
				formApi.reset(nextValues);
				usernameCheck.checkName("");
				setAttempted(false);
				if (saved === null) {
					toast.info(t("settings.profile.no_changes", "No changes to save."), {
						id: toastId,
					});
				} else {
					toast.success(t("settings.profile.saved", "Profile changes saved."), {
						id: toastId,
					});
				}
			} catch (error) {
				if (error instanceof UsernameSaveError) {
					const reason = usernameErrorMessage(error.cause, t, i18n.language);
					const message = error.savedProfile
						? t("community.profileSavedRenameFailed") + " " + reason
						: reason;
					if (error.savedProfile) {
						// A retry must not upload images or send the confirmed profile changes twice.
						const previous = baselineRef.current;
						baselineRef.current = {
							...profileSettingsSchema.parse(value),
							username: previous.username,
							featured_badges: previous.featured_badges,
						};
					}
					setRenameError(message);
					toast.error(message, { id: toastId });
					return;
				}
				const message = profileError(error, t);
				toast.error(message, { id: toastId });
				setSubmitError(message);
			} finally {
				submittingRef.current = false;
			}
		},
	});

	useEffect(() => {
		const hasEdits = (
			Object.keys(baselineRef.current) as Array<keyof ProfileEditorValues>
		).some((field) =>
			field === "featured_badges"
				? !equalProfileBadges(
						form.state.values.featured_badges,
						baselineRef.current.featured_badges,
					)
				: form.state.values[field] !== baselineRef.current[field],
		);
		if (submittingRef.current || hasEdits) return;
		baselineRef.current = initialValues ?? EMPTY_PROFILE_VALUES;
		form.reset(baselineRef.current);
	}, [form, initialValues]);

	function handleFileChange(
		event: ChangeEvent<HTMLInputElement>,
		field: "avatar_url" | "cover_url",
	) {
		const file = event.target.files?.[0];
		if (!file) return;

		requestCrop(
			file,
			field === "avatar_url" ? "avatar" : "cover",
			({ dataUrl }) => {
				form.setFieldValue(field, dataUrl);
			},
		);
		event.target.value = "";
	}
	return {
		paymentsOpen,
		setPaymentsOpen,
		form,
		handleFileChange,
		submitError,
		attempted,
		cropDialog,
		renameError,
		setRenameError,
		usernameCheck,
		baselineRef,
		validateUsername,
	};
}
type Editor = ReturnType<typeof useProfileEditorForm>;

function EditorProfileHeader({
	values,
	badgeUser,
	isSubmitting,
	handleFileChange,
	onRemove,
}: {
	values: ProfileEditorValues;
	badgeUser: SettingsProfileEditorProps["badgeUser"];
	isSubmitting: boolean;
	handleFileChange: Editor["handleFileChange"];
	onRemove: (field: "avatar_url" | "cover_url") => void;
}) {
	const { t } = useTranslation();
	const previewUser = {
		userId: badgeUser?.userId,
		isPremium: badgeUser?.isPremium,
		avatarPath: values.avatar_url || null,
		displayName: values.display_name,
		username: values.username,
		accentColor: values.accent_color || null,
	};
	return (
		<div className="relative -mx-4 -mt-4 w-[calc(100%+2rem)] sm:-mx-6 sm:-mt-6 sm:w-[calc(100%+3rem)] md:mx-0 md:mt-0 md:w-full">
			<div
				className={cn(
					"relative w-full overflow-hidden bg-surface-3 md:rounded-3xl",
					PROFILE_COVER_CLASS_NAME,
				)}
			>
				{values.cover_url ? (
					<img
						src={values.cover_url}
						alt=""
						className="size-full object-cover"
					/>
				) : (
					<div className="flex size-full items-center justify-center text-xs text-muted-foreground/50">
						{t("settings.profile.no_cover", "No cover image")}
					</div>
				)}
				<ProfileImageMenu
					kind="cover"
					hasImage={Boolean(values.cover_url)}
					disabled={isSubmitting}
					onChange={(event) => handleFileChange(event, "cover_url")}
					onRemove={() => onRemove("cover_url")}
				/>
			</div>
			<div className="pointer-events-none relative z-10 -mt-12 px-4 sm:px-6 md:px-4">
				<div className="pointer-events-auto size-24 rounded-full ring-6 ring-surface-2">
					<div className="relative flex size-full items-center justify-center rounded-full">
						<UserAvatar user={previewUser} size="2xl" />
						<ProfileImageMenu
							kind="avatar"
							hasImage={Boolean(values.avatar_url)}
							disabled={isSubmitting}
							onChange={(event) => handleFileChange(event, "avatar_url")}
							onRemove={() => onRemove("avatar_url")}
						/>
					</div>
				</div>
				<div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
					<div className="min-w-0 max-w-full">
						<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-2xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">
							{values.display_name ||
								t("settings.profile.display_name", "Display name")}
							{badgeUser && (
								<BadgeNameMarks ids={values.featured_badges ?? []} />
							)}
						</div>
						<p className="mt-1 text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">
							@{values.username || t("settings.profile.username", "username")}
						</p>
					</div>
					{badgeUser && (
						<SettingsProfilePreview user={badgeUser} values={values} />
					)}
				</div>
			</div>
		</div>
	);
}

function UsernameField({
	editor,
	fieldId,
}: {
	editor: Editor;
	fieldId: string;
}) {
	const { t } = useTranslation();
	const {
		form,
		renameError,
		setRenameError,
		usernameCheck,
		baselineRef,
		validateUsername,
	} = editor;
	return (
		<form.Field
			name="username"
			validators={{
				onChange: validateUsername,
				onSubmit: validateUsername,
			}}
		>
			{(field) => {
				const changed =
					field.state.value.trim() !== baselineRef.current.username.trim();
				const checked =
					changed && usernameCheck.name === field.state.value.trim();
				const error =
					renameError ||
					(checked && usernameCheck.blocked) ||
					(changed && !field.state.meta.isValid
						? t("community.nameRules")
						: null);
				const helpId = fieldId + "-username-help";
				const countId = fieldId + "-username-count";
				return (
					<Field data-invalid={!!error}>
						<div className="settings-copy flex items-center justify-between gap-2">
							<FieldLabel htmlFor={field.name}>
								{t("auth.username.label", "Username")}
							</FieldLabel>
							<CharacterCount
								id={countId}
								length={field.state.value.length}
								limit={32}
							/>
						</div>
						<InputGroup>
							<InputGroupAddon>
								<IconAt />
							</InputGroupAddon>
							<InputGroupInput
								id={field.name}
								name={field.name}
								maxLength={32}
								aria-describedby={changed ? countId + " " + helpId : countId}
								autoCapitalize="none"
								spellCheck={false}
								autoComplete="off"
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(event) => {
									setRenameError(undefined);
									const next = event.target.value.trim();
									usernameCheck.checkName(
										next !== baselineRef.current.username.trim() &&
											validProfileUsername(next, baselineRef.current.username)
											? next
											: "",
									);
									field.handleChange(event.target.value);
								}}
								aria-invalid={!!error}
								placeholder={t("auth.username.placeholder", "Username")}
							/>
						</InputGroup>
						{changed && (
							<div id={helpId} className="settings-copy space-y-1">
								{checked && !error && usernameCheck.status && (
									<p role="status" className="text-sm">
										{usernameCheck.status}
									</p>
								)}
								{error && (
									<p role="alert" className="text-sm text-destructive">
										{error}
									</p>
								)}
								<p className="text-xs leading-relaxed text-muted-foreground">
									{t("community.usernameHint")}
								</p>
							</div>
						)}
					</Field>
				);
			}}
		</form.Field>
	);
}

function ProfileExtras({
	paymentsOpen,
	setPaymentsOpen,
	values,
	badgeUser,
	form,
	attempted,
	isSubmitting,
}: {
	paymentsOpen: boolean;
	setPaymentsOpen: (open: boolean) => void;
	values: ProfileEditorValues;
	badgeUser: SettingsProfileEditorProps["badgeUser"];
	form: Editor["form"];
	attempted: boolean;
	isSubmitting: boolean;
}) {
	const { t } = useTranslation();
	return (
		<>
			<FieldGroup data-profile-section="links" className="border-t pt-6">
				<h3 className="text-lg font-semibold">
					{t("settings.profile.links_payments", "Links & payments")}
				</h3>
				<ProfileLinksEditor
					links={values.links ?? []}
					onChange={(rows) => form.setFieldValue("links", rows)}
					invalid={
						attempted &&
						!profileLinksSchema.safeParse(values.links ?? []).success
					}
				/>
			</FieldGroup>
			<PaymentLinkFields
				open={paymentsOpen}
				onOpenChange={setPaymentsOpen}
				attempted={attempted}
				drafts={(values.paymentLinks ?? []).map((link, id) => ({
					...link,
					id,
				}))}
				onChange={(rows) =>
					form.setFieldValue(
						"paymentLinks",
						rows.map(({ label, url }) => ({ label, url })),
					)
				}
			/>
			{attempted &&
				!paymentLinksSchema.safeParse(values.paymentLinks ?? []).success && (
					<p role="alert" className="settings-copy text-sm text-destructive">
						{t("settings.payment_links.incomplete")}
					</p>
				)}
			{badgeUser && (
				<div data-profile-section="badges" className="[&_h3]:text-lg">
					<ProfileBadgePicker
						value={values.featured_badges ?? []}
						available={availableProfileBadges(badgeUser)}
						displayName={values.display_name || values.username}
						onChange={(ids) => form.setFieldValue("featured_badges", ids)}
						disabled={isSubmitting}
						localPreview
					/>
				</div>
			)}
		</>
	);
}
