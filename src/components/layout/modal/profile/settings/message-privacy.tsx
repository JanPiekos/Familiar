import { dateFormatter } from "@/lib/formatters";
import { IconCalendarDays } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCalendarDays";
import { IconUnblock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUnblock";
import {
	useInfiniteQuery,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { updateChatSettings } from "@/api/chat/chat";
import { listBlocks } from "@/api/users";
import UserAvatar from "@/components/layout/profile/avatar";
import { ProfileCombobox } from "@/components/layout/profile/profile-combobox";
import { useRelationshipActions } from "@/components/layout/profile/relationship-confirmation";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useChatSettings } from "@/hooks/chat/use-chat-settings";
import { useUserById } from "@/hooks/user/use-user";
import { useAuth } from "@/providers/auth";

const policies = ["EVERYONE", "MESSAGE_REQUESTS", "OFF"] as const;

function BlockedUser({
	userId,
	blockedAt,
}: {
	userId: string;
	blockedAt: string;
}) {
	const { t, i18n } = useTranslation();
	const { user, isPending } = useUserById(userId);
	const unblock = useRelationshipActions(userId, user?.username);
	const identityId = useId();
	const date = Date.parse(blockedAt);
	const handle = user?.username ? `@${user.username}` : userId;
	return (
		<li className="grid min-w-0 items-center gap-3 py-4 first:pt-1 @sm:grid-cols-[minmax(0,1fr)_auto]">
			<div className="flex min-w-0 items-center gap-3" aria-busy={isPending}>
				{isPending ? (
					<Skeleton className="size-12 shrink-0 rounded-full" />
				) : (
					<UserAvatar user={user ?? undefined} size="lg" />
				)}
				<div className="grid min-w-0 gap-1.5" id={identityId}>
					{isPending ? (
						<Skeleton className="h-4 w-32 max-w-full" />
					) : (
						<span className="font-semibold wrap-anywhere" dir="auto">
							{user?.displayName ||
								user?.username ||
								t("community.accountUnavailable")}
						</span>
					)}
					<div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
						{isPending ? (
							<Skeleton className="h-3 w-24 max-w-full" />
						) : (
							<span className="min-w-0 wrap-anywhere" dir="ltr">
								{handle}
							</span>
						)}
						{Number.isFinite(date) && (
							<time
								dateTime={blockedAt}
								className="icon-row-4 inline-flex gap-1.5 text-xs leading-4"
							>
								<IconCalendarDays className="size-4" aria-hidden="true" />
								{t("community.blockedOn", {
									date: dateFormatter(
										i18n.resolvedLanguage || i18n.language,
										{ dateStyle: "medium" },
							).format(new Date(date)),
								})}
							</time>
						)}
					</div>
				</div>
			</div>
			<Button
				ref={unblock.triggerRef}
				type="button"
				variant="destructive"
				size="responsive-xl"
				aria-describedby={identityId}
				disabled={isPending || unblock.isPending}
				aria-haspopup="dialog"
				onClick={() => unblock.request("unblock")}
			>
				<IconUnblock aria-hidden="true" mode="raw" />
				{t("community.unblock")}
			</Button>
			{unblock.dialog}
		</li>
	);
}

export function MessagePrivacy() {
	const id = useId();
	const { user } = useAuth();
	const { t } = useTranslation();
	const client = useQueryClient();
	const settings = useChatSettings();
	const update = useMutation({
		mutationFn: updateChatSettings,
		onSuccess: async (data) => {
			client.setQueryData(["chat", "settings", user?.userId], data);
			await client.invalidateQueries({ queryKey: ["chat", "receipt"] });
			toast.success(t("community.saved"));
		},
		onError: () => toast.error(t("community.failed")),
	});
	const blocks = useInfiniteQuery({
		queryKey: ["blocks", user?.userId],
		queryFn: ({ pageParam }) => listBlocks(pageParam),
		initialPageParam: 0,
		getNextPageParam: (page) => (page.last ? undefined : page.number + 1),
		enabled: !!user,
	});
	const policy =
		(update.isPending ? update.variables.dmPolicy : undefined) ??
		settings.data?.dmPolicy;
	return (
		<div className="grid min-w-0 gap-6">
			{settings.data && policy ? (
				<>
					<Field className="min-w-0">
						<FieldLabel htmlFor={id} className="font-semibold">
							{t("community.policy")}
						</FieldLabel>
						<ProfileCombobox
							id={id}
							label={t("community.policy")}
							aria-describedby={`${id}-policy-hint`}
							disabled={update.isPending}
							value={policy}
							options={policies.map((value) => ({
								value,
								label: t(`community.${value}`),
							}))}
							onChange={(value) => {
								const dmPolicy = policies.find((option) => option === value);
								if (dmPolicy && dmPolicy !== policy)
									update.mutate({ dmPolicy });
							}}
						/>
						<FieldDescription id={`${id}-policy-hint`}>
							{t(`community.policyHint.${policy}`)}
						</FieldDescription>
					</Field>
					<div className="flex items-center justify-between gap-3 border-t ps-(--settings-text-inset) pt-5">
						<div className="grid gap-1">
							<FieldLabel htmlFor={`${id}-receipts`} className="font-semibold">
								{t("community.receipt")}
							</FieldLabel>
							<p
								id={`${id}-receipt-hint`}
								className="text-sm text-muted-foreground"
							>
								{t("community.receiptHint")}
							</p>
						</div>
						<Switch
							id={`${id}-receipts`}
							aria-describedby={`${id}-receipt-hint`}
							disabled={update.isPending}
							checked={settings.data.readReceiptsEnabled}
							onCheckedChange={(readReceiptsEnabled) =>
								update.mutate({ readReceiptsEnabled })
							}
						/>
					</div>
				</>
			) : settings.isError ? (
				<Button onClick={() => void settings.refetch()}>
					{t("community.retry")}
				</Button>
			) : (
				t("ui.loading")
			)}
			<section className="grid min-w-0 gap-3 border-t ps-(--settings-text-inset) pt-5">
				<h4 className="text-sm font-semibold">{t("community.blocked")}</h4>
				{blocks.isError ? (
					<Button onClick={() => void blocks.refetch()}>
						{t("community.retry")}
					</Button>
				) : blocks.data?.pages[0]?.content.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						{t("community.noBlocks")}
					</p>
				) : (
					<ul className="@container min-w-0 divide-y">
						{blocks.data?.pages
							.flatMap((page) => page.content)
							.map(({ userId, blockedAt }) => (
								<BlockedUser
									key={userId}
									userId={userId}
									blockedAt={blockedAt}
								/>
							))}
					</ul>
				)}
				{blocks.hasNextPage && (
					<Button
						variant="outline"
						disabled={blocks.isFetchingNextPage}
						onClick={() => void blocks.fetchNextPage()}
					>
						{t("community.load")}
					</Button>
				)}
			</section>
		</div>
	);
}
