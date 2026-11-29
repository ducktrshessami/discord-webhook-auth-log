import { API, APIUser } from "@discordjs/core/http-only";
import { CDN, REST } from "@discordjs/rest";
import { HandlerEnv } from "./env";
import { WebhookResolutionError } from "./error";
import { AuthorizationPayload } from "./incoming";

const WebhookUrlPattern = /https?:\/\/(?:ptb\.|canary\.)?discord\.com\/api(?:\/v\d{1,2})?\/webhooks\/(?<id>\d{17,19})\/(?<token>[\w-]{68})/i;

interface WebhookOptions {
    id?: string;
    token?: string;
    url?: string;
}

interface WebhookData {
    id: string;
    token: string;
}

export function resolveWebhookOptions({
    url,
    ...data
}: WebhookOptions): WebhookData {
    if (data.id && data.token) {
        return data as WebhookData;
    }
    const match = WebhookUrlPattern.exec(url ?? "");
    if (match) {
        return {
            id: match.groups!.id,
            token: match.groups!.token
        };
    }
    else {
        throw new WebhookResolutionError("Failed to resolve webhook ID and token");
    }
}

function resolveAvatarUrl(cdn: CDN, user: APIUser): string {
    return user.avatar ?
        cdn.avatar(user.id, user.avatar) :
        cdn.defaultAvatar(
            user.discriminator === "0" ?
                parseInt(user.discriminator) % 5 :
                parseInt(((BigInt(user.id) >> 22n) % 6n).toString())
        )
}

function SCREAMING_SNAKE_ToTitle(event: string): string {
    return event
        .split("_")
        .map(word => word.length > 1 ? word[0] + word.slice(1).toLowerCase() : word)
        .join(" ")
}

function field(name: string, value: string): string {
    return `**${name}**: ${value}`;
}

function displayUser(user: APIUser): string {
    return `${user.discriminator === "0" ? user.username : `${user.username}#${user.discriminator}`} (${user.id})`;
}

export async function logPayload(payload: AuthorizationPayload, env: HandlerEnv, webhook: WebhookData): Promise<void> {
    const rest = new REST()
        .setToken(env.DISCORD_TOKEN);
    const api = new API(rest);
    const application = await api.users.get(payload.application_id);
    await api.webhooks.execute(webhook.id, webhook.token, {
        embeds: [{
            title: SCREAMING_SNAKE_ToTitle(payload.event.type),
            thumbnail: { url: resolveAvatarUrl(rest.cdn, application) },
            description: `${field("Application", displayUser(application))}\n${field("User", displayUser(payload.event.data.user))}`
        }]
    });
}
