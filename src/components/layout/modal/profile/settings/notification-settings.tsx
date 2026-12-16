import { IconArrowRotateClockwise } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRotateClockwise";
import { IconBell2Active } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBell2Active";
import { IconBell2Off } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBell2Off";
import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { IconCircleCheck } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircleCheck";
import { IconEmail1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEmail1";
import { IconExclamationCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExclamationCircle";
import { IconFloppyDisk1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFloppyDisk1";
import { IconLoadingCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLoadingCircle";
import { IconTelegram } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTelegram";
import {
	useIsMutating,
	useMutation,
	useMutationState,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
	getNotificationPreferences,
	type NotificationChannel,
	type NotificationGroup,
	type NotificationPreference,
	type NotificationPreferenceChange,
	notificationChannels,
	notificationGroups,
	setNotificationPreference,
} from "@/api/notifications";
import { Button } from "@/components/ui/button";
import { MorphingButtonContent } from "@/components/ui/morphing-button-content";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useInboxPreference } from "@/hooks/user/use-inbox-preference";
import { cn } from "@/lib/utils";

const preferenceKey = (userId: string) => [
	"notifications",
	userId,
	"preferences",
];

const saveIcons = {
	automatic: IconFloppyDisk1,
	saving: IconLoadingCircle,
	saved: IconCircleCheck,
	device: IconCircleCheck,
	failed: IconExclamationCircle,
	session: IconExclamationCircle,
};

export type NotificationSaveResult = "saved" | "failed" | "device" | "session";
type OnSaveResult = (result: NotificationSaveResult) => void;

export function NotificationSaveStatus({
	userId,
	result,
}: {
	userId: string;
	result?: NotificationSaveResult;
}) {
	const { t } = useTranslation();
	const pending = useIsMutating({ mutationKey: preferenceKey(userId) });
	const status = pending ? "saving" : (result ?? "automatic");
	const Icon = saveIcons[status];
	return (
		<p
			role="status"
			aria-atomic="true"
			className={cn(
				"me-auto flex min-w-0 items-center gap-2 text-sm text-foreground/75",
				status === "failed" && "text-destructive",
			)}
		>
			<Icon
				aria-hidden="true"
				className={cn(
					"size-4 shrink-0",
					status === "saving" && "motion-safe:animate-spin",
					(status === "saved" || status === "device") &&
						"text-emerald-700 dark:text-emerald-300",
				)}
			/>
			{t(`settings.notifications.status.${status}`)}
		</p>
	);
}

const channelIcons = {
	EMAIL: IconEmail1,
	SMS: IconBubble2,
	TELEGRAM: IconTelegram,
};
const groups = Object.keys(notificationGroups) as NotificationGroup[];

function affects(
	change: NotificationPreferenceChange,
	row: NotificationPreference,
) {
	return (
		change.channel === row.channel &&
		("group" in change
			? notificationGroups[change.group].some(
					(event) => event === row.eventType,
				)
			: change.eventType === row.eventType)
	);
}

function PreferenceSwitch({
	label,
	checked,
	onChange,
	pending,
}: {
	label: string;
	checked: boolean;
	onChange: (value: boolean) => void;
	pending?: boolean;
}) {
	const id = useId();
	return (
		<label
			htmlFor={id}
			className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-2 text-sm has-disabled:cursor-wait"
		>
			{label}
			<Switch
				id={id}
				checked={checked}
				disabled={pending}
				aria-busy={pending}
				onCheckedChange={onChange}
			/>
		</label>
	);
}

type DisplayPreference = NotificationPreference & { pending: boolean };

function DeliveryGroup({
	channel,
	group,
	rows,
	onSave,
}: {
	channel: NotificationChannel;
	group: NotificationGroup;
	rows: DisplayPreference[];
	onSave: (change: NotificationPreferenceChange) => void;
}) {
	const { t } = useTranslation();
	const events = notificationGroups[group];
	const items = events.flatMap((event) =>
		rows.filter((row) => row.eventType === event),
	);
	if (!items.length) return null;
	const all = items.every((item) => item.enabled);
	const title = t(`settings.notifications.group.${group}`);
	const enable = t("settings.notifications.enableAll");
	const disable = t("settings.notifications.disableAll");
	return (
		<section aria-label={title} className="py-4 ps-(--settings-text-inset) first:pt-1 last:pb-0">
			<div className="mb-1 flex min-h-8 flex-wrap items-center justify-between gap-2">
				<h4 className="font-semibold">{title}</h4>
				{items.length > 1 && items.length === events.length && (
					<Button
						type="button"
						variant="secondary"
						aria-label={`${all ? disable : enable} · ${title}`}
						disabled={items.some((item) => item.pending)}
						onClick={() => onSave({ group, channel, enabled: !all })}
					>
						<MorphingButtonContent
							active={all}
							from={{
								label: enable,
								icon: <IconBell2Active className="size-4" />,
							}}
							to={{ label: disable, icon: <IconBell2Off className="size-4" /> }}
						/>
					</Button>
				)}
			</div>
			{items.map(({ eventType, enabled, pending }) => (
				<PreferenceSwitch
					key={eventType}
					label={t(
						eventType === "MESSAGE_RECEIVED"
							? "community.NEW_MESSAGE"
							: `community.${eventType}`,
					)}
					checked={enabled}
					pending={pending}
					onChange={(value) => onSave({ channel, eventType, enabled: value })}
				/>
			))}
		</section>
	);
}

type PreferenceSectionProps = { userId: string; onSaveResult?: OnSaveResult };

function DeliveryPreferences({ userId, onSaveResult }: PreferenceSectionProps) {
	const { t } = useTranslation();
	const client = useQueryClient();
	const queryKey = preferenceKey(userId);
	const failed = useRef(false);
	const preferences = useQuery({
		queryKey,
		queryFn: ({ signal }) => getNotificationPreferences(signal),
		retry: false,
	});
	const save = useMutation({
		mutationKey: queryKey,
		mutationFn: setNotificationPreference,
		onMutate: () => {
			// A later success in the same batch must not hide an earlier failure.
			if (client.isMutating({ mutationKey: queryKey }) === 1)
				failed.current = false;
		},
		onSuccess: async (_, change) => {
			await client.cancelQueries({ queryKey });
			client.setQueryData<NotificationPreference[]>(queryKey, (previous) =>
				previous?.map((row) =>
					affects(change, row) ? { ...row, enabled: change.enabled } : row,
				),
			);
			onSaveResult?.(failed.current ? "failed" : "saved");
		},
		onError: () => {
			failed.current = true;
			onSaveResult?.("failed");
			toast.error(t("settings.notifications.saveError"));
		},
	});
	// Show pending choices across tabs without overwriting confirmed values on failure.
	const pending = useMutationState({
		filters: { mutationKey: queryKey, status: "pending" },
		select: (mutation) =>
			mutation.state.variables as NotificationPreferenceChange,
	});

	if (preferences.isPending) {
		return (
			<div role="status" className="grid gap-3">
				<span className="sr-only">{t("ui.loading")}</span>
				<Skeleton className="h-10 w-full rounded-full" />
				<Skeleton className="h-44 w-full rounded-2xl" />
			</div>
		);
	}

	const choices = (preferences.data ?? []).map((row) => {
		const change = pending.find((update) => affects(update, row));
		return {
			...row,
			enabled: change?.enabled ?? row.enabled,
			pending: !!change,
		};
	});

	return (
		<Tabs defaultValue="EMAIL" className="min-w-0 gap-4">
			<TabsList
				aria-label={t("settings.notifications.delivery")}
				className="grid h-11 w-full grid-cols-3"
			>
				{notificationChannels.map((channel) => {
					const Icon = channelIcons[channel];
					return (
						<TabsTrigger
							key={channel}
							value={channel}
							className="text-foreground/75 dark:data-[state=inactive]:text-foreground/75"
						>
							<Icon aria-hidden="true" className="hidden size-4 @xs:block" />
							{t(`settings.notifications.channel.${channel}`)}
						</TabsTrigger>
					);
				})}
			</TabsList>
			{notificationChannels.map((channel) => {
				const rows = choices.filter((row) => row.channel === channel);
				const incomplete = groups.some((group) =>
					notificationGroups[group].some(
						(event) => !rows.some((row) => row.eventType === event),
					),
				);
				return (
					<TabsContent key={channel} value={channel} className="min-w-0">
						{incomplete && (
							<div className="flex flex-wrap items-center justify-between gap-3 py-3 ps-(--settings-text-inset)">
								<p role="alert" className="text-sm">
									{t("settings.notifications.loadError")}
								</p>
								<Button
									type="button"
									variant="secondary"
									disabled={preferences.isFetching}
									onClick={() => void preferences.refetch()}
								>
									<IconArrowRotateClockwise aria-hidden="true" />
									{t("community.retry")}
								</Button>
							</div>
						)}
						<div className="divide-y">
							{groups.map((group) => (
								<DeliveryGroup
									key={group}
									channel={channel}
									group={group}
									rows={rows}
									onSave={save.mutate}
								/>
							))}
						</div>
					</TabsContent>
				);
			})}
		</Tabs>
	);
}

function InboxPreferences({ userId, onSaveResult }: PreferenceSectionProps) {
	const { t } = useTranslation();
	const [grouped, setGrouped] = useInboxPreference(userId, "grouped");
	const [previews, setPreviews] = useInboxPreference(userId, "previews");
	const saveLocal =
		(setValue: (value: boolean) => boolean) => (value: boolean) => {
			const persisted = setValue(value);
			onSaveResult?.(persisted ? "device" : "session");
		};
	return (
		<section className="border-t ps-(--settings-text-inset) pt-6">
			<h3 className="text-lg font-semibold">
				{t("settings.notifications.inboxTitle")}
			</h3>
			<p className="mt-1 mb-3 text-sm text-muted-foreground">
				{t("settings.notifications.inboxHint")}
			</p>
			<PreferenceSwitch
				label={t("community.groupActivity")}
				checked={grouped}
				onChange={saveLocal(setGrouped)}
			/>
			<PreferenceSwitch
				label={t("community.previews")}
				checked={previews}
				onChange={saveLocal(setPreviews)}
			/>
		</section>
	);
}

export function NotificationSettings({
	userId,
	onSaveResult,
}: {
	userId?: string;
	onSaveResult?: OnSaveResult;
}) {
	const { t } = useTranslation();
	if (!userId)
		return (
			<p className="text-sm text-muted-foreground">
				{t("settings.notifications.signIn")}
			</p>
		);
	return (
		<div className="@container grid min-w-0 gap-6 max-lg:[&_button]:scroll-mb-32">
			<section className="grid min-w-0 gap-4">
				<div className="settings-copy">
					<h3 className="text-lg font-semibold">
						{t("settings.notifications.delivery")}
					</h3>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("settings.notifications.preferences.description")}
					</p>
				</div>
				<DeliveryPreferences userId={userId} onSaveResult={onSaveResult} />
			</section>
			<InboxPreferences userId={userId} onSaveResult={onSaveResult} />
		</div>
	);
}
