import { IconFileZip as FilledIconFileZip } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFileZip";
import { IconSend } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSend";
import { IconHourglass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHourglass";
import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeOpen";
import {
	type ColumnDef,
	getCoreRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { IconFlag1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFlag1";
import { IconImport } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImport";
import { useMemo } from "react";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import { DataGridList } from "@/components/reui/data-grid/data-grid-list";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Pagination,
	PaginationContent,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationNext,
	PaginationPrevious,
} from "@/components/ui/pagination";
import { useCommission } from "@/hooks/commissions/use-commissions";
import { useUserById } from "@/hooks/user/use-user";
import { cn } from "@/lib/utils";
import { TCommissionRequestStatus } from "@/types/commissions";
import { TPaymentStatus } from "@/types/payment";
import type { TUserProfile } from "@/types/user";
import { EmptyPage } from "@/components/layout/empty-page";
import User from "@/components/layout/profile/user";
import { PaymentText, StatusBadge } from "@/components/layout/badges";
import {
	formatShortDate,
	formatTime,
	generatePaginationItems,
	getPaymentStatus,
	getRequestTimeline,
	type RequestItem,
} from "./helpers";
import { useTranslation } from "react-i18next";

export type UserPreview = Partial<TUserProfile> & {
	userId: string;
	username?: string | null;
	displayName?: string | null;
	avatarPath?: string | null;
	isVerified?: boolean | null;
};

export type CommissionPreview = {
	id: string;
	title?: string | null;
	description?: string | null;
	multimedia?: Array<{
		sizes?: {
			thumbnail?: string | null;
			half?: string | null;
			full?: string | null;
		} | null;
	}> | null;
};

export type RequestListItem = RequestItem & {
	commission?: CommissionPreview | null;
	artist?: UserPreview | null;
	client?: UserPreview | null;
};

type RequestAction = "review" | "set_wip" | "final_delivery" | "chat";

interface RequestListProps {
	requests: RequestListItem[];
	onRequestClick: (requestId: string) => void;
	className?: string;
	totalCount?: number;
	isPending?: boolean;
	currentPage?: number;
	totalPages?: number;
	startItem?: number;
	endItem?: number;
	isRefreshing?: boolean;
	viewType?: "client" | "artist";
	onPageChange?: (page: number) => void;
	onAction?: (action: RequestAction, request: RequestListItem) => void;
}

function UserIdentity({
	user,
	showUsername = true,
	description,
}: {
	user?: UserPreview | null;
	showUsername?: boolean;
	description?: React.ReactNode;
}) {
	return (
		<User
			user={user as TUserProfile}
			showUsername={showUsername}
			description={description}
		/>
	);
}

function RequestUserSkeleton({ label }: { label?: string }) {
	return (
		<div className="flex items-center gap-2" role={label ? "status" : undefined}>
			{label && <span className="sr-only">{label}</span>}
			<Skeleton className="size-8 shrink-0 rounded-full" />
			<Skeleton className="h-3 w-24 max-w-full" />
		</div>
	);
}

function RequestIdentityCell({ request }: { request: RequestListItem }) {
	const { t } = useTranslation();
	const commissionQuery = useCommission(request.commissionId);
	const artistQuery = useUserById(request.artistId);

	const commission = request.commission ?? commissionQuery.data ?? null;
	const artist = request.artist ?? artistQuery.user ?? null;

	const coverImage =
		commission?.multimedia?.[0]?.sizes?.half ||
		commission?.multimedia?.[0]?.sizes?.thumbnail ||
		commission?.multimedia?.[0]?.sizes?.full ||
		null;

	const commissionTitle =
		commission?.title ||
		(commissionQuery.isLoading
			? "Loading commission..."
			: "Untitled commission");

	return (
		<div className="flex min-w-0 items-center gap-4">
			<div className="h-20 w-32 shrink-0 overflow-hidden rounded-[calc(var(--radius)+4px)] bg-muted">
				{coverImage ? (
					<img
						src={coverImage}
						alt={commissionTitle}
						className="h-full w-full object-cover"
					/>
				) : (
					<div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-muted-foreground">
						{t("ui.no_image", "No image")}
					</div>
				)}
			</div>

			<div className="min-w-0 py-2">
				<p className="truncate text-sm font-medium text-foreground">
					{commissionTitle}
				</p>

				<div className="mt-1">
					{artistQuery.isPending && !artist ? (
						<RequestUserSkeleton
							label={t("ui.loading_artist", "Loading artist…")}
						/>
					) : (
						<UserIdentity user={artist} showUsername={false} />
					)}
				</div>
			</div>
		</div>
	);
}

function ArtistRequestIdentityCell({ request }: { request: RequestListItem }) {
	const { t } = useTranslation();
	const commissionQuery = useCommission(request.commissionId);
	const clientQuery = useUserById(request.clientId);

	const commission = request.commission ?? commissionQuery.data ?? null;
	const client = request.client ?? clientQuery.user ?? null;

	const commissionTitle =
		commission?.title ||
		(commissionQuery.isLoading
			? "Loading commission..."
			: "Untitled commission");

	return (
		<div className="flex min-w-0 flex-col justify-center py-0">
			{clientQuery.isPending && !client ? (
				<RequestUserSkeleton
					label={t("ui.loading_client", "Loading client…")}
				/>
			) : (
				<UserIdentity
					user={client}
					showUsername={false}
					description={commissionTitle}
				/>
			)}
		</div>
	);
}

function RequestDateCell({ value }: { value: string }) {
	return (
		<div className="space-y-0.5">
			<p className="text-[14px] font-medium leading-5 text-foreground">
				{formatShortDate(value)}
			</p>
			<p className="text-xs text-muted-foreground">{formatTime(value)}</p>
		</div>
	);
}

function RequestTimelineCell({ request }: { request: RequestListItem }) {
	const timeline = getRequestTimeline(request);

	return (
		<div className="min-w-0">
			<div className="space-y-1">
				<p className="truncate text-[14px] font-medium leading-5 text-foreground">
					{timeline.primary}
				</p>
				<p className="icon-row-3 flex gap-1.5 text-xs leading-5 text-muted-foreground">
					<IconFlag1 className="size-3 shrink-0" />
					<span className="line-clamp-2">{timeline.secondary}</span>
				</p>
			</div>
		</div>
	);
}

function RequestRowActions({
	request,
	viewType,
	onAction,
}: {
	request: RequestListItem;
	viewType: "client" | "artist";
	onAction?: (action: RequestAction, request: RequestListItem) => void;
}) {
	const { t } = useTranslation();
	const status = request.status;
	const payment = getPaymentStatus(request);
	const isAcceptedPaid =
		status === TCommissionRequestStatus.Accepted &&
		payment === TPaymentStatus.Completed;

	return (
		<div className="flex w-full items-center justify-end gap-2 pr-2">
			{viewType === "client" ? (
				<Button
					disabled
					size="lg"
					variant="secondary"
					className="bg-muted/60 hover:bg-muted font-medium"
					onClick={(event) => {
						event.stopPropagation();
						// TODO: invoice action
					}}
				>
					<IconImport className="mr-2 size-4" />
					{t("ui.invoice", "Invoice")}
				</Button>
			) : (
				<>
					{status === TCommissionRequestStatus.Pending && (
						<Button
							size="lg"
							variant="secondary"
							className="bg-muted/60 hover:bg-muted font-medium"
							onClick={(event) => {
								event.stopPropagation();
								onAction?.("review", request);
							}}
						>
							<IconEyeOpen aria-hidden="true" />
							{t("ui.review", "Review")}
						</Button>
					)}

					{isAcceptedPaid && (
						<Button
							disabled
							size="lg"
							variant="secondary"
							className="bg-muted/60 hover:bg-muted font-medium"
							onClick={(event) => {
								event.stopPropagation();
								onAction?.("set_wip", request);
							}}
						>
							<IconHourglass aria-hidden="true" />
							{t("ui.set_to_wip", "Set to WIP")}
						</Button>
					)}

					{status === TCommissionRequestStatus.In_Progress && (
						<Button
							disabled
							size="lg"
							variant="secondary"
							className="bg-muted/60 hover:bg-muted font-medium"
							onClick={(event) => {
								event.stopPropagation();
								onAction?.("final_delivery", request);
							}}
						>
							<IconSend aria-hidden="true" />
							{t("ui.final_delivery", "Final delivery")}
						</Button>
					)}
				</>
			)}

			{status !== TCommissionRequestStatus.Pending &&
				status !== TCommissionRequestStatus.Cancelled && (
					<Button
						aria-label={t("ui.open_chat")}
						disabled
						size="icon-lg"
						variant="ghost"
						onClick={(event) => {
							event.stopPropagation();
							onAction?.("chat", request);
						}}
					>
						<IconBubble2 />
					</Button>
				)}

			{status === TCommissionRequestStatus.Cancelled && (
				<Button
					aria-label={t("ui.archive_this_request")}
					disabled
					size="icon-lg"
					variant="destructive"
					onClick={(event) => {
						event.stopPropagation();
						// TODO: archive action
					}}
				>
					<FilledIconFileZip />
				</Button>
			)}
		</div>
	);
}

function useRequestListColumns({
	viewType,
	onAction,
}: {
	viewType: "client" | "artist";
	onAction?: (action: RequestAction, request: RequestListItem) => void;
}) {
	const { t } = useTranslation();
	return useMemo<ColumnDef<RequestListItem>[]>(() => {
		if (viewType === "artist") {
			return [
				{
					accessorKey: "id",
					id: "client",
					meta: { skeleton: <RequestUserSkeleton /> },
					header: ({ column }) => (
						<DataGridColumnHeader
							title={t("ui.client", "Client")}
							visibility={true}
							column={column}
						/>
					),
					cell: ({ row }) => (
						<ArtistRequestIdentityCell request={row.original} />
					),
					size: 320,
					enableSorting: false,
				},
				{
					accessorKey: "status",
					id: "status",
					header: ({ column }) => (
						<DataGridColumnHeader
							title={t("ui.status", "Status")}
							visibility={true}
							column={column}
						/>
					),
					cell: ({ row }) => <StatusBadge status={row.original.status} />,
					size: 100,
					enableSorting: false,
				},
				{
					accessorKey: "createdAt",
					id: "submitted",
					header: ({ column }) => (
						<DataGridColumnHeader
							title={t("ui.submitted", "Submitted")}
							visibility={true}
							column={column}
						/>
					),
					cell: ({ row }) => <RequestDateCell value={row.original.createdAt} />,
					size: 120,
					enableSorting: false,
				},
				{
					id: "payment",
					header: ({ column }) => (
						<DataGridColumnHeader
							title={t("ui.payment", "Payment")}
							visibility={true}
							column={column}
						/>
					),
					cell: ({ row }) => (
						<PaymentText status={getPaymentStatus(row.original)} />
					),
					size: 120,
					enableSorting: false,
				},
				{
					accessorKey: "updatedAt",
					id: "confirmed",
					header: ({ column }) => (
						<DataGridColumnHeader
							title={t("ui.confirmed", "Confirmed")}
							visibility={true}
							column={column}
						/>
					),
					cell: ({ row }) =>
						row.original.status !== TCommissionRequestStatus.Pending ? (
							<RequestDateCell value={row.original.updatedAt} />
						) : (
							<span className="text-muted-foreground font-medium">-</span>
						),
					size: 120,
					enableSorting: false,
				},
				{
					id: "timeline",
					header: ({ column }) => (
						<DataGridColumnHeader
							title={t("ui.timeline", "Timeline")}
							visibility={true}
							column={column}
						/>
					),
					cell: ({ row }) => <RequestTimelineCell request={row.original} />,
					size: 150,
					enableSorting: false,
				},
				{
					id: "actions",
					header: () => null,
					cell: ({ row }) => (
						<RequestRowActions
							request={row.original}
							viewType={viewType}
							onAction={onAction}
						/>
					),
					size: 180,
					enableSorting: false,
				},
			];
		}

		return [
			{
				accessorKey: "id",
				id: "artist",
				meta: {
					skeleton: (
						<div className="flex items-center gap-4">
							<Skeleton className="h-20 w-32 shrink-0 rounded-2xl" />
							<div className="min-w-0 space-y-2">
								<Skeleton className="h-4 w-32 max-w-full" />
								<RequestUserSkeleton />
							</div>
						</div>
					),
				},
				header: () => null,
				cell: ({ row }) => <RequestIdentityCell request={row.original} />,
				size: 320,
				enableSorting: false,
			},
			{
				accessorKey: "status",
				id: "status",
				header: ({ column }) => (
					<DataGridColumnHeader
						title={t("ui.status", "Status")}
						visibility={true}
						column={column}
					/>
				),
				cell: ({ row }) => <StatusBadge status={row.original.status} />,
				size: 120,
				enableSorting: false,
			},
			{
				accessorKey: "createdAt",
				id: "submitted",
				header: ({ column }) => (
					<DataGridColumnHeader
						title={t("ui.submitted", "Submitted")}
						visibility={true}
						column={column}
					/>
				),
				cell: ({ row }) => <RequestDateCell value={row.original.createdAt} />,
				size: 120,
				enableSorting: false,
			},
			{
				id: "payment",
				header: ({ column }) => (
					<DataGridColumnHeader
						title={t("ui.payment", "Payment")}
						visibility={true}
						column={column}
					/>
				),
				cell: ({ row }) => (
					<PaymentText status={getPaymentStatus(row.original)} />
				),
				size: 100,
				enableSorting: false,
			},
			{
				accessorKey: "updatedAt",
				id: "confirmed",
				header: ({ column }) => (
					<DataGridColumnHeader
						title={t("ui.confirmed", "Confirmed")}
						visibility={true}
						column={column}
					/>
				),
				cell: ({ row }) =>
					row.original.status !== TCommissionRequestStatus.Pending ? (
						<RequestDateCell value={row.original.updatedAt} />
					) : (
						<span className="text-muted-foreground font-medium">-</span>
					),
				size: 140,
				enableSorting: false,
			},
			{
				id: "timeline",
				header: ({ column }) => (
					<DataGridColumnHeader
						title={t("ui.timeline", "Timeline")}
						visibility={true}
						column={column}
					/>
				),
				cell: ({ row }) => <RequestTimelineCell request={row.original} />,
				size: 150,
				enableSorting: false,
			},
			{
				id: "actions",
				header: () => null,
				cell: ({ row }) => (
					<RequestRowActions
						request={row.original}
						viewType={viewType}
						onAction={onAction}
					/>
				),
				size: 180,
				enableSorting: false,
			},
		];
	}, [viewType, onAction, t]);
}

function RequestListTable({
	requests,
	loading,
	totalCount,
	onRequestClick,
	columns,
}: {
	requests: RequestListItem[];
	loading: boolean;
	totalCount?: number;
	onRequestClick: (requestId: string) => void;
	columns: ColumnDef<RequestListItem>[];
}) {
	const table = useReactTable({
		columns,
		data: requests,
		getRowId: (row) => row.id,
		getCoreRowModel: getCoreRowModel(),
		columnResizeMode: "onChange",
	});

	return (
		<DataGridList
			table={table}
			isLoading={loading}
			recordCount={totalCount ?? requests.length}
			onRowClick={(row: RequestListItem) => onRequestClick(row.id)}
			tableClassNames={{
				bodyRow:
					"group border-none [&>td]:border-none [&>td:first-child]:p-1.5",
				edgeCell: "pr-4 pl-0",
			}}
			tableLayout={{
				rowRounded: true,
			}}
		/>
	);
}

function RequestListFooter({
	requests,
	totalCount,
	currentPage,
	totalPages,
	startItem,
	endItem,
	isRefreshing,
	onPageChange,
}: {
	requests: RequestListItem[];
	totalCount?: number;
	currentPage: number;
	totalPages: number;
	startItem: number;
	endItem: number;
	isRefreshing: boolean;
	onPageChange?: (page: number) => void;
}) {
	const paginationItems = useMemo(
		() => generatePaginationItems(currentPage, totalPages),
		[currentPage, totalPages],
	);

	return (
		<div className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center">
			<RequestListSummary
				requests={requests}
				totalCount={totalCount}
				currentPage={currentPage}
				totalPages={totalPages}
				startItem={startItem}
				endItem={endItem}
				isRefreshing={isRefreshing}
			/>

			{totalPages > 1 ? (
				<RequestListPagination
					currentPage={currentPage}
					totalPages={totalPages}
					paginationItems={paginationItems}
					onPageChange={onPageChange}
				/>
			) : null}
		</div>
	);
}

function RequestListSummary({
	requests,
	totalCount,
	currentPage,
	totalPages,
	startItem,
	endItem,
	isRefreshing,
}: {
	requests: RequestListItem[];
	totalCount?: number;
	currentPage: number;
	totalPages: number;
	startItem: number;
	endItem: number;
	isRefreshing: boolean;
}) {
	const { t } = useTranslation();
	return (
		<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
			<span>
				{t("ui.showing", "Showing")}{" "}
				<span className="font-medium text-foreground">{startItem}</span>–
				<span className="font-medium text-foreground">{endItem}</span>{" "}
				{t("ui.of", "of")}{" "}
				<span className="font-medium text-foreground">
					{totalCount ?? requests.length}
				</span>{" "}
				{t("ui.requests_8f5fc4", "requests")}
			</span>

			<span>
				{t("ui.page", "Page")}{" "}
				<span className="font-medium text-foreground">{currentPage}</span>{" "}
				{t("ui.of", "of")}{" "}
				<span className="font-medium text-foreground">{totalPages}</span>
			</span>

			{isRefreshing ? (
				<span className="inline-flex items-center gap-1.5">
					{t("ui.refreshing", "Refreshing")}
				</span>
			) : null}
		</div>
	);
}

function RequestListPagination({
	currentPage,
	totalPages,
	paginationItems,
	onPageChange,
}: {
	currentPage: number;
	totalPages: number;
	paginationItems: ReturnType<typeof generatePaginationItems>;
	onPageChange?: (page: number) => void;
}) {
	return (
		<div className="md:ml-auto">
			<Pagination className="w-auto justify-start md:justify-end">
				<PaginationContent>
					<PaginationItem>
						<PaginationPrevious
							onClick={(event) => {
								event.preventDefault();

								if (currentPage > 1) {
									onPageChange?.(currentPage - 1);
								}
							}}
							className={cn(
								currentPage <= 1 && "pointer-events-none opacity-50",
							)}
						/>
					</PaginationItem>

					{paginationItems.map((item) =>
						typeof item !== "number" ? (
							<PaginationItem key={item}>
								<PaginationEllipsis />
							</PaginationItem>
						) : (
							<PaginationItem key={item}>
								<PaginationLink
									isActive={item === currentPage}
									onClick={(event) => {
										event.preventDefault();
										onPageChange?.(item);
									}}
								>
									{item}
								</PaginationLink>
							</PaginationItem>
						),
					)}

					<PaginationItem>
						<PaginationNext
							onClick={(event) => {
								event.preventDefault();

								if (currentPage < totalPages) {
									onPageChange?.(currentPage + 1);
								}
							}}
							className={cn(
								currentPage >= totalPages && "pointer-events-none opacity-50",
							)}
						/>
					</PaginationItem>
				</PaginationContent>
			</Pagination>
		</div>
	);
}

export function RequestList({
	requests,
	onRequestClick,
	className,
	totalCount,
	isPending = true,
	currentPage = 1,
	totalPages = 1,
	startItem = 0,
	endItem = 0,
	isRefreshing = false,
	viewType = "client",
	onPageChange,
	onAction,
}: RequestListProps) {
	const { t } = useTranslation();
	const columns = useRequestListColumns({ viewType, onAction });
	const loading = isPending && requests.length === 0;

	if (requests.length === 0 && !isPending) {
		return (
			<div className={cn("w-full", className)}>
				<EmptyPage title={t("ui.no_requests_found", "No requests found")} />
			</div>
		);
	}

	return (
		<div className={cn("w-full", className)}>
			<div className="overflow-hidden">
				<RequestListTable
					requests={requests}
					loading={loading}
					totalCount={totalCount}
					onRequestClick={onRequestClick}
					columns={columns}
				/>

				{loading ? (
					<div role="status" className="px-4 py-3">
						<span className="sr-only">{t("ui.loading")}</span>
						<Skeleton className="h-4 w-32" />
					</div>
				) : (
					<RequestListFooter
						requests={requests}
						totalCount={totalCount}
						currentPage={currentPage}
						totalPages={totalPages}
						startItem={startItem}
						endItem={endItem}
						isRefreshing={isRefreshing}
						onPageChange={onPageChange}
					/>
				)}
			</div>
		</div>
	);
}
