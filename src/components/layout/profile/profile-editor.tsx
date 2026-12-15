import { ConfirmAction } from "@/components/layout/confirm-dialog";
import { IconTrashCan as FilledIconTrashCan } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTrashCan";
import { Typography } from "@heroui/react";
import { type RefObject, useId, useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
	ProfileImageSizeHint,
	useProfileImageCrop,
} from "./profile-image-crop-dialog";
import { PROFILE_COVER_CLASS_NAME } from "@/lib/image-crop";
import { IconAt } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconAt";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import { buttonVariants } from "@/components/ui/button-variants";
import { Button } from "@/components/ui/button";
import {
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupTextArea,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { PROFILE_LIMITS } from "@/schemas/user/profile";
import type { TUserProfile } from "@/types/user";
import UserAvatar from "./avatar";

import type { ProfileBadgeId } from "@/lib/profile-badges";

import type { ProfileLink, SpokenLanguage } from "@/types/user";
export interface ProfileEditorValues {
	isPremium?: boolean;
	pronouns?: string;
	timeZone?: string;
	links?: ProfileLink[];
	spokenLanguages?: SpokenLanguage[];
	paymentLinks?: ProfileLink[];
	featured_badges?: ProfileBadgeId[];
	avatar_url?: string;
	cover_url?: string;
	display_name: string;
	username: string;
	bio?: string;
	accent_color?: string;
}

interface ProfileEditorProps {
	displayNameRef?: RefObject<HTMLInputElement | null>;
	bioClassName?: string;
}

export function ProfileEditor({
	displayNameRef,
	bioClassName,
}: ProfileEditorProps) {
	const { t } = useTranslation();
	const { requestCrop, cropDialog } = useProfileImageCrop();
	const uploadId = useId();
	const { control, watch, setValue } = useFormContext<ProfileEditorValues>();
	const watchedAvatar = watch("avatar_url");
	const watchedCover = watch("cover_url");
	const watchedDisplayName = watch("display_name");
	const watchedUsername = watch("username");
	const watchedAccentColor = watch("accent_color");
	const avatarUploadId = `${uploadId}-avatar`;
	const coverUploadId = `${uploadId}-cover`;
	const previewUser = useMemo(
		() =>
			({
				avatarPath: watchedAvatar || undefined,
				displayName: watchedDisplayName || "",
				username: watchedUsername || "",
				accentColor: watchedAccentColor || undefined,
			}) as TUserProfile,
		[watchedAccentColor, watchedAvatar, watchedDisplayName, watchedUsername, t],
	);

	const handleFileChange = (
		event: React.ChangeEvent<HTMLInputElement>,
		field: "avatar_url" | "cover_url",
	) => {
		const file = event.target.files?.[0];
		if (!file) {
			return;
		}

		requestCrop(
			file,
			field === "avatar_url" ? "avatar" : "cover",
			({ dataUrl }) => {
				setValue(field, dataUrl, {
					shouldDirty: true,
					shouldTouch: true,
					shouldValidate: true,
				});
			},
		);
		event.target.value = "";
	};

	return (
		<div className="flex flex-col gap-6">
			{cropDialog}
			<div className="relative w-full overflow-hidden">
				<div
					className={cn(
						"relative w-full overflow-hidden rounded-3xl bg-surface-3 shadow-none!",
						PROFILE_COVER_CLASS_NAME,
					)}
				>
					{watchedCover ? (
						<img src={watchedCover} alt="" className="size-full object-cover" />
					) : (
						<div className="flex size-full items-center justify-center text-xs text-muted-foreground/50">
							{t("settings.profile.no_cover", "No cover image")}
						</div>
					)}

					<div className="absolute right-3 top-3 flex gap-2">
						<label
							htmlFor={coverUploadId}
							aria-label={t(
								"settings.profile.change_cover",
								"Change cover image",
							)}
							className={cn(
								buttonVariants({ variant: "secondary", size: "icon" }),
								"bg-surface-2 hover:bg-surface-2/90",
							)}
						>
							<IconPencil />
							<input
								id={coverUploadId}
								type="file"
								accept="image/*"
								className="sr-only"
								onChange={(event) => handleFileChange(event, "cover_url")}
							/>
						</label>

						{watchedCover ? (
							<ConfirmAction
								title={t("community.removeCoverTitle")}
								description={t("community.removeCoverDetail")}
								confirmText={t("community.remove")}
								confirmIcon={<FilledIconTrashCan aria-hidden="true" />}
								onConfirm={() => setValue("cover_url", "", { shouldDirty: true, shouldTouch: true })}
							>
								<Button
									type="button"
									variant="destructive"
									size="icon"
									aria-label={t(
										"settings.profile.remove_cover",
										"Remove cover image",
									)}
								>
									<FilledIconTrashCan />
								</Button>
							</ConfirmAction>
						) : null}
					</div>
				</div>

				<div className="absolute bottom-16 left-4">
					<div className="relative">
						<UserAvatar
							user={previewUser}
							size="2xl"
							hasOutline
							className="ring-surface-2"
						/>

						<label
							style={{ boxShadow: "none" }}
							htmlFor={avatarUploadId}
							aria-label={t(
								"settings.profile.change_avatar",
								"Change profile picture",
							)}
							className={cn(
								buttonVariants({ size: "icon", variant: "secondary" }),
								"absolute -bottom-1 -right-1 bg-surface-3 hover:bg-surface-3/90",
							)}
						>
							<IconPencil />
							<input
								id={avatarUploadId}
								type="file"
								accept="image/*"
								className="sr-only"
								onChange={(event) => handleFileChange(event, "avatar_url")}
							/>
						</label>
					</div>
				</div>

				<div className="px-4 pb-4 pt-16">
					<Typography.Paragraph size="sm" className="font-semibold">
						{watchedDisplayName ||
							t("settings.profile.display_name", "Display name")}
					</Typography.Paragraph>
					<Typography.Paragraph size="xs" className="text-muted-foreground!">
						@{watchedUsername || t("settings.profile.username", "username")}
					</Typography.Paragraph>
				</div>
			</div>

			<p className="flex flex-wrap gap-x-3 text-xs leading-5 text-muted-foreground">
				<ProfileImageSizeHint />
			</p>
			<div className="flex flex-col gap-4">
				<FormField
					control={control}
					name="display_name"
					render={({ field }) => (
						<FormItem>
							<FormLabel>
								{t("auth.display_name.label", "Display name")}
							</FormLabel>
							<FormControl>
								<InputGroup>
									<InputGroupAddon>
										<IconUser />
									</InputGroupAddon>
									<InputGroupInput
										placeholder={t(
											"auth.display_name.placeholder",
											"Display name",
										)}
										maxLength={PROFILE_LIMITS.displayName}
										{...field}
										ref={(element) => {
											field.ref(element);
											if (displayNameRef) {
												displayNameRef.current = element;
											}
										}}
									/>
								</InputGroup>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={control}
					name="username"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("auth.username.label", "Username")}</FormLabel>
							<FormControl>
								<InputGroup>
									<InputGroupAddon>
										<IconAt />
									</InputGroupAddon>
									<InputGroupInput
										placeholder={t("auth.username.placeholder", "Username")}
										{...field}
									/>
								</InputGroup>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={control}
					name="bio"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("auth.bio.label", "Bio")}</FormLabel>
							<FormControl>
								<InputGroup className="rounded-2xl">
									<InputGroupTextArea
										className={bioClassName}
										placeholder={t(
											"auth.bio.placeholder",
											"Tell us about yourself...",
										)}
										maxLength={160}
										{...field}
									/>
								</InputGroup>
							</FormControl>
							<Typography.Paragraph
								size="xs"
								className="flex justify-end uppercase tracking-wider text-muted-foreground!"
							>
								{field.value?.length ?? 0} / 160
							</Typography.Paragraph>
							<FormMessage />
						</FormItem>
					)}
				/>
			</div>
		</div>
	);
}
