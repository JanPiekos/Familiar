import type { ChangeEvent } from "react";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { cn } from "@/lib/utils";
import { ProfileImageSizeHint } from "./profile-image-crop-dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ProfileImageMenu({
	kind,
	hasImage,
	disabled,
	onChange,
	onRemove,
}: {
	kind: "avatar" | "cover";
	hasImage: boolean;
	disabled: boolean;
	onChange: (event: ChangeEvent<HTMLInputElement>) => void;
	onRemove: () => void;
}) {
	const { t } = useTranslation();
	const inputRef = useRef<HTMLInputElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const [open, setOpen] = useState(false);
	const sizeHintId = useId();
	const isAvatar = kind === "avatar";
	const editLabel = isAvatar
		? t("settings.profile.edit_avatar", "Edit profile picture")
		: t("settings.profile.edit_cover", "Edit cover image");
	const changeLabel = isAvatar
		? t("settings.profile.change_avatar", "Change profile picture")
		: t("settings.profile.change_cover", "Change cover image");
	const removeLabel = isAvatar
		? t("settings.profile.remove_avatar", "Remove profile picture")
		: t("settings.profile.remove_cover", "Remove cover image");

	return (
		<>
			<input
				ref={inputRef}
				type="file"
				accept="image/*"
				className="hidden"
				aria-label={changeLabel}
				disabled={disabled}
				onChange={onChange}
			/>
			<DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
				<DropdownMenuTrigger
					asChild
					onPointerDown={(event) => {
						// Open on click so a touch press can finish before the menu takes focus.
						if (event.button === 0 && !event.ctrlKey) event.preventDefault();
					}}
				>
					<button
						ref={triggerRef}
						type="button"
						disabled={disabled}
						aria-label={editLabel}
						onClick={() => setOpen((current) => !current)}
						className={cn(
							"group/image-edit pointer-events-auto absolute grid cursor-pointer touch-manipulation rounded-full border-0 bg-transparent p-0 outline-none disabled:pointer-events-none disabled:opacity-50",
							isAvatar
								? "inset-0 z-10 size-full place-items-end rounded-br-none"
								: "right-1 bottom-1 size-11 place-items-center",
						)}
					>
						<span
							className={cn(
								"pointer-events-none grid place-items-center rounded-full group-focus-visible/image-edit:outline-2 group-focus-visible/image-edit:outline-offset-2 group-focus-visible/image-edit:outline-ring",
								isAvatar
									? "size-7 bg-foreground text-background ring-2 ring-surface-2 group-hover/image-edit:bg-foreground/85 group-data-[state=open]/image-edit:bg-foreground/85"
									: "size-8 bg-black/70 text-white group-hover/image-edit:bg-black/85 group-data-[state=open]/image-edit:bg-black/85",
							)}
						>
							<IconPencil aria-hidden="true" className="size-3.5" />
						</span>
					</button>
				</DropdownMenuTrigger>
				<DropdownMenuContent
					align={isAvatar ? "start" : "end"}
					className="z-100 min-w-52"
					onInteractOutside={(event) => {
						if (event.target instanceof Node && triggerRef.current?.contains(event.target)) {
							event.preventDefault();
						}
					}}
				>
					<DropdownMenuLabel id={sizeHintId} className="text-xs font-normal text-muted-foreground">
						<ProfileImageSizeHint kind={kind} />
					</DropdownMenuLabel>
					<DropdownMenuItem
						disabled={disabled}
						aria-describedby={sizeHintId}
						onSelect={() => inputRef.current?.click()}
					>
						<IconPencil />
						{changeLabel}
					</DropdownMenuItem>
					{hasImage && (
						<DropdownMenuItem
							disabled={disabled}
							variant="destructive"
							onSelect={onRemove}
						>
							<IconTrashCan />
							{removeLabel}
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
		</>
	);
}
