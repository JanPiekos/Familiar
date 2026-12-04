import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import {
	displayPaymentMethods,
	EXAMPLE_PAYMENT_LINKS,
	PAYMENT_DEMO_PROFILE_ID,
	paymentLinksSchema,
	type PaymentLink,
} from "./payment-methods";

const key = `familiar:payment-demo:${PAYMENT_DEMO_PROFILE_ID}`;

// Hosted instances share Redis. Local development keeps a copy outside the web root.
async function storedLinks(links?: PaymentLink[]) {
	const endpoint = process.env.KV_REST_API_URL;
	const token = process.env.KV_REST_API_TOKEN;
	if (endpoint && token) {
		const response = await fetch(endpoint, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(
				links ? ["SET", key, JSON.stringify(links)] : ["GET", key],
			),
			redirect: "error",
			cache: "no-store",
			signal: AbortSignal.timeout(8000),
		});
		if (!response.ok) throw new Error("Payment storage unavailable");
		const data = await response.json();
		if (data.error || (links && data.result !== "OK"))
			throw new Error("Payment storage unavailable");
		if (links) return links;
		return data.result === null
			? EXAMPLE_PAYMENT_LINKS
			: paymentLinksSchema.parse(JSON.parse(data.result));
	}
	// Keep the original display-only demo available before a hosted store is connected.
	if (!import.meta.env.DEV && !endpoint && !token && !links)
		return EXAMPLE_PAYMENT_LINKS;
	if (!import.meta.env.DEV || endpoint || token)
		throw new Error("Payment storage unavailable");
	const dir =
		process.env.FAMILIAR_PAYMENT_DEMO_DIR ||
		join(homedir(), ".familiar", "payment-demo");
	const path = join(dir, `${PAYMENT_DEMO_PROFILE_ID}.json`);
	if (!links) {
		try {
			return paymentLinksSchema.parse(JSON.parse(await readFile(path, "utf8")));
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ENOENT")
				return EXAMPLE_PAYMENT_LINKS;
			throw error;
		}
	}
	await mkdir(dir, { recursive: true, mode: 0o700 });
	const temp = join(dir, `${randomUUID()}.tmp`);
	try {
		await writeFile(temp, JSON.stringify(links), { mode: 0o600, flag: "wx" });
		await rename(temp, path);
	} finally {
		await rm(temp, { force: true });
	}
	return links;
}

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization" };

export async function handlePaymentMethods(request: Request) {
	const writing = request.method === "PUT";
	const editing = writing || new URL(request.url).searchParams.has("edit");
	try {
		if (editing) {
			const authorization = request.headers.get("authorization");
			if (!authorization?.startsWith("Bearer "))
				return new Response(null, { status: 401, headers });
			const identity = await fetch(
				`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/user`,
				{
					headers: { authorization, apikey: import.meta.env.VITE_SUPABASE_KEY },
					cache: "no-store",
					redirect: "error",
					signal: AbortSignal.timeout(8000),
				},
			);
			if (identity.status === 401 || identity.status === 403)
				return new Response(null, { status: 401, headers });
			if (!identity.ok) throw new Error("Identity service unavailable");
			if ((await identity.json()).id !== PAYMENT_DEMO_PROFILE_ID)
				return new Response(null, { status: 403, headers });
		}
		if (writing) {
			const parsed = paymentLinksSchema.safeParse(
				await request.json().catch(() => null),
			);
			if (!parsed.success) return new Response(null, { status: 400, headers });
			return Response.json(await storedLinks(parsed.data), { headers });
		}
		const links = await storedLinks();
		return Response.json(editing ? links : displayPaymentMethods(links), {
			headers,
		});
	} catch {
		return new Response(null, { status: 503, headers });
	}
}
