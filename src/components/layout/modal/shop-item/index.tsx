import { IconShoppingBagAdd2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconShoppingBagAdd2";
import { IconCreditCard1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCreditCard1";
import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeOpen";
import { IconUserAdd } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserAdd";
import { HorizontalScrollShadow } from "@/components/ui/drag-scroll";
import { Typography } from "@heroui/react";
import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { IconCrossLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossLarge";
import { IconImport } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImport";
import { IconStar } from "@central-icons-react/round-filled-radius-3-stroke-2/IconStar";
import { IconTag } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTag";
import { useTranslation } from "react-i18next";
import { EmptyPage } from "@/components/layout/empty-page";
import User from "@/components/layout/profile/user";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Field,
	FieldContent,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupNumberInput,
} from "@/components/ui/input-group";
import { MarkdownDisplay } from "@/components/ui/markdown-display";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useShopItem } from "@/hooks/shop";
import { Elevated } from "@/lib/elevated";
import { UniversalModalLayout } from "../universal-modal-layout";

export function ShopItemModal({
	itemId,
	open,
	onOpenChange,
}: {
	itemId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { t } = useTranslation();
	const { data: item, isLoading } = useShopItem(itemId);

	if (isLoading) {
		return (
			<UniversalModalLayout
				open={open}
				onOpenChange={onOpenChange}
				title={t("ui.loading_shop_item", "Loading shop item...")}
				mediaContent={<Skeleton className="w-full h-full min-h-[300px]" />}
				detailsContent={
					<div className="flex flex-col gap-4 p-4">
						<Skeleton className="h-8 w-3/4" />
						<Skeleton className="h-4 w-1/2" />
						<Skeleton className="h-4 w-full" />
					</div>
				}
			/>
		);
	}

	if (!item) {
		return (
			<UniversalModalLayout
				open={open}
				onOpenChange={onOpenChange}
				title={t("ui.shop")}
				mediaContent={null}
				detailsContent={
					<EmptyPage
						title={t("ui.no_items_found")}
						description={t("ui.shop_feature_is_coming_soon")}
					/>
				}
			/>
		);
	}

	const displayImages =
		item.images && item.images.length > 0 ? item.images : [item.coverImage];

	return (
		<UniversalModalLayout
			open={open}
			onOpenChange={onOpenChange}
			title={item.title}
			showBookmark={true}
			isBookmarked={item.isBookmarked}
			mediaClassName="bg-transparent"
			mediaContent={
				<>
					{/* Mobile & Tablet View (< lg) */}
					<HorizontalScrollShadow
						className="flex w-full gap-4 p-4 lg:hidden"
						hideScrollBar
					>
						{displayImages.map((src, index) => (
							<div
								key={`${src}-${index}`}
								className="relative flex h-[250px] w-3/4 shrink-0 items-center justify-center rounded-lg"
							>
								<img
									src={src}
									alt={`${item.title} - ${index + 1}`}
									className="h-full w-full rounded-lg object-cover shadow-sm"
								/>
							</div>
						))}
					</HorizontalScrollShadow>

					{/* Desktop View (>= lg) */}
					<div className="hidden flex-col gap-4 p-4 lg:flex">
						{displayImages.map((src, index) => (
							<div
								key={`${src}-${index}`}
								className="relative flex min-h-[40vh] w-full items-center justify-center rounded-lg"
							>
								<img
									src={src}
									alt={`${item.title} - ${index + 1}`}
									className="max-h-[85vh] w-auto max-w-full rounded-lg object-contain shadow-sm"
								/>
							</div>
						))}
					</div>
				</>
			}
			detailsContent={
				<div className="flex h-full flex-col overflow-hidden">
					<div className="min-h-0 flex-1 overflow-y-auto">
						<div className="space-y-8 px-6 pt-6 pb-6">
							{/* Header Section */}
							<div className="space-y-4">
								<div className="flex items-center justify-between gap-3">
									<User
										user={item.author}
										showUsername={false}
										avatarSize="sm"
										buttonClassName="py-0 h-fit w-fit"
									/>
									<Button disabled><IconUserAdd aria-hidden="true" /> {t("ui.follow", "Follow")}</Button>
								</div>

								{item.discountPct && (
									<Badge
										variant="secondary"
										className="bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/50 dark:text-fuchsia-400 hover:bg-fuchsia-100 dark:hover:bg-fuchsia-950/50 px-2 py-0.5 w-fit"
									>
										<IconTag className="size-3 mr-1" />
										{item.discountPct}
										{t("ui.off", "% off")}
									</Badge>
								)}

								<Typography.Heading level={2}>{item.title}</Typography.Heading>

								<div className="flex items-center gap-4 text-sm font-medium text-muted-foreground">
									<div className="icon-row-4 flex gap-1">
										<IconStar className="size-4 text-yellow-500" />
										<Typography.Paragraph size={"sm"}>
											{item.rating.toFixed(1)}
										</Typography.Paragraph>
										<Typography.Paragraph size={"sm"}>
											{t("ui.1_review", "• 1 review")}
										</Typography.Paragraph>
									</div>
									<div className="icon-row-4 flex gap-1.5">
										<IconTag className="size-4" />
										<Typography.Paragraph
											size={"sm"}
											className="text-muted-foreground"
										>
											{item.salesCount} {t("ui.sold", "sold")}
										</Typography.Paragraph>
									</div>
								</div>
							</div>

							{/* Payment Section */}
							<div className="space-y-6">
								<Field className="space-y-4">
									<FieldLabel className="w-full justify-between">
										<Typography.Heading level={5}>
											{t(
												"ui.how_much_would_you_like_to_pay",
												"How much would you like to pay?",
											)}
										</Typography.Heading>
									</FieldLabel>
									<InputGroup>
										<InputGroupAddon className="font-bold text-lg">
											zł
										</InputGroupAddon>
										<InputGroupNumberInput
											placeholder={t("ui.25_72_or_more", "25.72 or more")}
										/>
									</InputGroup>
								</Field>

								{item.discountPct && (
									<div className="flex items-center gap-2 text-sm">
										<Badge
											variant="secondary"
											className="bg-transparent border-none text-fuchsia-500 p-0 font-bold"
										>
											<IconTag className="size-4 mr-1.5" />
											{t("ui.was", "Was")} {item.currencyCode}{" "}
											{item.originalPrice?.toFixed(2)} ({item.discountPct}
											{t("ui.off_1a3fb5", "% off)")}
										</Badge>
										<div className="icon-row-4 ml-2 flex gap-1.5 text-muted-foreground">
											<IconBubble2 className="size-4" />
											<span>
												{item.author.username} {t("ui.suggests", "suggests")}{" "}
												{item.currencyCode} {item.price.toFixed(2)}
											</span>
										</div>
									</div>
								)}

								{/* License Options */}
								<FieldGroup className="gap-3">
									<Field orientation="horizontal" className="items-start">
										<Checkbox id="license-personal" checked disabled />
										<FieldContent className="flex-1">
											<div className="flex items-start justify-between">
												<FieldLabel
													htmlFor="license-personal"
													className="cursor-not-allowed font-normal text-muted-foreground/70"
												>
													{t("ui.personal", "Personal")}
												</FieldLabel>
												<div className="flex items-baseline gap-2 whitespace-nowrap">
													<Typography.Paragraph
														size={"xs"}
														className="font-semibold text-fuchsia-500"
													>
														PLN 25.72
													</Typography.Paragraph>
													<Typography.Paragraph
														size={"xs"}
														className="line-through text-muted-foreground"
													>
														PLN 36.74
													</Typography.Paragraph>
												</div>
											</div>
										</FieldContent>
									</Field>

									<Field orientation="horizontal" className="items-start">
										<Checkbox id="license-commercial" />
										<FieldContent className="flex-1">
											<div className="flex items-start justify-between">
												<FieldLabel
													htmlFor="license-commercial"
													className="cursor-pointer font-normal"
												>
													{t("ui.commercial_content", "Commercial: Content")}
												</FieldLabel>
												<Typography.Paragraph
													size={"xs"}
													className="whitespace-nowrap text-muted-foreground"
												>
													+ PLN 73.48
												</Typography.Paragraph>
											</div>
										</FieldContent>
									</Field>

									<Field orientation="horizontal" className="items-start">
										<IconCrossLarge
											size={16}
											className="cursor-not-allowed text-muted-foreground/70"
										/>
										<FieldContent className="flex-1">
											<div className="flex items-start justify-between">
												<FieldLabel
													htmlFor="license-merch"
													className="cursor-not-allowed font-normal text-muted-foreground/70 line-through"
												>
													{t(
														"ui.commercial_merchandising",
														"Commercial: Merchandising",
													)}
												</FieldLabel>
											</div>
										</FieldContent>
									</Field>
								</FieldGroup>
							</div>

							<Separator />

							{/* Digital Download Info */}
							{/* TODO: add categories? */}
							<Elevated
								shadowLevel={0}
								className="icon-row-9 flex gap-4 p-4 rounded-2xl"
							>
								<div className="row-icon p-2 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
									<IconImport className="size-5" />
								</div>
								<div className="row-copy flex flex-col gap-1 flex-1">
									<h4 className="font-semibold">
										{t("ui.digital_download", "Digital download")}
									</h4>
									<p className="text-sm text-muted-foreground leading-relaxed">
										{t(
											"ui.files_are_instantly_available_after_purchase_returns_and_exchanges_are_not_",
											"Files are instantly available after purchase. Returns and exchanges are not accepted.",
										)}
									</p>
								</div>
							</Elevated>

							{/* Description Section */}
							<Elevated shadowLevel={0} className="p-6 rounded-3xl space-y-6">
								<div className="flex items-center justify-between">
									<h3 className="font-bold text-lg">
										{t("ui.details", "Details")}
									</h3>
								</div>

								<div className="leading-relaxed text-[15px] space-y-4">
									{item.description ? (
										<MarkdownDisplay content={item.description} />
									) : (
										<p className="text-muted-foreground text-base italic">
											{t(
												"ui.no_description_provided",
												"No description provided.",
											)}
										</p>
									)}
								</div>

								{item.description && (
									<Button disabled variant="ghost" className="w-full">
										<IconEyeOpen aria-hidden="true" />
										{t("ui.read_more", "Read more")}
									</Button>
								)}
							</Elevated>
						</div>
					</div>

					<div className="sticky bottom-0 z-20 bg-background border-t">
						<div className="space-y-4 p-6 pb-8 md:pb-6">
							<div data-slot="dialog-footer" className="flex flex-col gap-3">
								<div className="flex min-w-0 gap-3">
									<Button
										disabled
										size="xl"
										className="min-w-0 flex-1 bg-accent text-accent-foreground hover:bg-accent/90"
									>
										<IconCreditCard1 aria-hidden="true" />
										{t("ui.buy_now", "Buy now")}
									</Button>
									<Button
										aria-label={t("ui.open_chat")}
										disabled
										size="icon-2xl"
										variant="secondary"
										className="shrink-0"
									>
										<IconBubble2 />
									</Button>
								</div>
								<Button
									disabled
									size="xl"
									variant="default"
									className="w-full bg-foreground text-background hover:bg-foreground/90"
								>
									<IconShoppingBagAdd2 aria-hidden="true" />
									{t("ui.add_to_basket", "Add to basket")}
								</Button>
							</div>
						</div>
					</div>
				</div>
			}
		/>
	);
}
