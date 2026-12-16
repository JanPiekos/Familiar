import { useImageSource } from "@/hooks/use-image-source";
import { mediaPreview } from "@/api/media/preview";
import { IconCrown } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCrown";
import { useTranslation } from "react-i18next";
import { Facehash } from "facehash";
import { useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getUserAccentStylesFromHex } from "@/lib/colors";
import { cn } from "@/lib/utils";
import type { UserIdentity } from "@/types/user";

export default function UserAvatar({
	user = undefined,
	isHuge = false,
	mediaId,
	hasOutline = false,
	size = "default",
	isOnline = false,
	badgeClassName = "",
	className,
}: {
	user?: UserIdentity;
	isHuge?: boolean;
	mediaId?: string;
	hasOutline?: boolean;
	size?: "sm" | "md" | "default" | "lg" | "xl" | "2xl";
	isOnline?: boolean;
	badgeClassName?: string;
	className?: string;
}) {
	const { t } = useTranslation();
	const { avatarBgStyle, avatarForegroundStyle } = useMemo(
		() => getUserAccentStylesFromHex(user?.accentColor),
		[user?.accentColor],
	);

	const image = useImageSource(
		user?.avatarPath,
		isHuge && mediaId ? mediaPreview(mediaId, 512) : undefined,
	);
	const altText = user?.displayName || user?.username;

	let sizeClasses = "size-9";
	let hashSize = 36;
	if (isHuge) {
		sizeClasses = "size-24 md:size-32";
		hashSize = 128;
	} else if (size === "sm") {
		sizeClasses = "size-8";
		hashSize = 32;
	} else if (size === "md") {
		sizeClasses = "size-10";
		hashSize = 40;
	} else if (size === "lg") {
		sizeClasses = "size-12";
		hashSize = 48;
	} else if (size === "xl") {
		sizeClasses = "size-16";
		hashSize = 64;
	} else if (size === "2xl") {
		sizeClasses = "size-24";
		hashSize = 96;
	}

	return (
		<div className="relative inline-flex shrink-0">
			<Avatar
				className={cn(
					sizeClasses,
					hasOutline && "ring-6 ring-background",
					className,
				)}
			>
				<AvatarImage
					{...image}
					onLoadingStatusChange={(status) => {
						if (status === "error") image.onError();
					}}
					alt={altText}
				/>
				<AvatarFallback>
					<Facehash
						aria-label={altText}
						intensity3d={"none"}
						enableBlink
						style={{ ...avatarBgStyle, ...avatarForegroundStyle }}
						variant={"solid"}
						name={altText || ""}
						size={hashSize}
					/>
				</AvatarFallback>
			</Avatar>
			{user?.isPremium && (
				<span
					data-slot="premium-avatar-crown"
					role="img"
					aria-label={t("profile_badges.catalog.premium.label", "Familiar +")}
					title={t("profile_badges.catalog.premium.label", "Familiar +")}
					className="pointer-events-none absolute -top-[12%] -left-[3%] z-20 flex aspect-square w-[34%] min-w-[min(44%,0.875rem)] -rotate-[24deg] items-center justify-center text-amber-500"
				>
					<IconCrown
						mode="raw"
						stroke="var(--background)"
						strokeWidth={3}
						strokeLinejoin="round"
						paintOrder="stroke fill"
						className="size-full overflow-visible text-inherit"
					/>
				</span>
			)}
			{isOnline && (
				<span
					className={cn(
						"absolute bottom-0 transition-all duration-75 right-0 size-4 rounded-full border-3 border-background bg-green-500 z-10 translate-x-0.5 translate-y-0.5",
						badgeClassName,
					)}
				/>
			)}
		</div>
	);
}
