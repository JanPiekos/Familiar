import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { PaymentMethodList } from "@/components/layout/profile/payment-methods";
import {
	displayPaymentMethods,
	EXAMPLE_PAYMENT_LINKS,
	PAYMENT_LINK_LIMIT,
	paymentHost,
	type PaymentLink,
} from "@/lib/payment-methods";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";

export type LinkDraft = PaymentLink & { id: number };

export function PaymentLinksPreview() {
	const [drafts, setDrafts] = useState<LinkDraft[]>(() =>
		EXAMPLE_PAYMENT_LINKS.map((link, id) => ({ ...link, id })),
	);
	return <PaymentLinkFields drafts={drafts} onChange={setDrafts} />;
}

export function PaymentLinkFields({
	drafts,
	onChange,
	publishing = false,
	attempted = false,
}: {
	drafts: LinkDraft[];
	onChange: (drafts: LinkDraft[]) => void;
	publishing?: boolean;
	attempted?: boolean;
}) {
	const { t } = useTranslation();
	const sectionId = useId();
	const focusNew = useRef<number | null>(null);
	const addButton = useRef<HTMLButtonElement>(null);
	const links = displayPaymentMethods(drafts);

	function update(
		id: number,
		patch: Partial<Pick<LinkDraft, "label" | "url">>,
	) {
		onChange(
			drafts.map((link) => (link.id === id ? { ...link, ...patch } : link)),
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
						{t(
							publishing
								? "settings.payment_links.public_description"
								: "settings.payment_links.description",
						)}
					</p>
				</div>
				<Button
					type="button"
					ref={addButton}
					size="responsive-xl"
					variant="outline"
					disabled={drafts.length >= PAYMENT_LINK_LIMIT}
					onClick={() => {
						const id = Math.max(-1, ...drafts.map((link) => link.id)) + 1;
						focusNew.current = id;
						onChange([...drafts, { id, label: "", url: "" }]);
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
									maxLength={80}
									aria-invalid={attempted && !link.label.trim()}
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
							attempted={attempted}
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
								onChange(drafts.filter((entry) => entry.id !== link.id));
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
					<PaymentMethodList methods={links} />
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
	attempted,
	onChange,
}: {
	id: string;
	value: string;
	attempted: boolean;
	onChange: (value: string) => void;
}) {
	const { t } = useTranslation();
	const [touched, setTouched] = useState(false);
	const invalid =
		(attempted || (touched && Boolean(value.trim()))) && !paymentHost(value);
	return (
		<Field
			className="col-span-full min-w-0 @lg:col-span-1 @lg:col-start-2 @lg:row-start-1"
			data-invalid={invalid}
		>
			<FieldLabel htmlFor={id}>{t("settings.payment_links.url")}</FieldLabel>
			<InputGroup>
				<InputGroupInput
					type="url"
					maxLength={2048}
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
