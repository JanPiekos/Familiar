import type { RegisterData } from "@/types/auth/schema/register";

export type RegistrationErrorField = Extract<keyof RegisterData, string>;

export class RegistrationError extends Error {
	readonly field?: RegistrationErrorField;
	readonly status?: number;

	constructor(
		message: string,
		options: { field?: RegistrationErrorField; status?: number } = {},
	) {
		super(message);
		this.name = "RegistrationError";
		this.field = options.field;
		this.status = options.status;
	}
}
