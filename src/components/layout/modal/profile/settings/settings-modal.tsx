"use client";

import { IconChainLink2 as FilledIconChainLink2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconChainLink2";
import { IconFloppyDisk1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFloppyDisk1";
import { IconColorPalette as FilledColorPalette } from "@central-icons-react/round-filled-radius-3-stroke-2/IconColorPalette";
import { IconGlobe as FilledGlobe } from "@central-icons-react/round-filled-radius-3-stroke-2/IconGlobe";
import { IconKey1 as FilledKey } from "@central-icons-react/round-filled-radius-3-stroke-2/IconKey1";
import { IconUser as FilledUser } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUser";
import { AccessibilitySettings } from "./accessibility-settings";
import { PaymentLinksPreview } from "./payment-links-preview";
import { DemoProfileSettings } from "./demo-profile-settings";
import { savePaymentLinksKey } from "@/api/profile-payment-methods";
import { PAYMENT_DEMO_PROFILE_ID } from "@/lib/payment-methods";
import { useIsMutating } from "@tanstack/react-query";
import { PasswordUpdateForm } from "@/components/layout/auth/form/password";

import { useForm } from "@tanstack/react-form";
import type { TFunction } from "i18next";
import { IconBell2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBell2";
import { IconChainLink2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChainLink2";
import { IconCheckmark1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark1";
import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { IconCirclePerson } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCirclePerson";
import { IconColorPalette } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconColorPalette";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconGlobe } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconGlobe";
import { IconKey1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconKey1";
import { IconMoon } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMoon";
import { IconShield } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShield";
import { IconStudioDisplay } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconStudioDisplay";
import { IconSun } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSun";
import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import {
	type ComponentType,
	type CSSProperties,
	type ReactNode,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { equalProfileBadges, type ProfileBadgeId } from "@/lib/profile-badges";
import { useIsTablet } from "@/hooks/ui/use-mobile";
import { useProfileBadges } from "@/hooks/user/use-profile-badges";
import { useUpdateProfile } from "@/hooks/user/use-update-profile";
import type { ProfileEditorValues } from "@/components/layout/profile/profile-editor";
import { SettingsProfileEditor } from "@/components/layout/profile/settings-profile-editor";
import { useLanguageSelection } from "@/components/layout/select/language";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldGroup,
	FieldLabel,
	FieldTitle,
} from "@/components/ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import { LanguageFlag } from "@/components/ui/language-flag";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuItem,
	SidebarProvider,
} from "@/components/ui/sidebar";
import { Switch } from "@/components/ui/switch";
import { getLanguageSearchKeywords, languages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import { useTheme } from "@/providers/theme";
import type { TUserResponse } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import "./settings-modal.css";

type SettingsSection =
	| "profile"
	| "account"
	| "appearance"
	| "notifications"
	| "privacy"
	| "language"
	| "accessibility"
	| "connections";

// Only these sections currently apply or persist their changes.
const SUPPORTED_SETTINGS_SECTIONS = new Set<SettingsSection>([
	"profile",
	"account",
	"appearance",
	"language",
]);

interface SettingsNavigationItem {
	id: SettingsSection;
	name: string;
	description: string;
	icon: ComponentType<{ className?: string }>;
	activeIcon?: ComponentType<{ className?: string }>;
}

interface UserSettingsModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSave?: () => void;
}

function getSettingsNavigation(t: TFunction): SettingsNavigationItem[] {
	return [
		{
			id: "profile",
			name: t("settings.navigation.profile.title", "Profile"),
			description: t(
				"settings.navigation.profile.description",
				"Public profile information",
			),
			icon: IconUser,
			activeIcon: FilledUser,
		},
		{
			id: "account",
			name: t("settings.navigation.account.title", "Account"),
			description: t(
				"settings.navigation.account.description",
				"Email, password and account access",
			),
			icon: IconKey1,
			activeIcon: FilledKey,
		},
		{
			id: "appearance",
			name: t("settings.navigation.appearance.title", "Appearance"),
			description: t(
				"settings.navigation.appearance.description",
				"Theme and interface preferences",
			),
			icon: IconColorPalette,
			activeIcon: FilledColorPalette,
		},
		{
			id: "notifications",
			name: t("settings.navigation.notifications.title", "Notifications"),
			description: t(
				"settings.navigation.notifications.description",
				"Control when we notify you",
			),
			icon: IconBell2,
		},
		{
			id: "privacy",
			name: t("settings.navigation.privacy.title", "Privacy & visibility"),
			description: t(
				"settings.navigation.privacy.description",
				"Manage profile visibility",
			),
			icon: IconShield,
		},
		{
			id: "language",
			name: t("settings.navigation.language.title", "Language & region"),
			description: t(
				"settings.navigation.language.description",
				"Language, region and formatting",
			),
			icon: IconGlobe,
			activeIcon: FilledGlobe,
		},
		{
			id: "accessibility",
			name: t("settings.navigation.accessibility.title", "Accessibility"),
			description: t(
				"settings.navigation.accessibility.description",
				"Motion and visual preferences",
			),
			icon: IconCirclePerson,
		},
		{
			id: "connections",
			name: t("settings.navigation.connections.title", "Connected accounts"),
			description: t(
				"settings.navigation.connections.description",
				"Manage external services",
			),
			icon: IconChainLink2,
		},
	];
}

const EMPTY_PROFILE_VALUES: ProfileEditorValues = {
	avatar_url: "",
	cover_url: "",
	display_name: "",
	username: "",
	bio: "",
	accent_color: "",
};

function getProfileEditorValues(
	user?: TUserResponse | null,
	badges?: ProfileBadgeId[],
): ProfileEditorValues {
	if (!user) {
		return EMPTY_PROFILE_VALUES;
	}

	return {
		featured_badges: badges,
		avatar_url: user.avatarPath ?? "",
		cover_url: user.coverPath ?? "",
		display_name: user.displayName,
		username: user.username,
		bio: user.bio ?? "",
		accent_color: user.accentColor ?? "",
	};
}

export function UserSettingsModal({
	open,
	onOpenChange,
	onSave,
}: UserSettingsModalProps) {
	const { t } = useTranslation();
	const [closing, setClosing] = useState(false);
	const content = useRef<HTMLDivElement>(null);
	const returnFocus = useRef<HTMLElement | null>(null);
	const afterClose = useRef<(() => void) | null>(null);
	const mounted = useRef(true);
	useLayoutEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	useLayoutEffect(() => {
		if (open) {
			afterClose.current = null;
			setClosing(false);
		}
	}, [open]);
	const close = (done = () => onOpenChange(false)) => {
		if (afterClose.current) return;
		afterClose.current = done;
		setClosing(true);
	};

	return (
		<Dialog
			open={open && !closing}
			onOpenChange={(next) => {
				if (next) onOpenChange(true);
				else close();
			}}
		>
			<DialogContent
				ref={content}
				tabIndex={-1}
				showCloseButton={false}
				overlayClassName="settings-dialog-overlay"
				onEscapeKeyDown={(event) => {
					if (content.current?.querySelector("[data-badge-dragging]")) event.preventDefault();
				}}
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					returnFocus.current =
						document.activeElement instanceof HTMLElement
							? document.activeElement
							: null;
					content.current?.focus({ preventScroll: true });
				}}
				onCloseAutoFocus={(event) => {
					if (!mounted.current || !afterClose.current) return;
					event.preventDefault();
					if (returnFocus.current?.isConnected)
						returnFocus.current.focus({ preventScroll: true });
					const done = afterClose.current;
					afterClose.current = null;
					done();
				}}
				className="settings-dialog flex h-[min(48rem,calc(100dvh-2rem))] w-[calc(100vw-2rem)] max-w-5xl! gap-0 overflow-hidden rounded-3xl border bg-background p-0 shadow-lg"
			>
				<div className="flex size-full min-h-0 overflow-hidden rounded-[inherit]">
					<DialogTitle className="sr-only">
						{t("settings.title", "User settings")}
					</DialogTitle>

					<DialogDescription className="sr-only">
						{t(
							"settings.description",
							"Manage your profile, account and application preferences.",
						)}
					</DialogDescription>

					<UserSettingsPanel
						className="min-h-0"
						headerAction={
							<DialogClose asChild>
								<Button
									type="button"
									variant="ghost"
									size="icon-xl"
									aria-label={t(
										"settings.dialog.close",
										"Close settings dialog",
									)}
								>
									<IconCrossMedium aria-hidden="true" />
								</Button>
							</DialogClose>
						}
						onCancel={() => close()}
						onSave={() => close(onSave)}
					/>
				</div>
			</DialogContent>
		</Dialog>
	);
}

interface UserSettingsPanelProps {
	layout?: "dialog" | "page";
	className?: string;
	headerAction?: ReactNode;
	onCancel?: () => void;
	onSave?: () => void;
}

export function UserSettingsPanel({
	layout = "dialog",
	className,
	headerAction,
	onCancel,
	onSave,
}: UserSettingsPanelProps) {
	const { t } = useTranslation();
	const { user, authEmail } = useAuth();
	const navigation = useMemo(() => getSettingsNavigation(t), [t]);
	const [activeSection, setActiveSection] =
		useState<SettingsSection>("profile");
	const badgePreferences = useProfileBadges(user);
	const profileInitialValues = useMemo(
		() => getProfileEditorValues(user, badgePreferences.selected),
		[user, badgePreferences.selected],
	);
	const accountEmail = authEmail ?? "";
	const updateProfile = useUpdateProfile();
	const savingProfile = useIsMutating({ mutationKey: savePaymentLinksKey }) > 0 || updateProfile.isPending;
	const saveProfile = async (
		values: ProfileEditorValues,
		initialValues: ProfileEditorValues,
	) => {
		const saved = await updateProfile.mutateAsync({
			values,
			initialValues,
		});
		const badgesChanged = !equalProfileBadges(values.featured_badges, initialValues.featured_badges);
		if (badgesChanged) {
			try {
				badgePreferences.save(values.featured_badges ?? []);
			} catch {
				throw new Error(t("profile_badges.save_failed"));
			}
		}
		if (saved) return "userId" in saved ? getProfileEditorValues(saved, values.featured_badges) : { ...values, username: saved.username };
		return badgesChanged ? values : null;
	};

	const activeItem =
		navigation.find((item) => item.id === activeSection) ?? navigation[0];
	const isPage = layout === "page";
	const isTablet = useIsTablet();
	const actionsInSidebar = isPage && !isTablet;
	const Title = isPage ? "h1" : "p";
	const SectionTitle = isPage ? "h2" : "p";
	const activeNavVariant = isPage ? "default" : "secondary";

	function selectSection(section: SettingsSection) {
		if (section === activeSection) return;
		setActiveSection(section);
		if (isPage && window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
	}

	const actions = (
		<footer className={cn(
			"flex shrink-0 items-center justify-end gap-2 bg-inherit py-3 sm:py-4",
			isPage ? "empty:hidden" : "border-t",
			!actionsInSidebar && (isPage ? "px-4 sm:px-6" : "px-3 sm:px-4"),
		)}>
			{onCancel && (
				<Button
					size="responsive-xl"
					type="button"
					variant="outline"
					className="min-w-0 flex-1 sm:flex-none"
					disabled={savingProfile}
					onClick={onCancel}
				>
					<IconCrossMedium aria-hidden="true" />
					{t("common.cancel", "Cancel")}
				</Button>
			)}

			{activeSection !== "account" && (
				<Button
					size="responsive-xl"
					type="submit"
					form={`${activeSection}-settings-form`}
					disabled={savingProfile || activeSection !== "profile"}
					aria-busy={savingProfile}
					className={cn("min-w-0 flex-1", !actionsInSidebar && "sm:flex-none")}
				>
					<IconFloppyDisk1 aria-hidden="true" />
					{savingProfile
						? t("settings.profile.saving", "Saving profile…")
						: t("common.save_changes", "Save changes")}
				</Button>
			)}
		</footer>
	);

	return (
		<SidebarProvider
			className={cn("settings-panel min-h-0 flex-1 items-stretch bg-background", !isPage && "overflow-hidden", className)}
			style={
				{
					"--sidebar-width": isPage ? "var(--settings-rail-width, 15rem)" : "14rem",
				} as CSSProperties
			}
		>
			<Sidebar
				collapsible="none"
				className={cn("hidden shrink-0 bg-background lg:flex", isPage ? "sticky top-16 h-[calc(100dvh-4rem)] self-start" : "border-r")}
			>
				<SidebarContent className="gap-0">
					<div className={cn("flex shrink-0 items-center", isPage ? "h-22" : "h-18 border-b px-5")}>
						<div>
							<Title className={cn("font-semibold", isPage && "text-2xl tracking-tight")}>
								{t("settings.sidebar.title", "Settings")}
							</Title>

							<p className={cn("text-xs text-muted-foreground", isPage && "mt-1 text-sm")}>
								{t("settings.sidebar.description", "Manage your account")}
							</p>
						</div>
					</div>

					<SidebarGroup className={isPage ? "px-0 pt-3" : "gap-1 px-3 py-4"}>
						{!isPage && (
							<SidebarGroupLabel>
								{t("settings.sidebar.group", "User settings")}
							</SidebarGroupLabel>
						)}

						<nav
							aria-label={t("settings.sidebar.group", "User settings")}
							data-slot="button-group"
							className={isPage ? "settings-navigation" : undefined}
						>
							<SidebarMenu>
								{navigation.map((item) => {
									const isActive = activeSection === item.id;
									const Icon = isPage && isActive ? (item.activeIcon ?? item.icon) : item.icon;

									return (
										<SidebarMenuItem key={item.id} className="grid">
											<Button
												type="button"
												disabled={
													updateProfile.isPending ||
													!SUPPORTED_SETTINGS_SECTIONS.has(item.id)
												}
												variant={isActive ? activeNavVariant : "ghost"}
												aria-current={isActive ? "page" : undefined}
												size="xl"
												className={cn(
													"w-full justify-start gap-3 px-3",
													isPage && "min-h-11 rounded-(--settings-nav-item-radius)",
												)}
												onClick={() => selectSection(item.id)}
											>
												<Icon aria-hidden="true" />

												<span className="min-w-0 truncate text-start text-sm font-medium">{item.name}</span>
											</Button>
										</SidebarMenuItem>
									);
								})}
							</SidebarMenu>
						</nav>
					</SidebarGroup>
				</SidebarContent>
				{actionsInSidebar && actions}
			</Sidebar>

			<section
				aria-label={activeItem.name}
				className={cn("flex min-h-0 min-w-0 flex-1 flex-col", isPage ? "mx-auto w-full max-w-3xl" : "overflow-hidden")}
			>
				<header className={cn(
					"flex h-18 shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-6",
					isPage ? "lg:h-22 lg:px-1" : "border-b",
				)}>
					<div className="min-w-0">
						<Title
							className={cn(
								"truncate font-semibold lg:hidden",
								isPage ? "text-xl tracking-tight" : "hidden",
							)}
						>
							{t("settings.title", "User settings")}
						</Title>

						<SectionTitle
							className={cn(
								"truncate font-semibold text-foreground",
								isPage && "hidden text-2xl tracking-tight lg:block",
							)}
						>
							{activeItem.name}
						</SectionTitle>

						<p
							className={cn(
								"text-sm text-muted-foreground",
								isPage && "mt-1 hidden lg:block",
							)}
						>
							{activeItem.description}
						</p>
					</div>
					{headerAction}
				</header>

				<div className={cn("shrink-0 px-4 pb-4 pt-2 sm:px-6 lg:hidden", !isPage && "border-b")}>
					<label htmlFor="mobile-settings-section" className="sr-only">
						{t("settings.mobile.section_label", "Settings section")}
					</label>

					<Select
						value={activeSection}
						onValueChange={(value) =>
							selectSection(value as SettingsSection)
						}
					>
						<SelectTrigger
							id="mobile-settings-section"
							className="h-11! w-full rounded-full bg-surface-2"
						>
							<SelectValue
								placeholder={t(
									"settings.mobile.select_section",
									"Select a settings section",
								)}
							/>
						</SelectTrigger>

						<SelectContent>
							{navigation.map((item) => (
								<SelectItem
									key={item.id}
									value={item.id}
									disabled={!SUPPORTED_SETTINGS_SECTIONS.has(item.id)}
								>
									{item.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className={cn("relative flex-1", !isPage && "min-h-0 overflow-y-auto overscroll-contain")}>
					<div className={cn("mx-auto w-full max-w-3xl p-4 sm:p-6", isPage && "lg:max-w-none lg:px-1 lg:pt-3")}>
						<SettingsSectionContent
							section={activeSection}
							profileInitialValues={profileInitialValues}
							badgeUser={user}
							accountEmail={accountEmail}
							onProfileSubmit={saveProfile}
							onSave={onSave}
						/>
					</div>
				</div>

				{!actionsInSidebar && actions}
			</section>
		</SidebarProvider>
	);
}

function SettingsSectionContent({
	badgeUser,
	section,
	profileInitialValues,
	accountEmail,
	onProfileSubmit,
	onSave,
}: {
	badgeUser?: TUserResponse | null;
	section: SettingsSection;
	profileInitialValues: ProfileEditorValues;
	accountEmail: string;
	onProfileSubmit: ProfileSettingsProps["onSubmit"];
	onSave?: () => void;
}) {
	switch (section) {
		case "profile":
			return (
				<ProfileSettings
					badgeUser={badgeUser}
					initialValues={profileInitialValues}
					onSubmit={onProfileSubmit}
				/>
			);

		case "account":
			return <AccountSettings email={accountEmail} />;

		case "appearance":
			return <AppearanceSettings onSubmit={onSave} />;

		case "notifications":
			return <NotificationSettings onSubmit={onSave} />;

		case "privacy":
			return <PrivacySettings onSubmit={onSave} />;

		case "language":
			return <LanguageSettings onSubmit={onSave} />;

		case "accessibility":
			return <AccessibilitySettings onSubmit={onSave} />;

		case "connections":
			return <ConnectedAccountsSettings onSubmit={onSave} />;

		default:
			return null;
	}
}

export interface ProfileSettingsProps {
	badgeUser?: TUserResponse | null;
	initialValues?: ProfileEditorValues;
	onSubmit?: (
		values: ProfileEditorValues,
		initialValues: ProfileEditorValues,
	) =>
		| void
		| ProfileEditorValues
		| null
		| Promise<void | ProfileEditorValues | null>;
}

export function ProfileSettings({
	badgeUser,
	initialValues,
	onSubmit,
}: ProfileSettingsProps) {
	if (badgeUser?.userId === PAYMENT_DEMO_PROFILE_ID) {
		return <DemoProfileSettings badgeUser={badgeUser} initialValues={initialValues} onSubmit={onSubmit} />;
	}
	return (
		<>
			<SettingsProfileEditor
				badgeUser={badgeUser}
				initialValues={initialValues}
				bioClassName="min-h-32"
				onSubmit={onSubmit}
			/>
			{badgeUser?.roles?.includes(TRoles.Artist) && (
				<PaymentLinksPreview key={badgeUser.userId} />
			)}
		</>
	);
}

function AccountSettings({ email }: { email: string }) {
	const { t } = useTranslation();
	return (
		<div className="flex flex-col gap-6">
			<SettingsCard
				title={t("settings.account.email.title")}
				description={t("settings.account.email.description")}
			>
				<p className="break-all text-sm font-medium">{email}</p>
			</SettingsCard>
			<SettingsCard
				title={t("settings.account.password.title")}
				description={t("settings.account.password.description")}
			>
				<PasswordUpdateForm />
			</SettingsCard>
		</div>
	);
}

function AppearanceSettings({
	onSubmit,
}: {
	onSubmit?: () => void | Promise<void>;
}) {
	const { t } = useTranslation();
	const form = useForm({
		defaultValues: {
			compactLayout: false,
			showMediaAnimations: true,
		},
		onSubmit: async () => {
			await onSubmit?.();
		},
	});

	return (
		<form
			id="appearance-settings-form"
			onSubmit={(event) => {
				event.preventDefault();
				void form.handleSubmit();
			}}
		>
			<div className="flex flex-col gap-6">
				<SettingsCard
					title={t("settings.appearance.theme.title", "Theme")}
					description={t(
						"settings.appearance.theme.description",
						"Select your preferred interface appearance.",
					)}
				>
					<FieldGroup>
						<Field orientation="horizontal">
							<FieldContent>
								<FieldLabel>
									{t(
										"settings.appearance.theme.interface_label",
										"Interface theme",
									)}
								</FieldLabel>
								<FieldDescription>
									{t(
										"settings.appearance.theme.applied_description",
										"Applied immediately across the application.",
									)}
								</FieldDescription>
							</FieldContent>
							<SettingsThemeSelect />
						</Field>
					</FieldGroup>
				</SettingsCard>

				<SettingsCard
					title={t("settings.appearance.interface.title", "Interface")}
				>
					<FieldGroup>
						<form.Field
							name="compactLayout"
							children={(field) => (
								<SettingSwitch
									id={field.name}
									title={t(
										"settings.appearance.compact_layout.title",
										"Compact layout",
									)}
									description={t(
										"settings.appearance.compact_layout.description",
										"Reduce spacing and display more information.",
									)}
									checked={field.state.value}
									onCheckedChange={field.handleChange}
								/>
							)}
						/>

						<form.Field
							name="showMediaAnimations"
							children={(field) => (
								<SettingSwitch
									id={field.name}
									title={t(
										"settings.appearance.media_animations.title",
										"Show media animations",
									)}
									description={t(
										"settings.appearance.media_animations.description",
										"Automatically play animated portfolio media.",
									)}
									checked={field.state.value}
									onCheckedChange={field.handleChange}
								/>
							)}
						/>
					</FieldGroup>
				</SettingsCard>
			</div>
		</form>
	);
}

function NotificationSettings({
	onSubmit,
}: {
	onSubmit?: () => void | Promise<void>;
}) {
	const { t } = useTranslation();
	const form = useForm({
		defaultValues: {
			messages: true,
			comments: true,
			likes: false,
			newFollowers: true,
			emailNotifications: false,
		},
		onSubmit: async () => {
			await onSubmit?.();
		},
	});
	const preferences = [
		{
			name: "messages",
			title: t("settings.notifications.messages.title", "Messages"),
			description: t(
				"settings.notifications.messages.description",
				"Notify me when I receive a new message.",
			),
		},
		{
			name: "comments",
			title: t("settings.notifications.comments.title", "Comments"),
			description: t(
				"settings.notifications.comments.description",
				"Notify me about comments on my posts.",
			),
		},
		{
			name: "likes",
			title: t("settings.notifications.likes.title", "Likes"),
			description: t(
				"settings.notifications.likes.description",
				"Notify me when someone likes my work.",
			),
		},
		{
			name: "newFollowers",
			title: t("settings.notifications.new_followers.title", "New followers"),
			description: t(
				"settings.notifications.new_followers.description",
				"Notify me when somebody follows my profile.",
			),
		},
		{
			name: "emailNotifications",
			title: t("settings.notifications.email.title", "Email notifications"),
			description: t(
				"settings.notifications.email.description",
				"Send important notifications to my email.",
			),
		},
	] as const;

	return (
		<form
			id="notifications-settings-form"
			onSubmit={(event) => {
				event.preventDefault();
				void form.handleSubmit();
			}}
		>
			<SettingsCard
				title={t(
					"settings.notifications.preferences.title",
					"Notification preferences",
				)}
				description={t(
					"settings.notifications.preferences.description",
					"Choose which activity should notify you.",
				)}
			>
				<FieldGroup>
					{preferences.map((preference) => (
						<form.Field
							key={preference.name}
							name={preference.name}
							children={(field) => (
								<SettingSwitch
									id={field.name}
									title={preference.title}
									description={preference.description}
									checked={field.state.value}
									onCheckedChange={field.handleChange}
								/>
							)}
						/>
					))}
				</FieldGroup>
			</SettingsCard>
		</form>
	);
}

function PrivacySettings({
	onSubmit,
}: {
	onSubmit?: () => void | Promise<void>;
}) {
	const { t } = useTranslation();
	const form = useForm({
		defaultValues: {
			publicProfile: true,
			showOnlineStatus: true,
			showLikedPosts: false,
			allowSearchEngines: false,
			blurSensitiveContent: true,
			rememberRevealedPosts: false,
		},
		onSubmit: async () => {
			await onSubmit?.();
		},
	});
	const visibilityPreferences = [
		{
			name: "publicProfile",
			title: t("settings.privacy.public_profile.title", "Public profile"),
			description: t(
				"settings.privacy.public_profile.description",
				"Allow anyone to view your profile.",
			),
		},
		{
			name: "showOnlineStatus",
			title: t("settings.privacy.online_status.title", "Show online status"),
			description: t(
				"settings.privacy.online_status.description",
				"Allow other users to see when you are active.",
			),
		},
		{
			name: "showLikedPosts",
			title: t("settings.privacy.liked_posts.title", "Show liked posts"),
			description: t(
				"settings.privacy.liked_posts.description",
				"Display your liked posts on your profile.",
			),
		},
		{
			name: "allowSearchEngines",
			title: t("settings.privacy.search_engines.title", "Allow search engines"),
			description: t(
				"settings.privacy.search_engines.description",
				"Allow external search engines to index your profile.",
			),
		},
	] as const;
	const contentPreferences = [
		{
			name: "blurSensitiveContent",
			title: t(
				"settings.privacy.sensitive_content.blur.title",
				"Always blur sensitive content",
			),
			description: t(
				"settings.privacy.sensitive_content.blur.description",
				"Require confirmation before sensitive media is shown.",
			),
		},
		{
			name: "rememberRevealedPosts",
			title: t(
				"settings.privacy.sensitive_content.remember.title",
				"Remember revealed posts",
			),
			description: t(
				"settings.privacy.sensitive_content.remember.description",
				"Keep sensitive posts revealed during the current session.",
			),
		},
	] as const;

	return (
		<form
			id="privacy-settings-form"
			onSubmit={(event) => {
				event.preventDefault();
				void form.handleSubmit();
			}}
		>
			<div className="flex flex-col gap-6">
				<SettingsCard
					title={t("settings.privacy.visibility.title", "Profile visibility")}
					description={t(
						"settings.privacy.visibility.description",
						"Control who can see your profile and activity.",
					)}
				>
					<FieldGroup>
						{visibilityPreferences.map((preference) => (
							<form.Field
								key={preference.name}
								name={preference.name}
								children={(field) => (
									<SettingSwitch
										id={field.name}
										title={preference.title}
										description={preference.description}
										checked={field.state.value}
										onCheckedChange={field.handleChange}
									/>
								)}
							/>
						))}
					</FieldGroup>
				</SettingsCard>

				<SettingsCard
					title={t(
						"settings.privacy.sensitive_content.title",
						"Sensitive content",
					)}
					description={t(
						"settings.privacy.sensitive_content.description",
						"Control how content warnings are handled.",
					)}
				>
					<FieldGroup>
						{contentPreferences.map((preference) => (
							<form.Field
								key={preference.name}
								name={preference.name}
								children={(field) => (
									<SettingSwitch
										id={field.name}
										title={preference.title}
										description={preference.description}
										checked={field.state.value}
										onCheckedChange={field.handleChange}
									/>
								)}
							/>
						))}
					</FieldGroup>
				</SettingsCard>
			</div>
		</form>
	);
}

function LanguageSettings({
	onSubmit,
}: {
	onSubmit?: () => void | Promise<void>;
}) {
	const { t } = useTranslation();
	const form = useForm({
		defaultValues: {
			region: "Poland",
			timeZone: "Europe/Warsaw",
		},
		onSubmit: async () => {
			await onSubmit?.();
		},
	});

	return (
		<form
			id="language-settings-form"
			onSubmit={(event) => {
				event.preventDefault();
				void form.handleSubmit();
			}}
		>
			<div className="flex flex-col gap-6">
				<SettingsCard
					title={t("settings.language.language.title", "Language")}
					description={t(
						"settings.language.language.description",
						"Choose the language used throughout the application.",
					)}
				>
					<FieldGroup>
						<Field orientation="horizontal">
							<FieldContent>
								<FieldLabel>
									{t(
										"settings.language.application_language.label",
										"Application language",
									)}
								</FieldLabel>
								<FieldDescription>
									{t(
										"settings.language.application_language.description",
										"Applied immediately without reloading the current page.",
									)}
								</FieldDescription>
							</FieldContent>
							<SettingsLanguageSelect />
						</Field>
					</FieldGroup>
				</SettingsCard>

				<SettingsCard
					title={t("settings.language.region.title", "Region")}
					description={t(
						"settings.language.region.description",
						"Used for dates, numbers and currency.",
					)}
				>
					<FieldGroup className="grid sm:grid-cols-2">
						<form.Field
							name="region"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>
										{t("settings.language.region.label", "Region")}
									</FieldLabel>
									<InputGroup>
										<InputGroupAddon>
											<IconGlobe />
										</InputGroupAddon>
										<InputGroupInput
											disabled
											id={field.name}
											name={field.name}
											list="settings-region-options"
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value)
											}
										/>
									</InputGroup>
								</Field>
							)}
						/>
						<datalist id="settings-region-options">
							<option value="Poland" />
							<option value="United States" />
							<option value="United Kingdom" />
							<option value="Germany" />
						</datalist>

						<form.Field
							name="timeZone"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>
										{t("settings.language.time_zone.label", "Time zone")}
									</FieldLabel>
									<InputGroup>
										<InputGroupAddon>
											<IconGlobe />
										</InputGroupAddon>
										<InputGroupInput
											disabled
											id={field.name}
											name={field.name}
											list="settings-time-zone-options"
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value)
											}
										/>
									</InputGroup>
								</Field>
							)}
						/>
						<datalist id="settings-time-zone-options">
							<option value="Europe/Warsaw" />
							<option value="UTC" />
						</datalist>
					</FieldGroup>
				</SettingsCard>
			</div>
		</form>
	);
}

