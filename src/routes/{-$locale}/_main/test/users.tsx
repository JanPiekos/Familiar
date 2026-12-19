import { IconArrowRotateClockwise } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRotateClockwise";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getUsersByFilter } from "@/api/users";
import { UserIdentityContent } from "@/components/layout/profile/user";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { toUserProfile } from "@/hooks/user/use-user";
import { getLocaleParam } from "@/lib/i18n";
import { useAuth } from "@/providers/auth";
import { TRoles } from "@/types/user/roles";

export const Route = createFileRoute("/{-$locale}/_main/test/users")({
	beforeLoad: () => {
		if (!import.meta.env.DEV) throw notFound();
	},
	component: UserDirectory,
});

function UserDirectory() {
	const { t, i18n } = useTranslation();
	const locale = getLocaleParam(i18n.language);
	const { user: viewer, isPending } = useAuth();
	const [search, setSearch] = useState("");
	const roleLabels: Partial<Record<TRoles, string>> = {
		[TRoles.Artist]: t("ui.artist"),
		[TRoles.User]: t("ui.client"),
		[TRoles.Admin]: t("test_users.admin"),
		[TRoles.Moderator]: t("test_users.moderator"),
	};
	const users = useInfiniteQuery({
		queryKey: ["users", "test-directory", viewer?.userId],
		enabled: !isPending && typeof window !== "undefined",
		initialPageParam: 0,
		queryFn: ({ pageParam, signal }) =>
			getUsersByFilter({ page: pageParam, pageSize: 50, signal }),
		getNextPageParam: (page) =>
			!page.last && page.number + 1 < page.totalPages
				? page.number + 1
				: undefined,
		retry: false,
	});

	const profiles = new Map(
		users.data?.pages.flatMap((page) =>
			page.content.map((user) => [user.userId, user] as const),
		),
	);
	const query = search.trim().replace(/^@/, "").toLowerCase();
	const matches = [...profiles.values()].filter(
		(user) =>
			user.username.toLowerCase().includes(query) ||
			user.displayName?.toLowerCase().includes(query),
	);
	const placeholder = users.hasNextPage
		? t("test_users.search_loaded")
		: t("test_users.search");

	return (
		<section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 sm:py-10">
			<div className="flex flex-wrap items-center gap-2">
				<h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
					{t("test_users.title")}
				</h1>
				<Badge variant="secondary" size="sm" className="hidden sm:inline-flex">
					{t("test_users.development")}
				</Badge>
				{users.data && (
					<span
						className="ms-auto text-sm text-muted-foreground tabular-nums"
						aria-live="polite"
					>
						{t("test_users.showing", {
							shown: matches.length,
							total: users.data.pages[0].totalElements,
						})}
					</span>
				)}
			</div>
			<div className="flex items-center gap-2">
				<InputGroup className="h-10 min-w-0">
					<InputGroupAddon>
						<IconMagnifyingGlass aria-hidden="true" />
					</InputGroupAddon>
					<InputGroupInput
						type="search"
						aria-label={placeholder}
						placeholder={placeholder}
						value={search}
						onChange={(event) => setSearch(event.target.value)}
					/>
				</InputGroup>
				<Button
					type="button"
					variant="outline"
					size="icon-xl"
					aria-label={t("test_users.refresh")}
					title={t("test_users.refresh")}
					disabled={users.isFetching || isPending}
					onClick={() => void users.refetch()}
				>
					<IconArrowRotateClockwise
						aria-hidden="true"
						className={users.isRefetching ? "motion-safe:animate-spin" : ""}
					/>
				</Button>
			</div>
			{users.isPending ? (
				<div className="flex justify-center py-16">
					<Spinner />
				</div>
			) : matches.length ? (
				<ul className="divide-y rounded-3xl border bg-card px-1.5">
					{matches.map((user) => (
						<li key={user.userId} className="py-1.5">
							<Link
								to="/{-$locale}/user/$username/$tab"
								params={{ locale, username: user.username, tab: "portfolio" }}
								preload={false}
								className="group/author flex items-center gap-3 rounded-[calc(var(--radius-3xl)-0.375rem-1px)] px-3 py-2.5 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
							>
								<UserIdentityContent
									user={toUserProfile(user)}
									avatarSize="md"
									nameAdornment={
										user.userId === viewer?.userId && (
											<Badge size="sm">{t("test_users.you")}</Badge>
										)
									}
								/>
								<span className="ms-auto flex max-w-[36%] shrink-0 flex-wrap justify-end gap-1">
									{user.roles?.map((role) =>
										roleLabels[role] ? (
											<Badge key={role} variant="secondary" size="sm">
												{roleLabels[role]}
											</Badge>
										) : null,
									)}
								</span>
								<IconChevronRight
									aria-hidden="true"
									className="size-4 shrink-0 text-muted-foreground"
								/>
							</Link>
						</li>
					))}
				</ul>
			) : !users.isError ? (
				<p role="status" className="py-12 text-center text-muted-foreground">
					{query ? t("ui.no_results_found") : t("test_users.empty")}
				</p>
			) : null}
			{users.isError && (
				<p role="alert" className="text-center text-sm">
					{t("test_users.error")}
				</p>
			)}
			{(users.hasNextPage || users.isError) && (
				<Button
					type="button"
					variant="secondary"
					size="xl"
					className="mx-auto flex"
					disabled={users.isFetching}
					onClick={() =>
						users.isError && !users.isFetchNextPageError
							? void users.refetch()
							: void users.fetchNextPage()
					}
				>
					{users.isFetchingNextPage
						? t("ui.loading")
						: users.isError
							? t("community.retry")
							: t("community.load")}
				</Button>
			)}
		</section>
	);
}
