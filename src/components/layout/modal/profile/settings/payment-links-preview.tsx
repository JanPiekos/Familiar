import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { IconWallet1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconWallet1";
import { Collapsible } from "radix-ui";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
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

type PaymentLinkEditorProps = {
	drafts: LinkDraft[];
	onChange: (drafts: LinkDraft[]) => void;
	publishing?: boolean;
	attempted?: boolean;
};

export function PaymentLinkFields({
	open,
	onOpenChange,
	...editor
}: PaymentLinkEditorProps & {
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}) {
	const { t } = useTranslation();
	const sectionId = useId();
	const summary = editor.drafts
		.map(({ label, url }, index) =>
			label.trim() || paymentHost(url) || t("settings.payment_links.number", { count: index + 1 }),
		)
		.join(", ");

	return (
		<Collapsible.Root asChild open={open} onOpenChange={onOpenChange}>
			<section aria-labelledby={sectionId} className="@container mt-4 flex min-w-0 flex-col border-t pt-2">
				<Collapsible.Trigger asChild>
					<Button
						type="button"
						variant="ghost"
						size="xl"
						aria-labelledby={sectionId}
						aria-describedby={`${sectionId}-demo ${sectionId}-summary`}
						className="group/payment-links grid h-auto min-h-11 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-xl px-2 py-2 text-start whitespace-normal hover:bg-muted/60 aria-expanded:bg-transparent"
					>
						<IconWallet1 aria-hidden="true" className="size-4.5 text-muted-foreground" />
						<span className="grid min-w-0 gap-0.5 @md:grid-cols-[auto_minmax(0,1fr)] @md:items-center @md:gap-4">
							<span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
								<span id={sectionId} className="font-semibold">{t("settings.payment_links.title")}</span>
								<span id={`${sectionId}-demo`} className="text-xs text-muted-foreground">{t("settings.payment_links.demo")}</span>
							</span>
							<span id={`${sectionId}-summary`} className="min-w-0 truncate text-xs text-muted-foreground @md:text-end">
								{summary || t("settings.payment_links.none")}
							</span>
						</span>
						<IconChevronBottom
							aria-hidden="true"
							className="size-4 text-muted-foreground transition-transform duration-150 group-data-[state=open]/payment-links:rotate-180 motion-reduce:transition-none"
						/>
					</Button>
				</Collapsible.Trigger>
				<Collapsible.Content className="overflow-hidden data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up motion-reduce:animate-none">
					<PaymentLinkEditor {...editor} />
				</Collapsible.Content>
			</section>
		</Collapsible.Root>
	);
}

function PaymentLinkEditor({
	drafts,
	onChange,
	publishing = false,
	attempted = false,
}: PaymentLinkEditorProps) {
	const { t } = useTranslation();
	const sectionId = useId();
	const focusNew = useRef<number | null>(null);
	const addButton = useRef<HTMLButtonElement>(null);
	const returnFocus = useRef<HTMLButtonElement | null>(null);
	const [removeId, setRemoveId] = useState<number | null>(null);
	const pendingLink = drafts.find((link) => link.id === removeId);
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
		<div className="grid gap-3 px-1 pt-3 pb-1">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<p className="min-w-0 flex-1 basis-52 text-sm leading-5 text-muted-foreground">
					{t(publishing ? "settings.payment_links.public_description" : "settings.payment_links.description")}
				</p>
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
						className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-t pt-3 @lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]"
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
							variant="destructive_ghost"
							className="col-start-2 row-start-1 justify-self-end hover:bg-destructive/20 @lg:col-start-3"
							aria-label={t("settings.payment_links.remove", {
								name:
									link.label.trim() ||
									t("settings.payment_links.number", { count: index + 1 }),
							})}
							onClick={(event) => {
								returnFocus.current = event.currentTarget;
								setRemoveId(link.id);
							}}
						>
							<IconTrashCan aria-hidden="true" />
						</Button>
					</fieldset>
				);
			})}
			<ConfirmDialog
				open={Boolean(pendingLink)}
				onOpenChange={(open) => { if (!open) setRemoveId(null); }}
				title={t("settings.payment_links.confirm_remove", { name: pendingLink?.label.trim() || t("settings.payment_links.title") })}
				description={t("settings.payment_links.remove_hint")}
				confirmText={t("ui.delete")}
				cancelText={t("ui.cancel")}
				restoreFocus={() => returnFocus.current?.focus()}
				onConfirm={() => {
					if (!pendingLink) return;
					onChange(drafts.filter((entry) => entry.id !== pendingLink.id));
					returnFocus.current = addButton.current;
					setRemoveId(null);
				}}
			/>
			<section
				className="border-t pt-4"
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
		</div>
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
		<>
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
			</Field>
			{invalid && (
				<FieldError id={`${id}-error`} className="col-span-full @lg:col-span-1 @lg:col-start-2">
					{t("settings.payment_links.invalid")}
				</FieldError>
			)}
		</>
	);
}
