import { ApplicationWebhookType } from "@discordjs/core/http-only";
import { HandlerEnv } from "./env";
import { PayloadValidationError } from "./error";
import { ack, parseRequest, validatePayload } from "./incoming";
import { logPayload, resolveWebhookOptions } from "./outgoing";

export default {
	async fetch(request, env, ctx): Promise<Response> {
		try {
			const payload = await parseRequest(request, env);
			switch (true) {
				case validatePayload(payload): ctx.waitUntil(logPayload(payload, env, resolveWebhookOptions({
					id: env.DISCORD_WEBHOOK_ID,
					token: env.DISCORD_WEBHOOK_TOKEN,
					url: env.DISCORD_WEBHOOK_URL
				})));
				case payload.type === ApplicationWebhookType.Ping: return ack();
				default: throw new PayloadValidationError("Invalid event");
			}
		}
		catch (err: any) {
			console.error(err);
			if ("code" in err) {
				return new Response(err.message, { status: err.code });
			}
			else {
				return new Response(err.message, { status: 500 });
			}
		}
	},
} satisfies ExportedHandler<HandlerEnv>;
