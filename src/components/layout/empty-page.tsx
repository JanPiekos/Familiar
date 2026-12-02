import type { ComponentType, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { IconCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircle";
import type { IconProps } from "../icons/icons-props";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "../ui/empty";

interface EmptyPageProps {
	icon?: ComponentType<IconProps>;
	title: string;
	error?: Error;
	description?: string;
	children?: ReactNode;

	className?: string;
	iconContainerClassName?: string;
	iconClassName?: string;
	titleClassName?: string;
	descriptionClassName?: string;
	contentClassName?: string;
}

export function EmptyPage({
	icon: Icon = IconCircle,
	title,
	error,
	description,
	children,
	className,
	iconContainerClassName,
	iconClassName,
	titleClassName,
	descriptionClassName,
	contentClassName,
}: EmptyPageProps) {
	const { t } = useTranslation();

	const resolvedDescription =
		description || t("states.empty.under_construction");

	return (
		<Empty className={className}>
			<EmptyHeader>
				<EmptyMedia variant="icon" className={iconContainerClassName}>
					<Icon className={iconClassName} />
				</EmptyMedia>

				<EmptyTitle className={titleClassName}>{title}</EmptyTitle>

				<EmptyDescription className={descriptionClassName}>
					{resolvedDescription}
				</EmptyDescription>

				{error && (
					<EmptyDescription className={descriptionClassName}>
						{error.message}
					</EmptyDescription>
				)}
			</EmptyHeader>

			{children && (
				<EmptyContent className={contentClassName}>{children}</EmptyContent>
			)}
		</Empty>
	);
}
