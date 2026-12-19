import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import type { ReactNode } from "react";
import type { IconComponent } from "@/components/icons/icons-props";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { EmptyPage } from "./empty-page";

type InboxTab = {
	value: string;
	label: string;
	title?: string;
	count?: number;
};
export function InboxHeader({
	title,
	headerAction,
	page = false,
	searchLabel,
	searchQuery,
	onSearchChange,
	activeTab,
	tabs,
	children,
}: {
	title: string;
	headerAction?: ReactNode;
	page?: boolean;
	searchLabel: string;
	searchQuery: string;
	onSearchChange: (value: string) => void;
	activeTab?: string;
	tabs?: [InboxTab, InboxTab];
	children?: ReactNode;
}) {
	return (
		<div className="flex shrink-0 flex-col gap-2 border-b px-(--chat-inset) pt-(--chat-inset)">
			<div className="flex min-h-11 items-center justify-between gap-2">
				{!page ? (
					<h2 className="text-lg font-semibold">{title}</h2>
				) : (
					<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
				)}
				{headerAction}
			</div>
			<InputGroup className="h-10 rounded-full bg-surface-2">
				<InputGroupAddon align="inline-start">
					<IconMagnifyingGlass />
				</InputGroupAddon>

				<InputGroupInput
					value={searchQuery}
					aria-label={searchLabel}
					onChange={(event) => onSearchChange(event.target.value)}
					placeholder={searchLabel}
				/>
			</InputGroup>

			{tabs ? (
				<TabsList
					variant="line"
					aria-label={title}
					className="relative grid h-10 w-full grid-cols-2 gap-0 rounded-none bg-transparent p-0"
				>
					<span
						aria-hidden="true"
						className={cn(
							"pointer-events-none absolute inset-y-0 start-0 flex w-1/2 items-end justify-center transition-transform duration-150 ease-out after:h-0.5 after:w-6 after:rounded-full after:bg-foreground motion-reduce:transition-none",
							activeTab === tabs[1].value &&
								"translate-x-full rtl:-translate-x-full",
						)}
					/>
					{tabs.map(({ value, label, title: tabTitle = label, count }) => (
						<TabsTrigger
							key={value}
							value={value}
							title={tabTitle}
							aria-label={
								count === undefined ? tabTitle : `${tabTitle} (${count})`
							}
							className="h-full min-w-0 gap-1.5 rounded-lg px-2 text-sm whitespace-nowrap after:hidden"
						>
							<span className="min-w-0 truncate">{label}</span>
							{!!count && (
								<span
									aria-hidden="true"
									className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums"
								>
									{count}
								</span>
							)}
						</TabsTrigger>
					))}
				</TabsList>
			) : (
				children
			)}
		</div>
	);
}

export function InboxEmptyState({
	icon,
	title,
	description,
}: {
	icon: IconComponent;
	title: string;
	description: string;
}) {
	return (
		<EmptyPage
			className="px-(--chat-inset) py-8"
			iconContainerClassName="size-12 rounded-full"
			titleClassName="text-base! leading-snug!"
			descriptionClassName="text-sm! leading-relaxed!"
			title={title}
			icon={icon}
			description={description}
		/>
	);
}
