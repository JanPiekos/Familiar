import { useDialogSessionKey } from "@/hooks/use-dialog-session-key";
import { copyInvitationKeys } from "@/components/layout/admin/invitation-key-utils";
import { IconKey1 as KeyFilled } from "@central-icons-react/round-filled-radius-3-stroke-2/IconKey1";
import { IconKey1 as KeyOutline } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconKey1";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconCheckmark1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCheckmark1";
import { Surface } from "@heroui/react";
import { IconClipboard } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconClipboard";
import { IconKey1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconKey1";
import { IconPlusLarge } from "@central-icons-react/round-filled-radius-3-stroke-2/IconPlusLarge";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	type InvitationKey,
	isInvitationKeyCount,
} from "@/api/admin/invitation-keys";
import { CreationDialogLayout } from "@/components/layout/creation-dialog-layout";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupNumberInput } from "@/components/ui/input-group";
import { ApiFetchError } from "@/lib/fetch";

interface GenerateInvitationKeysDialogProps {
	open: boolean;
	onGenerate: (count: number) => Promise<InvitationKey[]>;
	onClose: () => void;
}

export function GenerateInvitationKeysDialog(
	props: GenerateInvitationKeysDialogProps,
) {
	const session = useDialogSessionKey(props.open);
	return <GenerateInvitationKeysDialogContent key={session} {...props} />;
}

function GenerateInvitationKeysDialogContent({
	open,
	onGenerate,
	onClose,
}: GenerateInvitationKeysDialogProps) {
	const { t } = useTranslation();
	const id = useId();
	const [count, setCount] = useState<number | undefined>(10);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [generated, setGenerated] = useState<InvitationKey[] | null>(null);
	const lock = useRef(false);
	const valid = count !== undefined && isInvitationKeyCount(count);
	const generate = async () => {
		if (lock.current || !valid || generated) return;
		lock.current = true;
		setBusy(true);
		setError("");
		try {
			setGenerated(await onGenerate(Number(count)));
		} catch (error) {
			setError(
				t(
					error instanceof ApiFetchError && error.status === 403
						? "admin_keys.forbidden"
						: "admin_keys.generate_error",
				),
			);
		} finally {
			lock.current = false;
			setBusy(false);
		}
	};
	return (
		<CreationDialogLayout
			open={open}
			onOpenChange={(open) => {
				if (!open && !lock.current) onClose();
			}}
			title={t(
				generated ? "admin_keys.generated_title" : "admin_keys.generate",
			)}
			description={t(
				generated
					? "admin_keys.generated_description"
					: "admin_keys.generate_description",
			)}
			isBusy={busy}
			className="max-w-lg sm:max-w-lg"
			footer={
				<Surface className="flex flex-wrap justify-end gap-2 p-4 sm:px-6">
					{generated ? (
						<>
							<Button
								type="button"
								variant="outline"
								size="2xl"
								onClick={() =>
									void copyInvitationKeys(
										generated.map((key) => key.code),
										t("admin_keys.copied_all"),
										t("admin_keys.copy_failed"),
									)
								}
							>
								<IconClipboard aria-hidden="true" />
								{t("admin_keys.copy_all")}
							</Button>
							<Button type="button" size="2xl" onClick={onClose}>
								<IconCheckmark1 aria-hidden="true" />
								{t("admin_keys.done")}
							</Button>
						</>
					) : (
						<>
							<Button
								type="button"
								variant="outline"
								size="2xl"
								disabled={busy}
								onClick={onClose}
							>
								<IconCrossMedium aria-hidden="true" />
								{t("ui.cancel")}
							</Button>
							<Button
								type="submit"
								form={id}
								size="2xl"
								disabled={!valid || busy}
							>
								<IconPlusLarge aria-hidden="true" />
								{t(busy ? "admin_keys.generating" : "admin_keys.generate")}
							</Button>
						</>
					)}
				</Surface>
			}
		>
			{generated ? (
				<div className="space-y-4 p-5 sm:p-6">
					<p className="icon-row-4 flex gap-2 text-sm font-medium">
						<IconKey1 className="size-4" aria-hidden="true" />
						{t("admin_keys.generated_count", { count: generated.length })}
					</p>
					<ul className="space-y-2">
						{generated.map((key) => (
							<li
								key={key.id}
								className="flex items-center justify-between gap-3 rounded-2xl border p-3"
							>
								<code className="break-all text-sm font-semibold">
									{key.code}
								</code>
								<Button
									type="button"
									variant="ghost"
									size="icon-xl"
									aria-label={t("admin_keys.copy_key", { code: key.code })}
									onClick={() =>
										void copyInvitationKeys(
											[key.code],
											t("admin_keys.copied"),
											t("admin_keys.copy_failed"),
										)
									}
								>
									<IconClipboard aria-hidden="true" />
								</Button>
							</li>
						))}
					</ul>
				</div>
			) : (
				<form
					id={id}
					className="space-y-5 p-5 sm:p-6"
					action={() => {
						void generate();
					}}
				>
					<fieldset disabled={busy} className="space-y-3">
						<label htmlFor={`${id}-count`} className="text-sm font-medium">
							{t("admin_keys.quantity")}
						</label>
						<InputGroup className="h-12">
							<InputGroupNumberInput
								id={`${id}-count`}
								role="spinbutton"
								inputMode="numeric"
								aria-valuemin={1}
								aria-valuemax={100}
								aria-valuenow={count}
								min={1}
								max={100}
								stepper={1}
								required
								value={count}
								disabled={busy}
								aria-describedby={`${id}-hint`}
								onValueChange={setCount}
							/>
						</InputGroup>
						<fieldset
							className="flex gap-2"
							aria-label={t("admin_keys.quick_quantity")}
						>
							{[5, 10, 25, 50].map((value) => (
								<Button
									key={value}
									type="button"
									size="xl"
									variant={count === value ? "default" : "outline"}
									aria-pressed={count === value}
									className="flex-1"
									onClick={() => setCount(value)}
								>
									{count === value ? (
										<KeyFilled aria-hidden="true" />
									) : (
										<KeyOutline aria-hidden="true" />
									)}
									{value}
								</Button>
							))}
						</fieldset>
						<p id={`${id}-hint`} className="text-sm text-muted-foreground">
							{t("admin_keys.quantity_hint")}
						</p>
					</fieldset>
					{error && (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					)}
				</form>
			)}
		</CreationDialogLayout>
	);
}
