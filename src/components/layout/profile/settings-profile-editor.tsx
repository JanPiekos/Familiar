import { useForm } from "@tanstack/react-form";
import {
	lazy,
	Suspense,
	type ChangeEvent,
	type RefObject,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useProfileImageCrop } from "./profile-image-crop-dialog";
import { PROFILE_COVER_CLASS_NAME } from "@/lib/image-crop";
import { cn } from "@/lib/utils";
import {
	availableProfileBadges,
	equalProfileBadges,
} from "@/lib/profile-badges";
import { ProfileBadgePicker } from "./badge-editor";
import { BadgeNameMarks } from "./badge-showcase";
import { profileSettingsSchema } from "@/schemas/user/profile";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeOpen";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getUserAccentStylesFromHex } from "@/lib/colors";
import { IconAt } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconAt";
import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import type { ProfileEditorValues } from "@/components/layout/profile/profile-editor";
import UserAvatar from "@/components/layout/profile/avatar";
import { ProfileImageMenu } from "./profile-image-menu";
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
import type { ProfileBadgeId } from "@/lib/profile-badges";
import type { TUserProfile } from "@/types/user";

const DraftBio = lazy(() => import("./bio").then(({ ProfileBio }) => ({ default: ProfileBio })));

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

function DraftProfilePreview({
	user,
	badges,
}: {
	user: TUserProfile;
	badges: ProfileBadgeId[];
}) {
	const { t } = useTranslation();
	const name = user.displayName || user.username;
	const { coverBgStyle } = getUserAccentStylesFromHex(user.accentColor);
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button type="button" variant="outline" size="responsive-xl" className="min-h-12">
					<IconEyeOpen aria-hidden="true" />
					{t("settings.profile.preview")}
				</Button>
			</DialogTrigger>
			<DialogContent
				showCloseButton={false}
				aria-describedby={undefined}
				className="block max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-(--preview-radius) p-0 [--preview-radius:1.75rem] sm:max-w-sm"
			>
				<DialogTitle className="sr-only">{t("settings.profile.preview")}</DialogTitle>
				<div className="relative mx-1 mt-1">
					<div
						className={cn(
							"overflow-hidden rounded-[calc(var(--preview-radius)-0.25rem-1px)] bg-surface-2",
							PROFILE_COVER_CLASS_NAME,
						)}
						style={coverBgStyle}
					>
						{user.coverPath && (
							<img src={user.coverPath} alt="" className="size-full object-cover" />
						)}
					</div>
					<DialogClose asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon-xl"
							aria-label={t("ui.close")}
							className="absolute end-2 top-2 bg-card text-card-foreground shadow-sm hover:bg-surface-2"
						>
							<IconCrossMedium aria-hidden="true" />
						</Button>
					</DialogClose>
				</div>
				<div className="relative flex min-w-0 flex-col items-start px-5 pb-5">
					<div className="-mt-8 flex">
						<UserAvatar user={user} size="xl" className="ring-4 ring-card" />
					</div>
					<div className="mt-3 flex w-full flex-wrap items-center gap-x-1.5 gap-y-1">
						<h3 className="min-w-0 text-xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">
							{name}
						</h3>
						<BadgeNameMarks ids={badges} compact />
					</div>
					<p className="mt-1 max-w-full text-sm text-muted-foreground [overflow-wrap:anywhere]">
						@{user.username}
					</p>
					{user.bio?.trim() && (
						<Suspense fallback={<p className="mt-3 text-sm [overflow-wrap:anywhere]">{user.bio}</p>}>
							<DraftBio user={user} className="mt-3 w-full text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]" />
						</Suspense>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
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
	const { requestCrop, cropDialog } = useProfileImageCrop();
	const [submitError, setSubmitError] = useState<string | null>(null);
	const submittingRef = useRef(false);
	// Keep the edit baseline stable when background profile queries refresh.
	const baselineRef = useRef(initialValues ?? EMPTY_PROFILE_VALUES);
	const form = useForm({
		defaultValues: baselineRef.current,
		validators: {
			onSubmit: profileSettingsSchema,
			onChange: profileSettingsSchema,
			onBlur: profileSettingsSchema,
		},
		onSubmitInvalid: () => {
			toast.error(
				t(
					"settings.profile.validation_failed",
					"Please correct the highlighted fields before saving.",
				),
			);
		},
		onSubmit: async ({ value, formApi }) => {
			if (submittingRef.current) return;
			submittingRef.current = true;
			setSubmitError(null);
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
				toast.error(
					error instanceof Error
						? error.message
						: t(
								"settings.profile.save_failed",
								"Your profile changes could not be saved. Please try again.",
							),
					{ id: toastId },
				);
				setSubmitError(
					error instanceof Error
						? error.message
						: t(
								"settings.profile.save_failed",
								"Your profile changes could not be saved. Please try again.",
							),
				);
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

		requestCrop(file, field === "avatar_url" ? "avatar" : "cover", ({ dataUrl }) => {
			form.setFieldValue(field, dataUrl);
		});
		event.target.value = "";
	}

	return (
		<form
			id="profile-settings-form"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				void form.handleSubmit();
			}}
		>
			{cropDialog}
			{submitError && (
				<p role="alert" className="mb-4 text-sm text-destructive">
					{submitError}
				</p>
			)}
			<form.Subscribe selector={(state) => state.isSubmitting}>
				{(isSubmitting) => (
					<fieldset disabled={isSubmitting} className="min-w-0 border-0 p-0">
						<form.Subscribe selector={(state) => state.values}>
							{(values) => {
								const previewUser = {
									...badgeUser,
									userId: badgeUser?.userId,
									isPremium: badgeUser?.isPremium ?? false,
									avatarPath: values.avatar_url || null,
									coverPath: values.cover_url || null,
									bio: values.bio ?? null,
									displayName: values.display_name || "",
									username: values.username || "",
									accentColor: values.accent_color || null,
								} as TUserProfile;

								return (
									<div className="flex flex-col gap-6">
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
													onChange={(event) =>
														handleFileChange(event, "cover_url")
													}
													onRemove={() => form.setFieldValue("cover_url", "")}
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
															onChange={(event) =>
																handleFileChange(event, "avatar_url")
															}
															onRemove={() =>
																form.setFieldValue("avatar_url", "")
															}
														/>
													</div>
												</div>
												<div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
													<div className="min-w-0 max-w-full">
														<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-2xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">
															{values.display_name ||
																t(
																	"settings.profile.display_name",
																	"Display name",
																)}
															{badgeUser && (
																<BadgeNameMarks
																	ids={values.featured_badges ?? []}
																/>
															)}
														</div>
														<p className="mt-1 text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">
															@
															{values.username ||
																t("settings.profile.username", "username")}
														</p>
													</div>
													{badgeUser && <DraftProfilePreview user={previewUser} badges={values.featured_badges ?? []} />}
												</div>
											</div>
										</div>

										<FieldGroup>
											<form.Field
												name="display_name"
												children={(field) => {
													const isInvalid =
														field.state.meta.isTouched &&
														!field.state.meta.isValid;

													return (
														<Field data-disabled data-invalid={isInvalid}>
															<FieldLabel htmlFor={field.name}>
																{t("auth.display_name.label", "Display name")}
															</FieldLabel>
															<InputGroup>
																<InputGroupAddon>
																	<IconUser />
																</InputGroupAddon>
																<InputGroupInput
																	disabled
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
											/>

											<form.Field
												name="username"
												children={(field) => {
													const isInvalid =
														field.state.meta.isTouched &&
														!field.state.meta.isValid;

													return (
														<Field data-disabled data-invalid={isInvalid}>
															<FieldLabel htmlFor={field.name}>
																{t("auth.username.label", "Username")}
															</FieldLabel>
															<InputGroup>
																<InputGroupAddon>
																	<IconAt />
																</InputGroupAddon>
																<InputGroupInput
																	disabled
																	id={field.name}
																	name={field.name}
																	value={field.state.value}
																	onBlur={field.handleBlur}
																	onChange={(event) =>
																		field.handleChange(event.target.value)
																	}
																	aria-invalid={isInvalid}
																	placeholder={t(
																		"auth.username.placeholder",
																		"Username",
																	)}
																/>
															</InputGroup>
															{isInvalid ? (
																<FieldError errors={field.state.meta.errors} />
															) : null}
														</Field>
													);
												}}
											/>

											<form.Field
												name="bio"
												children={(field) => {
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
																	aria-describedby={bioFormatId}
																	placeholder={t(
																		"auth.bio.placeholder",
																		"Tell us about yourself...",
																	)}
																	maxLength={150}
																/>
															</InputGroup>
														<div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
															<span id={bioFormatId}>{t("auth.bio.format_hint")}</span>
															<span className="shrink-0 tabular-nums">{field.state.value?.length ?? 0} / 150</span>
														</div>
															{isInvalid ? (
																<FieldError errors={field.state.meta.errors} />
															) : null}
														</Field>
													);
												}}
											/>
										</FieldGroup>
										{badgeUser && (
											<ProfileBadgePicker
												value={values.featured_badges ?? []}
												available={availableProfileBadges(badgeUser)}
												displayName={values.display_name || values.username}
												onChange={(ids) =>
													form.setFieldValue("featured_badges", ids)
												}
												disabled={isSubmitting}
												localPreview
											/>
										)}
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
