import { IconCalendarDays } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCalendarDays";
import { IconCheckmark1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark1";
import { IconClock3OClock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconClock3OClock";
import { IconCreditCard1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCreditCard1";
import { IconCrossLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossLarge";
import { IconFlag1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFlag1";
import { IconSettingsSliderThree } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSettingsSliderThree";
import { useMemo } from "react";
import type { FilterGroup } from "@/components/layout/filter-bar";
import {
	getPaymentFilterValue,
	getRequestTimelineFilterValue,
	type RequestItem,
	stageLabel,
} from "./helpers";
import { TCommissionRequestStatus } from "@/types/commissions";
import { TPaymentStatus } from "@/types/payment";
import { useTranslation } from "react-i18next";

export function useMyRequestFilterGroups() {
	const { t } = useTranslation();
	return useMemo<FilterGroup<RequestItem>[]>(
		() => [
			{
				id: "status",
				label: t("ui.status", "Status"),
				type: "select",
				icon: IconSettingsSliderThree,
				getItemValue: (request) => request.status,
				options: [
					{
						id: TCommissionRequestStatus.Pending,
						label: stageLabel(TCommissionRequestStatus.Pending),
					},
					{
						id: TCommissionRequestStatus.Accepted,
						label: stageLabel(TCommissionRequestStatus.Accepted),
					},
					{
						id: TCommissionRequestStatus.In_Progress,
						label: stageLabel(TCommissionRequestStatus.In_Progress),
					},
					{
						id: TCommissionRequestStatus.Delivered,
						label: stageLabel(TCommissionRequestStatus.Delivered),
					},
					{
						id: TCommissionRequestStatus.Completed,
						label: stageLabel(TCommissionRequestStatus.Completed),
					},
					{
						id: TCommissionRequestStatus.Cancelled,
						label: stageLabel(TCommissionRequestStatus.Cancelled),
					},
				],
			},
			{
				id: "payment",
				label: t("ui.payment", "Payment"),
				type: "select",
				icon: IconCreditCard1,
				getItemValue: (request) => getPaymentFilterValue(request),
				options: [
					{
						id: TPaymentStatus.Pending,
						label: t("ui.pending", "Pending"),
						icon: IconClock3OClock,
					},
					{
						id: TPaymentStatus.Completed,
						label: t("ui.paid", "Paid"),
						icon: IconCheckmark1,
					},
					{
						id: TPaymentStatus.Failed,
						label: t("ui.failed", "Failed"),
						icon: IconCrossLarge,
					},
					{
						id: TPaymentStatus.Refunded,
						label: t("ui.refunded", "Refunded"),
						icon: IconCrossLarge,
					},
				],
			},
			{
				id: "timeline",
				label: t("ui.timeline", "Timeline"),
				type: "select",
				icon: IconFlag1,
				getItemValue: (request) => getRequestTimelineFilterValue(request),
				options: [
					{
						id: "awaiting_review",
						label: t("ui.awaiting_review", "Awaiting review"),
					},
					{ id: "accepted", label: t("ui.accepted", "Accepted") },
					{ id: "in_progress", label: t("ui.in_progress", "In progress") },
					{ id: "delivered", label: t("ui.delivered", "Delivered") },
					{ id: "completed", label: t("ui.completed", "Completed") },
					{ id: "cancelled", label: t("ui.cancelled", "Cancelled") },
				],
			},
			{
				id: "submittedDate",
				label: t("ui.submitted_date", "Submitted date"),
				type: "date",
				icon: IconCalendarDays,
				getItemValue: (request) => new Date(request.createdAt),
			},
		],
		[t],
	);
}
