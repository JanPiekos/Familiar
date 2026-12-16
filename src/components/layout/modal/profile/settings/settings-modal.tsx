import { useDialogSessionKey } from "@/hooks/use-dialog-session-key";
("use client");

import { IconBell2 as FilledBell } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBell2";
import { IconChainLink2 as FilledIconChainLink2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconChainLink2";
import { IconFloppyDisk1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFloppyDisk1";
import { IconColorPalette as FilledColorPalette } from "@central-icons-react/round-filled-radius-3-stroke-2/IconColorPalette";
import { IconGlobe as FilledGlobe } from "@central-icons-react/round-filled-radius-3-stroke-2/IconGlobe";
import { IconUser as FilledUser } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUser";
import { AccessibilitySettings } from "./accessibility-settings";
import { ProfileAccountSections } from "./account-identity";
import { MessagePrivacy } from "./message-privacy";
import {
	type NotificationSaveResult,
	NotificationSaveStatus,
	NotificationSettings,
} from "./notification-settings";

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
import {
	replaceProfileUsername,
	useUpdateProfile,
} from "@/hooks/user/use-update-profile";
import type { ProfileEditorValues } from "@/components/layout/profile/profile-editor";
import { SettingsProfileEditor } from "@/components/layout/profile/settings-profile-editor";
import {
	LanguageOptions,
	useLanguageSelection,
} from "@/components/layout/select/language";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandGroup,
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
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectSeparator,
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
	SidebarMenuSub,
	SidebarMenuSubItem,
	SidebarProvider,
} from "@/components/ui/sidebar";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import { useTheme } from "@/providers/theme";
import type { TUserResponse } from "@/types/user";

import "./settings-modal.css";

type SettingsSection =
	| "profile"
	| "appearance"
	| "notifications"
	| "privacy"
	| "language"
	| "accessibility"
	| "connections";

// Only these sections currently apply or persist their changes.
const SUPPORTED_SETTINGS_SECTIONS = new Set<SettingsSection>([
	"profile",
	"appearance",
	"notifications",
	"privacy",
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
	initialSection?: SettingsSection;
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
				"Profile details and sign-in settings",
			),
			icon: IconUser,
			activeIcon: FilledUser,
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
			activeIcon: FilledBell,
		},
		{
			id: "privacy",
			name: t("settings.navigation.privacy.title", "Privacy & visibility"),
			description: t(
				"settings.navigation.privacy.description",
				"Choose who can message you",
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
		isPremium: Boolean(user.isPremium),
		pronouns: user.pronouns ?? "",
		timeZone: user.timeZone ?? "",
		spokenLanguages: user.spokenLanguages ?? [],
		links: user.links ?? [],
		paymentLinks:
			user.paymentLinks?.flatMap(({ label, url }) =>
				url ? [{ label, url }] : [],
			) ?? [],
		avatar_url: user.avatarPath ?? "",
		cover_url: user.coverPath ?? "",
		display_name: user.displayName,
		username: user.username,
		bio: user.bio ?? "",
		accent_color: user.accentColor ?? "",
	};
}

export function UserSettingsModal(props: UserSettingsModalProps) {
	const session = useDialogSessionKey(props.open);
	return <UserSettingsModalContent key={session} {...props} />;
}

function UserSettingsModalContent({
	initialSection,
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
					if (
						content.current?.querySelector(
							'[data-badge-dragging], [data-slot="sortable"][data-dragging="true"]',
						)
					)
						event.preventDefault();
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
						initialSection={initialSection}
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
	initialSection?: SettingsSection;
	layout?: "dialog" | "page";
	className?: string;
	headerAction?: ReactNode;
	onCancel?: () => void;
	onSave?: () => void;
}

function profileSectionMarkers(pane: HTMLElement) {
	return Array.from(
		pane.querySelectorAll<HTMLElement>("[data-profile-section]"),
	);
}

// Both the menu and scroll tracking need the same reachable positions. Short
// sections near the end can't all be aligned with the top of the viewport.
function profileScrollStops(pane: HTMLElement, isPage: boolean) {
	const y = isPage ? window.scrollY : pane.scrollTop;
	const top = isPage ? 80 : pane.getBoundingClientRect().top + 16;
	const bottom = isPage
		? document.documentElement.scrollHeight - window.innerHeight
		: pane.scrollHeight - pane.clientHeight;
	const sections = profileSectionMarkers(pane).map((section) => ({
		id: section.dataset.profileSection,
		top: section.getBoundingClientRect().top + y - top,
	}));
	// Work backwards, leaving room to scroll through each preceding section.
	const spacing = Math.min(160, bottom / Math.max(1, sections.length - 1));
	let limit = bottom;
	for (let i = sections.length - 1; i >= 0; i--) {
		const stop = sections[i];
		stop.top = i === 0 ? 0 : Math.max(0, Math.min(stop.top, limit));
		limit = stop.top - spacing;
	}
	return sections;
}

function useProfileSections(isPage: boolean, enabled: boolean) {
	const viewport = useRef<HTMLDivElement>(null);
	const [active, setActive] = useState("details");

	useLayoutEffect(() => {
		const pane = viewport.current;
		if (!pane) return;
		if (!isPage) pane.scrollTop = 0;
		setActive("details");
		if (!enabled) return;
		const scroller = isPage ? window : pane;
		const track = () => {
			const y = isPage ? window.scrollY : pane.scrollTop;
			const current = profileScrollStops(pane, isPage).findLast(
				(stop) => stop.top > 0 && stop.top <= y + 2,
			);
			setActive(current?.id ?? "details");
		};
		const focus = (event: FocusEvent) => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			// A marker starts a section, but may not wrap all its fields (e.g. payments).
			const section = profileSectionMarkers(pane).findLast(
				(marker) =>
					marker === target ||
					(marker.compareDocumentPosition(target) &
						Node.DOCUMENT_POSITION_FOLLOWING) !==
						0,
			);
			if (section?.dataset.profileSection)
				setActive(section.dataset.profileSection);
		};
		track();
		scroller.addEventListener("scroll", track, { passive: true });
		pane.addEventListener("focusin", focus);
		window.addEventListener("resize", track);
		return () => {
			scroller.removeEventListener("scroll", track);
			pane.removeEventListener("focusin", focus);
			window.removeEventListener("resize", track);
		};
	}, [enabled, isPage]);

	function jump(id: string) {
		const pane = viewport.current;
		if (!pane) return;
		const target = profileScrollStops(pane, isPage).find(
			(stop) => stop.id === id,
		);
		if (!target) return;
		if (isPage) window.scrollTo({ top: target.top, behavior: "instant" });
		else pane.scrollTop = target.top;
		setActive(id);
	}
	return { viewport, active, jump };
}

function ProfileSectionMenu({
	expanded,
	sections,
	active,
	onSelect,
}: {
	expanded: boolean;
	sections: { id: string; label: string }[];
	active: string;
	onSelect: (id: string) => void;
}) {
	const index = sections.findIndex(({ id }) => id === active);
	return (
		<div
			className="settings-profile-menu"
			aria-hidden={!expanded}
			inert={!expanded}
		>
			<div className="min-h-0 overflow-hidden">
				<SidebarMenuSub
					className="relative ms-5.5 me-0 my-1 grid translate-x-0 auto-rows-fr gap-0 border-border p-0"
					style={
						{
							"--section-count": sections.length,
							"--section-index": Math.max(0, index),
						} as CSSProperties
					}
				>
					{sections.map(({ id, label }) => (
						<SidebarMenuSubItem key={id}>
							<button
								type="button"
								aria-current={
									expanded && active === id ? "location" : undefined
								}
								className="flex h-full min-h-9 w-full cursor-pointer items-center ps-5 pe-1 text-start text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-ring aria-[current=location]:font-medium aria-[current=location]:text-foreground motion-reduce:transition-none"
								onClick={() => onSelect(id)}
							>
								{label}
							</button>
						</SidebarMenuSubItem>
					))}
				</SidebarMenuSub>
			</div>
		</div>
	);
}

function useSettingsPanel({
	initialSection = "profile",
	layout = "dialog",
}: UserSettingsPanelProps) {
	const { t } = useTranslation();
	const { user, authEmail } = useAuth();
	const navigation = useMemo(() => getSettingsNavigation(t), [t]);
	const [activeSection, setActiveSection] =
		useState<SettingsSection>(initialSection);
	const [notificationResult, setNotificationResult] =
		useState<NotificationSaveResult>();
	const badgePreferences = useProfileBadges(user);
	const profileInitialValues = useMemo(
		() => getProfileEditorValues(user, badgePreferences.selected),
		[user, badgePreferences.selected],
	);
	const accountEmail = authEmail ?? "";
	const updateProfile = useUpdateProfile(user);
	const savingProfile = updateProfile.isPending;
	const saveProfile = async (
		values: ProfileEditorValues,
		initialValues: ProfileEditorValues,
	) => {
		const saved = await updateProfile.mutateAsync({
			values,
			initialValues,
		});
		const badgesChanged = !equalProfileBadges(
			values.featured_badges,
			initialValues.featured_badges,
		);
		if (badgesChanged) {
			try {
				badgePreferences.save(values.featured_badges ?? []);
			} catch {
				throw new Error(t("profile_badges.save_failed"));
			}
		}
		if (saved) {
			if (saved.username !== initialValues.username)
				replaceProfileUsername(initialValues.username, saved.username);
			return "userId" in saved
				? getProfileEditorValues(saved, values.featured_badges)
				: { ...values, username: saved.username };
		}
		return badgesChanged ? values : null;
	};

	const activeItem =
		navigation.find((item) => item.id === activeSection) ?? navigation[0];
	const isPage = layout === "page";
	const isTablet = useIsTablet();
	const profile = useProfileSections(isPage, activeSection === "profile");
	const profileSections = [
		{ id: "details", label: t("settings.profile.details", "Profile details") },
		{
			id: "links",
			label: t("settings.profile.links_payments", "Links & payments"),
		},
		...(user
			? [
					{ id: "badges", label: t("profile_badges.title", "Profile badges") },
					{ id: "thought", label: t("community.thought", "Profile thought") },
				]
			: []),
		{
			id: "security",
			label: t("settings.profile.security", "Sign-in & security"),
		},
	];
	const showNotificationStatus =
		activeSection === "notifications" && !!user?.userId;
	const actionsInSidebar = isPage && !isTablet && !showNotificationStatus;

	function selectSection(section: SettingsSection) {
		if (section === activeSection) {
			if (section === "profile") profile.jump("details");
			return;
		}
		setNotificationResult(undefined);
		setActiveSection(section);
		if (!isPage && profile.viewport.current)
			profile.viewport.current.scrollTop = 0;
		if (isPage && window.scrollY > 0)
			window.scrollTo({ top: 0, behavior: "instant" });
	}

	return {
		t,
		user,
		navigation,
		activeSection,
		notificationResult,
		setNotificationResult,
		profileInitialValues,
		accountEmail,
		savingProfile,
		saveProfile,
		activeItem,
		isPage,
		profile,
		profileSections,
		showNotificationStatus,
		actionsInSidebar,
		selectSection,
	};
}

type PanelState = ReturnType<typeof useSettingsPanel>;

export function UserSettingsPanel(props: UserSettingsPanelProps) {
	const { className, onCancel, onSave, headerAction } = props;
	const state = useSettingsPanel(props);
	const {
		t,
		user,
		activeSection,
		setNotificationResult,
		profileInitialValues,
		accountEmail,
		saveProfile,
		activeItem,
		isPage,
		profile,
		actionsInSidebar,
	} = state;
	const Title = isPage ? "h1" : "p";
	const SectionTitle = isPage ? "h2" : "p";
	const actions = <SettingsActions state={state} onCancel={onCancel} />;

	return (
		<SidebarProvider
			className={cn(
				"settings-panel min-h-0 flex-1 items-stretch bg-background",
				!isPage && "overflow-hidden",
				className,
			)}
			style={
				{
					"--sidebar-width": isPage
						? "var(--workspace-rail-width, 15rem)"
						: "14rem",
				} as CSSProperties
			}
		>
			<SettingsSidebar state={state}>
				{actionsInSidebar && actions}
			</SettingsSidebar>

			<section
				aria-label={activeItem.name}
				className={cn(
					"flex min-h-0 min-w-0 flex-1 flex-col",
					isPage ? "mx-auto w-full max-w-3xl" : "overflow-hidden",
				)}
			>
				<header
					className={cn(
						"flex min-h-18 shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-6",
						isPage ? "lg:min-h-22 lg:px-1" : "border-b",
					)}
				>
					<div className="min-w-0 ps-(--settings-text-inset)">
						<Title
							className={cn(
								"font-semibold lg:hidden",
								isPage ? "text-xl tracking-tight" : "hidden",
							)}
						>
							{t("settings.title", "User settings")}
						</Title>

						<SectionTitle
							className={cn(
								"font-semibold text-foreground",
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

				<CompactSettingsNavigation state={state} />

				<div
					ref={profile.viewport}
					className={cn(
						"relative flex-1",
						!isPage && "min-h-0 overflow-y-auto overscroll-contain",
					)}
				>
					<div
						className={cn(
							"w-full p-4 sm:p-6",
							isPage && "lg:px-1 lg:pt-3",
						)}
					>
						<SettingsSectionContent
							section={activeSection}
							profileInitialValues={profileInitialValues}
							badgeUser={user}
							accountEmail={accountEmail}
							onProfileSubmit={saveProfile}
							onNotificationSave={setNotificationResult}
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
	onNotificationSave,
	onSave,
}: {
	badgeUser?: TUserResponse | null;
	section: SettingsSection;
	profileInitialValues: ProfileEditorValues;
	accountEmail: string;
	onProfileSubmit: ProfileSettingsProps["onSubmit"];
	onNotificationSave: (result: NotificationSaveResult) => void;
	onSave?: () => void;
}) {
	switch (section) {
		case "profile":
			return (
				<div className="grid min-w-0 gap-8">
					<ProfileAccountSections key={badgeUser?.userId} email={accountEmail}>
						<ProfileSettings
							badgeUser={badgeUser}
							initialValues={profileInitialValues}
							onSubmit={onProfileSubmit}
						/>
					</ProfileAccountSections>
				</div>
			);

		case "appearance":
			return <AppearanceSettings onSubmit={onSave} />;

		case "notifications":
			return (
				<NotificationSettings
					key={badgeUser?.userId}
					userId={badgeUser?.userId}
					onSaveResult={onNotificationSave}
				/>
			);

		case "privacy":
			return <MessagePrivacy />;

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
	return (
		<SettingsProfileEditor
			badgeUser={badgeUser}
			initialValues={initialValues}
			bioClassName="min-h-32"
			onSubmit={onSubmit}
		/>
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
		<form id="appearance-settings-form" action={() => form.handleSubmit()}>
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
				<LanguageOptions
					selectedLanguage={selectedLanguage}
					handleLanguageChange={handleLanguageChange}
				/>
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
		<form id="connections-settings-form" action={() => form.handleSubmit()}>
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
				"flex flex-col gap-4 rounded-xl bg-surface-1 px-(--settings-text-inset) py-4 sm:gap-5 sm:rounded-2xl sm:py-5",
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

function SettingsActions({
	state,
	onCancel,
}: {
	state: PanelState;
	onCancel: UserSettingsPanelProps["onCancel"];
}) {
	const {
		t,
		isPage,
		actionsInSidebar,
		showNotificationStatus,
		user,
		notificationResult,
		savingProfile,
		activeSection,
	} = state;
	return (
		<footer
			data-slot="dialog-footer"
			className={cn(
				"flex shrink-0 items-center justify-end gap-2 bg-inherit py-3 sm:py-4",
				isPage ? "empty:hidden" : "border-t",
				!actionsInSidebar && "px-4 sm:px-6",
				isPage &&
					showNotificationStatus &&
					"sticky bottom-(--mobile-dock-space) z-20 border-t bg-background after:absolute after:inset-x-0 after:top-full after:h-(--mobile-dock-space) after:bg-background lg:px-1",
			)}
		>
			{showNotificationStatus && user && (
				<NotificationSaveStatus
					userId={user.userId}
					result={notificationResult}
				/>
			)}
			{onCancel && (
				<Button
					size="responsive-xl"
					type="button"
					variant="outline"
					className={
						showNotificationStatus ? "shrink-0" : "min-w-0 flex-1 sm:flex-none"
					}
					disabled={savingProfile}
					onClick={onCancel}
				>
					<IconCrossMedium aria-hidden="true" />
					{activeSection === "notifications"
						? t("ui.close", "Close")
						: t("common.cancel", "Cancel")}
				</Button>
			)}

			{activeSection === "profile" && (
				<Button
					size="responsive-xl"
					type="submit"
					form={`${activeSection}-settings-form`}
					disabled={savingProfile}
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
}

function SettingsSidebar({
	state,
	children,
}: {
	state: PanelState;
	children: React.ReactNode;
}) {
	const {
		t,
		isPage,
		navigation,
		activeSection,
		savingProfile,
		selectSection,
		profileSections,
		profile,
	} = state;
	const Title = isPage ? "h1" : "p";
	const activeNavVariant = isPage ? "default" : "secondary";
	return (
		<Sidebar
			collapsible="none"
			className={cn(
				"hidden shrink-0 bg-background lg:flex",
				isPage ? "sticky top-16 h-[calc(100dvh-4rem)] self-start" : "border-r",
			)}
		>
			<SidebarContent className="gap-0">
				<div
					className={cn(
						"flex shrink-0 items-center",
						isPage ? "h-22" : "h-18 border-b px-[calc(1.5rem+1px)]",
					)}
				>
					<div>
						<Title
							className={cn(
								"font-semibold",
								isPage && "text-2xl tracking-tight",
							)}
						>
							{t("settings.sidebar.title", "Settings")}
						</Title>

						<p
							className={cn(
								"text-xs text-muted-foreground",
								isPage && "mt-1 text-sm",
							)}
						>
							{t("settings.sidebar.description", "Manage your account")}
						</p>
					</div>
				</div>

				<SidebarGroup className={isPage ? "px-0 pt-3" : "gap-1 px-3 py-4"}>
					{!isPage && (
						<SidebarGroupLabel className="ps-[calc(0.75rem+1px)]">
							{t("settings.sidebar.group", "User settings")}
						</SidebarGroupLabel>
					)}

					<nav
						aria-label={t("settings.sidebar.group", "User settings")}
						data-slot="button-group"
						className={isPage ? "workspace-navigation" : undefined}
					>
						<SidebarMenu>
							{navigation.map((item) => {
								const isActive = activeSection === item.id;
								const Icon =
									isPage && isActive
										? (item.activeIcon ?? item.icon)
										: item.icon;

								return (
									<SidebarMenuItem key={item.id} className="grid">
										<Button
											type="button"
											disabled={
												savingProfile ||
												!SUPPORTED_SETTINGS_SECTIONS.has(item.id)
											}
											variant={isActive ? activeNavVariant : "ghost"}
											aria-current={isActive ? "page" : undefined}
											size="xl"
											className={cn(
												"w-full justify-start gap-3 px-3",
												isPage &&
													"min-h-11 rounded-(--workspace-nav-item-radius)",
											)}
											onClick={() => selectSection(item.id)}
										>
											<Icon aria-hidden="true" />

											<span className="min-w-0 truncate text-start text-sm font-medium">
												{item.name}
											</span>
										</Button>
										{item.id === "profile" && (
											<ProfileSectionMenu
												expanded={isActive}
												sections={profileSections}
												active={profile.active}
												onSelect={profile.jump}
											/>
										)}
									</SidebarMenuItem>
								);
							})}
						</SidebarMenu>
					</nav>
				</SidebarGroup>
			</SidebarContent>
			{children}
		</Sidebar>
	);
}

function CompactSettingsNavigation({ state }: { state: PanelState }) {
	const {
		t,
		isPage,
		activeSection,
		profile,
		savingProfile,
		profileSections,
		selectSection,
		activeItem,
		navigation,
	} = state;
	return (
		<div
			className={cn(
				"shrink-0 px-4 pb-4 pt-2 sm:px-6 lg:hidden",
				isPage ? "sticky top-0 z-30 bg-background" : "border-b",
			)}
		>
			<label htmlFor="mobile-settings-section" className="sr-only">
				{t("settings.mobile.section_label", "Settings section")}
			</label>

			<Select
				value={activeSection === "profile" ? profile.active : activeSection}
				disabled={savingProfile}
				onValueChange={(value) => {
					if (
						activeSection === "profile" &&
						profileSections.some(({ id }) => id === value)
					)
						profile.jump(value);
					else selectSection(value as SettingsSection);
				}}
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

				<SelectContent position="popper" collisionPadding={10}>
					{activeSection === "profile" && (
						<>
							<SelectGroup>
								<SelectLabel>{activeItem.name}</SelectLabel>
								{profileSections.map(({ id, label }) => (
									<SelectItem key={id} value={id}>
										{label}
									</SelectItem>
								))}
							</SelectGroup>
							<SelectSeparator />
						</>
					)}
					{navigation
						.filter(
							(item) => item.id !== "profile" || activeSection !== "profile",
						)
						.map((item) => (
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
	);
}
