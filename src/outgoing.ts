import { API, APITextDisplayComponent, APIUser, ApplicationIntegrationType, ApplicationWebhookEventType, ComponentType, MessageFlags } from "@discordjs/core/http-only";
import { inlineCode } from "@discordjs/formatters";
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

function SCREAMING_SNAKE_toReadable(event: string): string {
    return event[0] + event.slice(1).replace("_", " ").toLowerCase();
}

function PascalCaseToReadable(PascalCase: string): string {
    return PascalCase.replace(/(?:([a-z])(?=[A-Z0-9]))|(?:([0-9])(?=[A-Z]))|(?:([A-Z])(?=[A-Z0-9][a-z]))/g, "$1$2$3 ");
}

function field(name: string, value: string): string {
    return `**${name}**: ${value}`;
}

function containerColor(event: ApplicationWebhookEventType): number {
    switch (event) {
        case ApplicationWebhookEventType.ApplicationAuthorized: return 0x5865f2;
        case ApplicationWebhookEventType.ApplicationDeauthorized: return 0xff0000;
        default: return 0xe0e3ff;
    }
}

export async function logPayload(payload: AuthorizationPayload, env: HandlerEnv, webhook: WebhookData): Promise<void> {
    const rest = new REST()
        .setToken(env.DISCORD_TOKEN);
    const api = new API(rest);
    const application = await api.users.get(payload.application_id);
    const textDisplays: APITextDisplayComponent[] = [{
        type: ComponentType.TextDisplay,
        content: `${SCREAMING_SNAKE_toReadable(payload.event.type)} by ${inlineCode(payload.event.data.user.id)}`
    }];
    if (payload.event.type === ApplicationWebhookEventType.ApplicationAuthorized) {
        let authorizedFields = field("Scopes", payload.event.data.scopes.join(", "));
        if (payload.event.data.integration_type) {
            authorizedFields += `\n${field("Integration type", PascalCaseToReadable(ApplicationIntegrationType[payload.event.data.integration_type]))}`;
        }
        if (payload.event.data.guild) {
            authorizedFields += `\n${field("Guild", `${payload.event.data.guild.name} (${payload.event.data.guild.id})`)}`;
        }
        textDisplays.push({
            type: ComponentType.TextDisplay,
            content: authorizedFields
        });
    }
    await api.webhooks.execute(webhook.id, webhook.token, {
        username: application.global_name ?? application.username,
        avatar_url: resolveAvatarUrl(rest.cdn, application),
        with_components: true,
        flags: MessageFlags.IsComponentsV2,
        components: [{
            type: ComponentType.Container,
            accent_color: containerColor(payload.event.type),
            components: textDisplays
        }]
    });
}