function SettingsLanguageSelect() {
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);
	const { selectedLanguage, handleLanguageChange } = useLanguageSelection(() =>
		setOpen(false),
	);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					type="button"
					role="combobox"
					variant="secondary"
					size="responsive-xl"
					aria-expanded={open}
					aria-label={selectedLanguage?.label}
				>
					{selectedLanguage ? (
						<>
							<LanguageFlag flag={selectedLanguage.flag} />
							<span>{selectedLanguage.label}</span>
						</>
					) : (
						t("components.language_switcher.select", "Select language")
					)}
					<IconChevronBottom data-icon="inline-end" />
				</Button>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				className="w-56 overflow-hidden rounded-(--command-content-radius) p-0"
			>
				<Command>
					<CommandInput
						placeholder={t(
							"components.language_select.search",
							"Search language",
						)}
					/>
					<CommandList>
						<CommandEmpty>
							{t("components.language_select.no_results", "No language found")}
						</CommandEmpty>
						<CommandGroup>
							{languages.map((language) => (
								<CommandItem
									key={language.value}
									value={language.label}
									keywords={getLanguageSearchKeywords(language.value)}
									onSelect={() => {
										void handleLanguageChange(language.value);
									}}
								>
									<LanguageFlag flag={language.flag} />
									{language.label}
									<IconCheckmark1
										className={cn(
											"ml-auto",
											selectedLanguage?.value === language.value
												? "opacity-100"
												: "opacity-0",
										)}
									/>
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}

function SettingsThemeSelect() {
	const { t } = useTranslation();
	const { userTheme, setTheme } = useTheme();
	const [open, setOpen] = useState(false);
	const themes = [
		{
			value: "light",
			label: t("components.theme_switcher.light", "Light"),
			icon: IconSun,
		},
		{
			value: "dark",
			label: t("components.theme_switcher.dark", "Dark"),
			icon: IconMoon,
		},
		{
			value: "oled",
			label: t("components.theme_switcher.oled", "OLED"),
			icon: IconMoon,
		},
		{
			value: "system",
			label: t("components.theme_switcher.system", "System"),
			icon: IconStudioDisplay,
		},
	] as const;
	const selectedTheme = themes.find((theme) => theme.value === userTheme);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					type="button"
					role="combobox"
					variant="secondary"
					size="responsive-xl"
					aria-expanded={open}
					aria-controls="settings-theme-options"
				>
					{selectedTheme ? (
						<>
							<selectedTheme.icon data-icon="inline-start" />
							<span>{selectedTheme.label}</span>
						</>
					) : (
						t("components.theme_switcher.toggle", "Select theme")
					)}
					<IconChevronBottom data-icon="inline-end" />
				</Button>
			</PopoverTrigger>
			<PopoverContent align="end" className="w-44 overflow-hidden p-0">
				<Command>
					<CommandList id="settings-theme-options">
						<CommandGroup>
							{themes.map((theme) => (
								<CommandItem
									key={theme.value}
									value={theme.value}
									onSelect={() => {
										setTheme(theme.value);
										setOpen(false);
									}}
								>
									<theme.icon />
									{theme.label}
									<IconCheckmark1
										className={cn(
											"ml-auto",
											userTheme === theme.value ? "opacity-100" : "opacity-0",
										)}
									/>
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}

function ConnectedAccountsSettings({
	onSubmit,
}: {
	onSubmit?: () => void | Promise<void>;
}) {
	const { t } = useTranslation();
	const form = useForm({
		defaultValues: {
			google: true,
			discord: false,
			twitch: false,
		},
		onSubmit: async () => {
			await onSubmit?.();
		},
	});
	const connections = [
		{
			name: "google",
			label: t("settings.connections.google.label", "Google"),
			description: t(
				"settings.connections.google.description",
				"Use Google to sign in.",
			),
		},
		{
			name: "discord",
			label: t("settings.connections.discord.label", "Discord"),
			description: t(
				"settings.connections.discord.description",
				"Connect your Discord profile.",
			),
		},
		{
			name: "twitch",
			label: t("settings.connections.twitch.label", "Twitch"),
			description: t(
				"settings.connections.twitch.description",
				"Display your Twitch channel.",
			),
		},
	] as const;

	return (
		<form
			id="connections-settings-form"
			onSubmit={(event) => {
				event.preventDefault();
				void form.handleSubmit();
			}}
		>
			<SettingsCard
				title={t("settings.connections.title", "Connected accounts")}
				description={t(
					"settings.connections.description",
					"Connect external services to your account.",
				)}
			>
				<FieldGroup>
					{connections.map((connection) => (
						<form.Field
							key={connection.name}
							name={connection.name}
							children={(field) => (
								<ConnectionRow
									name={connection.label}
									description={connection.description}
									connected={field.state.value}
									onConnectedChange={field.handleChange}
								/>
							)}
						/>
					))}
				</FieldGroup>
			</SettingsCard>
		</form>
	);
}

interface SettingsCardProps {
	title: string;
	description?: string;
	children: ReactNode;
	className?: string;
	style?: CSSProperties;
}

function SettingsCard({
	title,
	description,
	children,
	className,
	style,
}: SettingsCardProps) {
	return (
		<section
			className={cn(
				"flex flex-col gap-4 rounded-xl bg-surface-1 p-4 sm:gap-5 sm:rounded-2xl sm:p-5",
				className,
			)}
			style={style}
		>
			<FieldContent className="gap-1">
				<FieldTitle>{title}</FieldTitle>
				{description ? (
					<FieldDescription>{description}</FieldDescription>
				) : null}
			</FieldContent>
			{children}
		</section>
	);
}

interface SettingSwitchProps {
	id: string;
	title: string;
	description: string;
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
}

function SettingSwitch({
	id,
	title,
	description,
	checked,
	onCheckedChange,
}: SettingSwitchProps) {
	return (
		<Field orientation="horizontal">
			<FieldContent>
				<FieldLabel htmlFor={id}>{title}</FieldLabel>
				<FieldDescription>{description}</FieldDescription>
			</FieldContent>

			<Switch
				disabled
				id={id}
				name={id}
				checked={checked}
				onCheckedChange={onCheckedChange}
				className="shrink-0"
			/>
		</Field>
	);
}

interface ConnectionRowProps {
	name: string;
	description: string;
	connected: boolean;
	onConnectedChange: (connected: boolean) => void;
}

function ConnectionRow({
	name,
	description,
	connected,
	onConnectedChange,
}: ConnectionRowProps) {
	const { t } = useTranslation();

	return (
		<Field orientation="horizontal">
			<FieldContent>
				<FieldLabel>{name}</FieldLabel>
				<FieldDescription>{description}</FieldDescription>
			</FieldContent>

			<Button
				type="button"
				variant={connected ? "secondary" : "default"}
				size="responsive-xl"
				onClick={() => onConnectedChange(!connected)}
			>
				<FilledIconChainLink2 aria-hidden="true" />
				{connected
					? t("settings.connections.disconnect", "Disconnect")
					: t("settings.connections.connect", "Connect")}
			</Button>
		</Field>
	);
}
