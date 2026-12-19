import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { IconCheckmark1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark1";
import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandEmpty,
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
import {
	getLanguageSearchKeywords,
	languages,
	localizePath,
	resolveLocale,
	stripLocaleFromPathname,
	syncLanguage,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function useLanguageSelection(onSelected?: () => void) {
	const { i18n } = useTranslation();
	const router = useRouter();

	const selectedLanguage = languages.find(
		(language) => language.value === resolveLocale(i18n.language),
	);

	async function handleLanguageChange(languageValue: string) {
		if (selectedLanguage?.value === languageValue) {
			onSelected?.();
			return;
		}

		await syncLanguage(languageValue);

		const nextPathname = localizePath(
			stripLocaleFromPathname(window.location.pathname),
			languageValue,
		);
		const nextHref = `${nextPathname}${window.location.search}${window.location.hash}`;

		onSelected?.();
		router.history.push(nextHref);
	}
	return { selectedLanguage, handleLanguageChange };
}

export default function LanguageSelect() {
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
					size="xl"
					aria-expanded={open}
					aria-label={selectedLanguage?.label}
				>
					{selectedLanguage ? (
						<>
							<LanguageFlag flag={selectedLanguage.flag} />
							<span className="hidden sm:inline-block">
								{selectedLanguage.label}
							</span>
						</>
					) : (
						t("components.language_switcher.select", "Select language")
					)}
					<IconChevronBottom data-icon="inline-end" />
				</Button>
			</PopoverTrigger>

			<PopoverContent
				align="end"
				className="w-50 overflow-hidden rounded-(--command-content-radius) p-0"
			>
				<LanguageOptions
					selectedLanguage={selectedLanguage}
					handleLanguageChange={handleLanguageChange}
				/>
			</PopoverContent>
		</Popover>
	);
}

export function LanguageOptions({
	selectedLanguage,
	handleLanguageChange,
}: ReturnType<typeof useLanguageSelection>) {
	const { t } = useTranslation();
	return (
		<Command>
			<CommandInput
				placeholder={t("components.language_select.search", "Search language")}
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
	);
}
