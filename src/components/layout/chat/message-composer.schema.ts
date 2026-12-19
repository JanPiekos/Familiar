import * as z from "zod/v4";

export const MESSAGE_MAX_LENGTH = 4000;
export const messageComposerSchema = z.object({
	body: z
		.string()
		.trim()
		.max(MESSAGE_MAX_LENGTH, { message: "Message is too long." }),
});

export type MessageComposerValues = z.infer<typeof messageComposerSchema>;
