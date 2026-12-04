import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { IconWallet1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconWallet1";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";

type LinkDraft = { id: number; label: string; url: string };

function paymentHost(value: string) {
	try {
		const url = new URL(value.trim());
		if (url.protocol === "https:" && !url.username && !url.password)
			return url.host;
	} catch {
		// Incomplete addresses are expected while typing.
	}
	return "";
}

export function PaymentLinksPreview() {
	const { t } = useTranslation();
	const sectionId = useId();
	const [drafts, setDrafts] = useState<LinkDraft[]>([
		{ id: 0, label: "PayPal", url: "https://paypal.me/example" },
	]);
	const nextId = useRef(1);
	const focusNew = useRef<number | null>(null);
	const addButton = useRef<HTMLButtonElement>(null);
	const links = drafts.flatMap(({ id, label, url }) => {
		const host = paymentHost(url);
		return host && label.trim() ? [{ id, label: label.trim(), host }] : [];
	});

	function update(
		id: number,
		patch: Partial<Pick<LinkDraft, "label" | "url">>,
	) {
		setDrafts((current) =>
			current.map((link) => (link.id === id ? { ...link, ...patch } : link)),
		);
	}

	return (
		<section
			aria-labelledby={sectionId}
			className="@container mt-6 grid min-w-0 gap-4 border-t pt-6"
		>
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0 flex-1 basis-52">
					<h3 id={sectionId} className="text-base font-semibold">
						{t("settings.payment_links.title")}
					</h3>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("settings.payment_links.description")}
					</p>
				</div>
				<Button
					type="button"
					ref={addButton}
					size="responsive-xl"
					variant="outline"
					onClick={() => {
						const id = nextId.current++;
						focusNew.current = id;
						setDrafts((current) => [...current, { id, label: "", url: "" }]);
					}}
				>
					<IconPlusLarge aria-hidden="true" />
					{t("settings.payment_links.add")}
				</Button>
			</div>
			{drafts.map((link, index) => {
				const id = `${sectionId}-${link.id}`;
				return (
					<fieldset
						key={link.id}
						className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b pb-4 @lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]"
					>
						<legend className="sr-only">
							{t("settings.payment_links.number", { count: index + 1 })}
						</legend>
						<Field className="min-w-0">
							<FieldLabel htmlFor={`${id}-label`}>
								{t("settings.payment_links.label")}
							</FieldLabel>
							<InputGroup>
								<InputGroupInput
									id={`${id}-label`}
									value={link.label}
									ref={(input) => {
										if (input && focusNew.current === link.id) {
											focusNew.current = null;
											input.focus();
										}
									}}
									placeholder={t("settings.payment_links.label_hint")}
									onChange={(event) =>
										update(link.id, { label: event.target.value })
									}
								/>
							</InputGroup>
						</Field>
						<PaymentAddress
							id={`${id}-url`}
							value={link.url}
							onChange={(url) => update(link.id, { url })}
						/>
						<Button
							type="button"
							size="icon-2xl"
							variant="ghost"
							className="col-start-2 row-start-1 mt-7 justify-self-end text-muted-foreground hover:text-destructive @lg:col-start-3"
							aria-label={t("settings.payment_links.remove", {
								name:
									link.label.trim() ||
									t("settings.payment_links.number", { count: index + 1 }),
							})}
							onClick={() => {
								setDrafts((current) =>
									current.filter((entry) => entry.id !== link.id),
								);
								addButton.current?.focus();
							}}
						>
							<IconTrashCan aria-hidden="true" />
						</Button>
					</fieldset>
				);
			})}
			<section
				className="rounded-2xl bg-surface-1 p-4"
				aria-labelledby={`${sectionId}-preview`}
			>
				<h4 id={`${sectionId}-preview`} className="text-sm font-semibold">
					{t("settings.payment_links.preview")}
				</h4>
				{links.length ? (
					<ul className="mt-3 grid gap-3">
						{links.map((link) => (
							<li key={link.id} className="flex min-w-0 items-center gap-3">
								<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3">
									<IconWallet1 aria-hidden="true" className="size-4" />
								</span>
								<div className="min-w-0 [overflow-wrap:anywhere]">
									<p className="text-sm font-medium">{link.label}</p>
									<p className="text-xs text-muted-foreground">{link.host}</p>
								</div>
							</li>
						))}
					</ul>
				) : (
					<p className="mt-2 text-sm text-muted-foreground">
						{t("settings.payment_links.empty")}
					</p>
				)}
			</section>
		</section>
	);
}

function PaymentAddress({
	id,
	value,
	onChange,
}: {
	id: string;
	value: string;
	onChange: (value: string) => void;
}) {
	const { t } = useTranslation();
	const [touched, setTouched] = useState(false);
	const invalid = touched && Boolean(value.trim()) && !paymentHost(value);
	return (
		<Field
			className="col-span-full min-w-0 @lg:col-span-1 @lg:col-start-2 @lg:row-start-1"
			data-invalid={invalid}
		>
			<FieldLabel htmlFor={id}>{t("settings.payment_links.url")}</FieldLabel>
			<InputGroup>
				<InputGroupInput
					type="url"
					id={id}
					autoComplete="off"
					autoCapitalize="none"
					spellCheck={false}
					placeholder="https://"
					value={value}
					aria-invalid={invalid}
					aria-describedby={invalid ? `${id}-error` : undefined}
					onBlur={() => setTouched(true)}
					onChange={(event) => onChange(event.target.value)}
				/>
			</InputGroup>
			{invalid && (
				<FieldError id={`${id}-error`}>
					{t("settings.payment_links.invalid")}
				</FieldError>
			)}
		</Field>
	);
}
