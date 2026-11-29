import { ApplicationWebhookType } from "discord-api-types/v10";
import { HandlerEnv } from "./env";
import { PayloadValidationError } from "./error";
import { ack, logPayload, parseRequest, validatePayload } from "./incoming";

export default {
	async fetch(request, env, ctx): Promise<Response> {
		try {
			const payload = await parseRequest(request, env);
			switch (true) {
				case validatePayload(payload): logPayload(payload, env, ctx);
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
