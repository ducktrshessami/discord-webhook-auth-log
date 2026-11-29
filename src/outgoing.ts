import { RESTPostAPIWebhookWithTokenJSONBody } from "discord-api-types/v10";
import { WebhookExecutionError, WebhookResolutionError } from "./error";

const APIBaseEndpoint = "https://discord.com/api/v10";
const WebhookUrlPattern = /https?:\/\/(?:ptb\.|canary\.)?discord\.com\/api(?:\/v\d{1,2})?\/webhooks\/(?<id>\d{17,19})\/(?<token>[\w-]{68})/i;

export type WebhookOptions = {
    id?: string;
    token?: string;
    url?: string;
};

type WebhookData = {
    id: string;
    token: string;
};

function resolveWebhookOptions({
    url,
    ...data
}: WebhookOptions): WebhookData | null {
    if (data.id && data.token) {
        return data as WebhookData;
    }
    const match = WebhookUrlPattern.exec(url ?? "");
    return match ? {
        id: match.groups!.id,
        token: match.groups!.token
    } : null;
}

function webhookUrl(webhook: WebhookData): string {
    return APIBaseEndpoint + `/webhooks/${webhook.id}/${webhook.token}`;
}

export async function executeWebhook(webhookOptions: WebhookOptions, message: RESTPostAPIWebhookWithTokenJSONBody): Promise<void> {
    const webhook = resolveWebhookOptions(webhookOptions);
    if (!webhook) {
        throw new WebhookResolutionError("Failed to resolve webhook ID and token");
    }
    const url = webhookUrl(webhook);
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message)
    });
    if (!res.ok) {
        throw new WebhookExecutionError(res);
    }
}
