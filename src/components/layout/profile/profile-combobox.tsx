import { languageFlag } from "@/lib/language-flag";
import { IconCheckmark1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark1";
import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { IconChevronLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronLeft";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import {
	type KeyboardEvent,
	type ReactNode,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import { LanguageFlag } from "@/components/ui/language-flag";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { validZone } from "@/schemas/user/profile";

type Choice = {
	value: string;
	label: string;
	icon?: ReactNode;
	detail?: string;
	keywords?: string;
	flag?: string;
	folder?: string;
};
type Selection = { value: string; onChange: (value: string) => void };
type PickerProps = Selection & {
	id?: string;
	disabled?: boolean;
	"aria-describedby"?: string;
	label: string;
	className?: string;
	placeholder?: string;
	placeholderIcon?: ReactNode;
	searchLabel?: string;
	clearLabel?: string;
	options: Choice[];
	sectionLabel?: string;
	folders?: string[];
	suggested?: string[];
	customOption?: (query: string) => Choice | undefined;
};

function normalize(text: string) {
	return text
		.toLowerCase()
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/[_/]+/g, " ")
		.trim();
}

const PAGE_SIZE = 40;

export function ProfileCombobox(props: PickerProps) {
	const {
		id,
		disabled,
		"aria-describedby": describedBy,
		className,
		label,
		value,
		options,
		folders,
		sectionLabel = label,
		suggested = [],
		placeholder = label,
		placeholderIcon,
		searchLabel,
		clearLabel,
		customOption,
		onChange,
	} = props;
	const { t } = useTranslation();
	// Radix keeps the popover mounted during its exit. Keep the list and its
	// selection intact so a shorter menu can't flip to the other side mid-fade.
	const [menu, setMenu] = useState<{ open: boolean; value: string } | null>(
		null,
	);
	const open = menu?.open ?? false;
	const [search, setSearch] = useState("");
	const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
	const [activeFolder, setActiveFolder] = useState<string>();
	const searchRef = useRef<HTMLInputElement>(null);
	const listRef = useRef<HTMLDivElement>(null);
	const [highlighted, setHighlighted] = useState<string>();
	const typeahead = useRef({ text: "", time: 0 });
	const menuId = useId();
	const current = options.find((option) => option.value === value);
	const { visible, total, browsingFolders } = getVisibleChoices(
		{ options, folders, suggested, searchLabel, sectionLabel, customOption },
		menu,
		activeFolder,
		search,
		visibleCount,
		t,
	);

	function browse(folder?: string) {
		setActiveFolder(folder);
		setSearch("");
		setVisibleCount(PAGE_SIZE);
		searchRef.current?.focus({ preventScroll: true });
	}

	function changeOpen(next: boolean) {
		// Keep the trigger focusable while saving so the closing popover can restore focus.
		if (next && disabled) return;
		setMenu({ open: next, value });
		if (next) {
			setHighlighted(undefined);
			typeahead.current.text = "";
			setActiveFolder(undefined);
			setSearch("");
			setVisibleCount(PAGE_SIZE);
		}
	}
	function choose(next: string) {
		if (!disabled) onChange(next);
		changeOpen(false);
	}

	// Command handles arrows and Enter. Keep select shortcuts for lists without a search box.
	function handleListKey(event: KeyboardEvent<HTMLDivElement>) {
		if (
			event.ctrlKey ||
			event.altKey ||
			event.metaKey ||
			event.nativeEvent.isComposing
		)
			return;
		if (event.key === " ") {
			event.preventDefault();
			choose(highlighted ?? value);
			return;
		}
		if (event.key.length !== 1) return;

		const { text, time } = typeahead.current;
		const key = normalize(event.key);
		const prefix = event.timeStamp - time < 800 ? text + key : key;
		const match = options.find((option) =>
			normalize(option.label).startsWith(prefix),
		);
		typeahead.current = { text: match ? prefix : "", time: event.timeStamp };
		if (match) setHighlighted(match.value);
	}

	return (
		<Popover open={open} onOpenChange={changeOpen}>
			<PopoverTrigger asChild>
				<Button
					id={id}
					aria-disabled={disabled || undefined}
					aria-describedby={describedBy}
					type="button"
					role="combobox"
					aria-label={label}
					aria-controls={open ? menuId : undefined}
					aria-haspopup="dialog"
					aria-expanded={open}
					onKeyDown={(event) => {
						if (event.key === "ArrowDown" || event.key === "ArrowUp") {
							event.preventDefault();
							changeOpen(true);
						}
					}}
					variant="ghost"
					size="xl"
					className={cn(
						"h-12 w-full min-w-0 justify-between bg-input bg-clip-border px-4 text-base hover:bg-input/80 aria-expanded:bg-input aria-expanded:ring-3 aria-expanded:ring-ring/50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
						className,
					)}
				>
					<SelectedChoice
						{...{ current, value, placeholder, placeholderIcon }}
					/>
					<IconChevronBottom
						aria-hidden="true"
						className="size-4 text-muted-foreground transition-transform group-aria-expanded/button:rotate-180"
					/>
				</Button>
			</PopoverTrigger>
			<PopoverContent
				align="start"
				id={menuId}
				onCloseAutoFocus={() =>
					setMenu((state) => (state?.open ? state : null))
				}
				onOpenAutoFocus={(event) => {
					if (!searchLabel) {
						event.preventDefault();
						listRef.current?.focus({ preventScroll: true });
					}
				}}
				onEscapeKeyDown={(event) => {
					if (activeFolder) {
						event.preventDefault();
						browse();
					}
				}}
				aria-label={label}
				collisionPadding={10}
				sideOffset={6}
				className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-[min(16rem,calc(100vw-1.25rem))] flex-col overflow-hidden p-0"
			>
				<Command
					className="h-auto min-h-0 rounded-none"
					shouldFilter={false}
					label={searchLabel ?? label}
					value={searchLabel ? undefined : (highlighted ?? menu?.value)}
					onValueChange={searchLabel ? undefined : setHighlighted}
				>
					{searchLabel && (
						<CommandInput
							ref={searchRef}
							leading={
								activeFolder && (
									<Button
										type="button"
										variant="ghost"
										size="icon"
										aria-label={t("ui.back")}
										onKeyDown={(event) => event.stopPropagation()}
										onClick={() => browse()}
									>
										<IconChevronLeft aria-hidden="true" />
									</Button>
								)
							}
							value={search}
							onValueChange={(text) => {
								setSearch(text);
								setVisibleCount(PAGE_SIZE);
							}}
							aria-label={searchLabel}
							placeholder={searchLabel}
							className="text-base sm:text-sm"
							autoComplete="off"
							spellCheck={false}
						/>
					)}
					<CommandList
						key={activeFolder ?? "root"}
						ref={listRef}
						label={label}
						onKeyDown={searchLabel ? undefined : handleListKey}
						onScroll={(event) => {
							const list = event.currentTarget;
							if (
								visibleCount < total &&
								list.scrollTop + list.clientHeight >= list.scrollHeight - 100
							)
								setVisibleCount(visibleCount + PAGE_SIZE);
						}}
						className="min-h-0 max-h-72 overscroll-contain outline-none"
					>
						<ChoiceGroups
							{...{
								visible,
								browsingFolders,
								activeFolder,
								menu,
								folders,
								searchLabel,
								sectionLabel,
								choose,
								browse,
							}}
						/>
					</CommandList>
				</Command>
				{clearLabel && menu?.value && (
					<div className="flex shrink-0 border-t p-(--popover-content-padding)">
						<Button
							type="button"
							variant="secondary"
							className="w-full rounded-lg rounded-b-[calc(var(--popover-content-radius)-var(--popover-content-padding))]"
							size="xl"
							onClick={() => choose("")}
						>
							<IconCrossMedium aria-hidden="true" />
							{clearLabel}
						</Button>
					</div>
				)}
			</PopoverContent>
		</Popover>
	);
}

function zoneChoice(zone: string): Choice {
	return {
		value: zone,
		label: zone.replaceAll("_", " "),
		folder: zone.includes("/") ? zone.split("/")[0] : undefined,
	};
}
export function TimeZoneCombobox({
	id,
	value,
	onChange,
}: Selection & { id: string }) {
	const { t } = useTranslation();
	const { zones, folders, localZone } = useMemo(() => {
		const list = new Set(["UTC", ...Intl.supportedValuesOf("timeZone")]);
		// The browser's list can omit valid IANA aliases already saved on the profile.
		if (value && validZone(value)) list.add(value);
		const zones = Array.from(list, zoneChoice);
		const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		const regions = new Set<string>();
		// Keep the selected region within reach even in a short popover.
		const selected = zones.find((zone) => zone.value === value)?.folder;
		if (selected) regions.add(selected);
		for (const zone of zones) if (zone.folder) regions.add(zone.folder);
		return { zones, folders: [...regions], localZone };
	}, [value]);
	return (
		<ProfileCombobox
			id={id}
			value={value}
			onChange={onChange}
			options={zones}
			folders={folders}
			sectionLabel={t("community.allZones")}
			suggested={["UTC", localZone]}
			label={t("settings.language.time_zone.label")}
			placeholder={t("community.selectZone")}
			searchLabel={t("community.searchZone")}
			clearLabel={t("community.clearZone")}
			customOption={(query) =>
				query.includes("/") && validZone(query) ? zoneChoice(query) : undefined
			}
		/>
	);
}

// Suggestions are localized. Other BCP 47 tags can be chosen by typing the code.
const languageCodes =
	"aa ab ae af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu".split(
		" ",
	);

export function LanguageCombobox({
	value,
	onChange,
	label,
	excluded,
}: Selection & { label: string; excluded: string[] }) {
	const { t, i18n } = useTranslation();
	const locale = i18n.resolvedLanguage || i18n.language;
	const { choices, fromCode } = useMemo(() => {
		const names = new Intl.DisplayNames(locale, {
			type: "language",
			fallback: "none",
		});
		const english = new Intl.DisplayNames("en", { type: "language" });
		function fromCode(code: string): Choice {
			return {
				value: code,
				label: names.of(code) ?? english.of(code) ?? code,
				flag: languageFlag(code),
				detail: code,
				keywords: english.of(code),
			};
		}
		// Some browsers use the same display name for multiple ISO codes.
		// Keep one suggestion and let an exact code search select the others.
		const unique = new Map<string, Choice>();
		for (const code of languageCodes) {
			const option = fromCode(code);
			if (option.label !== code && !unique.has(option.label))
				unique.set(option.label, option);
		}
		const choices = Array.from(unique.values()).sort((a, b) =>
			a.label.localeCompare(b.label, locale),
		);
		return { choices, fromCode };
	}, [locale]);
	const blocked = new Set(excluded.map((code) => code.toLowerCase()));
	function customOption(query: string) {
		if (!/^[a-z]{2,3}(-[a-z0-9]+)*$/i.test(query)) return;
		try {
			const [code] = Intl.getCanonicalLocales(query);
			if (blocked.has(code.toLowerCase())) return;
			const option = fromCode(code);
			// Avoid offering partial search terms as unknown language codes.
			if (
				option.label !== code ||
				code.includes("-") ||
				languageCodes.includes(code)
			)
				return option;
		} catch {
			return undefined;
		}
	}
	const options = choices.filter((choice) => !blocked.has(choice.value));
	if (value && !options.some((choice) => choice.value === value)) {
		const extra = customOption(value);
		if (extra) {
			const alias = options.findIndex((option) => option.label === extra.label);
			if (alias >= 0) options.splice(alias, 1);
			options.unshift({ ...extra, value });
		}
	}
	return (
		<ProfileCombobox
			label={label}
			value={value}
			onChange={onChange}
			options={options}
			sectionLabel={t("community.allLanguages")}
			suggested={[
				locale,
				...(typeof navigator === "undefined"
					? []
					: (navigator.languages ?? [])),
			].map((language) => language.split("-")[0])}
			customOption={customOption}
			placeholder={t("components.language_select.select")}
			searchLabel={t("components.language_select.search")}
		/>
	);
}

type OpenMenu = { open: boolean; value: string } | null;
type ChoiceGroup = { heading: string; items: Choice[] };

function getVisibleChoices(
	{
		options,
		folders,
		suggested,
		searchLabel,
		sectionLabel,
		customOption,
	}: Pick<
		PickerProps,
		"options" | "folders" | "searchLabel" | "customOption"
	> & { suggested: string[]; sectionLabel: string },
	menu: OpenMenu,
	activeFolder: string | undefined,
	search: string,
	visibleCount: number,
	t: ReturnType<typeof useTranslation>["t"],
) {
	const query = normalize(search);
	const suggestedValues = new Set(suggested);
	const browsingFolders = !!folders && !activeFolder && !query;
	const matches = !menu
		? []
		: options.filter((option) => {
				if (activeFolder && option.folder !== activeFolder) return false;
				if (
					browsingFolders &&
					option.folder &&
					!suggestedValues.has(option.value)
				)
					return false;
				return (
					!query ||
					normalize(
						[option.label, option.value, option.keywords].join(" "),
					).includes(query)
				);
			});
	const first = query
		? (matches.find((option) => normalize(option.value) === query) ??
			customOption?.(search.trim()))
		: menu && options.find((option) => option.value === menu.value);
	const pinned =
		!activeFolder || first?.folder === activeFolder ? first : undefined;
	const sections = new Map<string, Choice[]>();
	const append = (section: string, choice: Choice) => {
		const existing = sections.get(section);
		if (existing) existing.push(choice);
		else sections.set(section, [choice]);
	};
	const searchHeading = t("community.matches");
	const suggestedHeading = t("community.suggested");
	if (!searchLabel) {
		sections.set(sectionLabel, matches);
	} else if (folders) {
		const heading = activeFolder ?? sectionLabel;
		if (pinned) append(heading, pinned);
		for (const option of matches)
			if (option.value !== pinned?.value) append(heading, option);
	} else {
		if (pinned) append(query ? searchHeading : t("community.selected"), pinned);
		if (!query) sections.set(suggestedHeading, []);
		for (const option of matches) {
			if (option.value === pinned?.value) continue;
			append(
				query
					? searchHeading
					: suggestedValues.has(option.value)
						? suggestedHeading
						: sectionLabel,
				option,
			);
		}
	}
	let remaining = visibleCount;
	const visible = Array.from(sections).flatMap(([heading, choices]) => {
		if (!choices.length || remaining <= 0) return [];
		const items = choices.slice(0, remaining);
		remaining -= items.length;
		return [{ heading, items }];
	});
	const total = matches.length + (pinned && !matches.includes(pinned) ? 1 : 0);
	return { visible, total, browsingFolders };
}

function ChoiceGroups({
	visible,
	browsingFolders,
	activeFolder,
	menu,
	folders,
	searchLabel,
	sectionLabel,
	choose,
	browse,
}: {
	visible: ChoiceGroup[];
	browsingFolders: boolean;
	activeFolder?: string;
	menu: OpenMenu;
	folders?: string[];
	searchLabel?: string;
	sectionLabel: string;
	choose: (value: string) => void;
	browse: (folder?: string) => void;
}) {
	const { t } = useTranslation();
	return (
		<>
			{visible.length || browsingFolders ? (
				visible.map(({ heading, items }, index) => (
					<CommandGroup
						key={heading}
						value={heading}
						heading={searchLabel && !folders ? heading : activeFolder}
						className={cn(
							"[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold",
							index > 0 && "border-t mt-1 pt-1",
						)}
					>
						{items.map((option) => (
							<ChoiceRow
								key={option.value}
								{...{ activeFolder, option, choose }}
								selected={option.value === menu?.value}
							/>
						))}
					</CommandGroup>
				))
			) : (
				<p
					role="status"
					className="px-3 py-5 text-center text-sm text-muted-foreground"
				>
					{t("ui.no_results_found")}
				</p>
			)}
			{browsingFolders && folders && (
				<CommandGroup
					value="folders"
					aria-label={sectionLabel}
					className="mt-1 border-t pt-1"
				>
					{folders.map((folder) => (
						<CommandItem
							key={folder}
							value={"folder:" + folder}
							className="cursor-pointer gap-2"
							aria-label={folder}
							onSelect={() => browse(folder)}
						>
							<span className="flex-1">{folder}</span>
							<IconChevronRight
								className="size-4 text-muted-foreground"
								aria-hidden="true"
							/>
						</CommandItem>
					))}
				</CommandGroup>
			)}
		</>
	);
}

function ChoiceRow({
	option,
	activeFolder,
	selected,
	choose,
}: {
	option: Choice;
	activeFolder?: string;
	selected: boolean;
	choose: (value: string) => void;
}) {
	return (
		<CommandItem
			key={option.value}
			aria-label={
				option.detail ? option.label + " " + option.detail : option.label
			}
			value={option.value}
			className="cursor-pointer gap-2"
			aria-current={selected || undefined}
			onSelect={() => choose(option.value)}
		>
			<span className="flex min-w-0 flex-1 items-center gap-2 self-center">
				{option.icon}
				{option.flag && <LanguageFlag flag={option.flag} />}
				<span className="min-w-0 flex-1 truncate">
					{activeFolder
						? option.label.slice(activeFolder.length + 1)
						: option.label}
				</span>
				{option.detail && (
					<span
						className={cn(
							"max-w-1/2 truncate text-xs leading-5 text-muted-foreground",
							!selected && "me-6",
						)}
					>
						{option.detail}
					</span>
				)}
			</span>
			{selected && (
				<IconCheckmark1 aria-hidden="true" className="ml-auto size-4" />
			)}
		</CommandItem>
	);
}
function SelectedChoice({
	current,
	value,
	placeholder,
	placeholderIcon,
}: {
	current?: Choice;
	value: string;
	placeholder: string;
	placeholderIcon?: ReactNode;
}) {
	return (
		<span className="flex items-center min-w-0 gap-2">
			{current ? current.icon : placeholderIcon}
			{current?.flag && <LanguageFlag flag={current.flag} />}
			<span className={cn("truncate", !value && "text-muted-foreground")}>
				{current?.label || value || placeholder}
			</span>
		</span>
	);
}
