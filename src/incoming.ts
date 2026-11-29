import { APIWebhookEvent, APIWebhookEventApplicationAuthorizedData, APIWebhookEventApplicationDeauthorizedData, APIWebhookEventBase, APIWebhookEventEventBase, ApplicationWebhookEventType, ApplicationWebhookType } from "@discordjs/core/http-only";
import { isValidRequest } from "discord-verify";
import { HandlerEnv } from "./env";
import { RequestValidationError } from "./error";

export async function parseRequest(request: Request, env: HandlerEnv): Promise<APIWebhookEvent> {
    if (!await isValidRequest(request, env.DISCORD_CLIENT_PUBLIC_KEY)) {
        throw new RequestValidationError("Invalid signature");
    }
    const rawBody = await request.text();
    console.log(`Request: ${rawBody}`);
    return JSON.parse(rawBody);
}

export function ack(): Response {
    return new Response(null, { status: 204 });
}

export type AuthorizationPayload = APIWebhookEventBase<ApplicationWebhookType.Event, APIWebhookEventEventBase<ApplicationWebhookEventType.ApplicationAuthorized, APIWebhookEventApplicationAuthorizedData> | APIWebhookEventEventBase<ApplicationWebhookEventType.ApplicationDeauthorized, APIWebhookEventApplicationDeauthorizedData>>;

export function validatePayload(payload: APIWebhookEvent): payload is AuthorizationPayload {
    return [ApplicationWebhookEventType.ApplicationAuthorized, ApplicationWebhookEventType.ApplicationDeauthorized].includes(payload.event?.type!);
}
