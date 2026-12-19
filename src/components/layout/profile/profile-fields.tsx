import { IconMinusMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMinusMedium";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { type ComponentProps, type MouseEventHandler, useId } from "react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { PROFILE_LIMITS } from "@/schemas/user/profile";

type ProfileRemoveProps = Pick<
	ComponentProps<"button">,
	"disabled" | "aria-describedby"
> & {
	label: string;
	className?: string;
	size?: "icon-sm" | "icon" | "icon-xl" | "icon-2xl";
	onMedia?: boolean;
} & (
		| { onRemove: () => void; onRequestDelete?: never }
		| {
				onRemove?: never;
				onRequestDelete: MouseEventHandler<HTMLButtonElement>;
		  }
	);

export function ProfileRemoveButton({
	label,
	className,
	size = "icon-2xl",
	onMedia = false,
	onRemove,
	onRequestDelete,
	...buttonProps
}: ProfileRemoveProps) {
	return (
		<Button
			type="button"
			size={size}
			variant={
				onRequestDelete
					? "destructive_ghost"
					: onMedia
						? "on-media"
						: "secondary"
			}
			{...buttonProps}
			className={cn(
				onRequestDelete
					? "hover:bg-destructive/20"
					: !onMedia &&
							"text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:text-foreground",
				className,
			)}
			aria-label={label}
			title={label}
			aria-haspopup={onRequestDelete ? "dialog" : undefined}
			onClick={onRequestDelete ?? onRemove}
		>
			{onRequestDelete ? (
				<IconTrashCan aria-hidden="true" />
			) : (
				<IconMinusMedium mode="raw" aria-hidden="true" />
			)}
		</Button>
	);
}

export function CharacterCount({
	id,
	length,
	limit,
}: {
	id: string;
	length: number;
	limit: number;
}) {
	return (
		<span
			id={id}
			className={cn(
				"shrink-0 text-xs font-normal tabular-nums text-muted-foreground",
				length === limit && "font-medium text-foreground",
				length > limit && "text-destructive",
			)}
		>
			{length} / {limit}
		</span>
	);
}

export function ProfileLinkInput({
	value,
	type = "text",
	className,
	"aria-describedby": description,
	...props
}: Omit<ComponentProps<"input">, "value" | "type" | "maxLength"> & {
	value: string;
	type?: "url" | "text";
}) {
	const limit =
		type === "url" ? PROFILE_LIMITS.linkUrl : PROFILE_LIMITS.linkLabel;
	const countId = useId();
	return (
		<InputGroup className={cn("h-12", className)}>
			<InputGroupInput
				{...props}
				type={type}
				value={value}
				maxLength={limit}
				aria-describedby={description ? description + " " + countId : countId}
			/>
			<span
				className={cn(
					"pointer-events-none pe-3",
					value.length < limit && "hidden group-focus-within/input-group:flex",
				)}
			>
				<CharacterCount id={countId} length={value.length} limit={limit} />
			</span>
		</InputGroup>
	);
}
