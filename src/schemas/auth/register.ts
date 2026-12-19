import z from "zod";

import { profileLinksSchema } from "@/schemas/user/profile";
import { accountTypes } from "@/types/auth/schema/accounts";
import { email } from ".";
import { profileFieldsSchema } from "@/schemas/user/profile";

const password = z
	.string()
	.min(6, "Password must be at least 6 characters.")
	.max(64);

// .regex(
//     /[a-z]/,
//     "Password must contain at least one lowercase letter.",
// )
// .regex(
//     /[A-Z]/,
//     "Password must contain at least one uppercase letter.",
// )
// .regex(
//     /[0-9]/,
//     "Password must contain at least one number.",
// )
// .regex(
//     /[!@#$%^&*(),.?":{}|<>]/,
//     "Password must contain at least one special character.",
// );

const inviteKey = z
	.string()
	.regex(/^FAM-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{3}$/, "Invalid invite key.")
	.or(z.literal(""));

const imageFile = z
	.custom<File>(
		(value) => typeof File !== "undefined" && value instanceof File,
		"Please select a valid image file.",
	)
	.nullable()
	.optional();

const registerBase = z.object({
	account_type: accountTypes,
	email,
	password,
	confirm_password: password,
	invite_key: inviteKey,
	...profileFieldsSchema.shape,
	links: profileLinksSchema.optional(),
	avatar: imageFile,
	cover: imageFile,
});

const register = registerBase.superRefine((data, ctx) => {
	if (data.password !== data.confirm_password) {
		ctx.addIssue({
			code: z.ZodIssueCode.custom,
			message: "Passwords do not match.",
			path: ["confirm_password"],
		});
	}

	if (!data.invite_key) {
		ctx.addIssue({
			code: z.ZodIssueCode.custom,
			message: "Invite key is required.",
			path: ["invite_key"],
		});
	}
});

export { register };

export type RegisterData = z.infer<typeof register>;
