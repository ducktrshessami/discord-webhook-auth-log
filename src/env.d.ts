interface WebhookEnv {
    DISCORD_WEBHOOK_ID?: string;
    DISCORD_WEBHOOK_TOKEN?: string;
    DISCORD_WEBHOOK_URL?: string;
}

export type HandlerEnv = WebhookEnv & Omit<Env, keyof WebhookEnv>;
