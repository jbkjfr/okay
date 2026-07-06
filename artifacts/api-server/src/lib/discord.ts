import { logger } from "./logger";

export interface DiscordWebhookPayload {
  content?: string;
  embeds?: DiscordEmbed[];
}

export interface DiscordEmbed {
  title?: string;
  description?: string;
  color?: number;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  footer?: { text: string };
  timestamp?: string;
}

export async function sendDiscordWebhook(
  webhookUrl: string,
  payload: DiscordWebhookPayload,
): Promise<boolean> {
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      logger.warn(
        { status: res.status, statusText: res.statusText },
        "Discord webhook returned non-OK status",
      );
      return false;
    }
    return true;
  } catch (err) {
    logger.error({ err }, "Failed to send Discord webhook");
    return false;
  }
}

export function buildStatusChangePayload(
  gameName: string,
  isOnline: boolean,
  playing?: number,
  robloxUrl?: string,
  creator?: string,
  discordInvite?: string,
): DiscordWebhookPayload {
  return {
    content: "@everyone",
    embeds: [
      {
        title: isOnline
          ? `✅ ${gameName} is back ONLINE`
          : `🔴 ${gameName} went OFFLINE`,
        description: isOnline
          ? `The game is now playable. Players can join again.`
          : `The game is currently not available.`,
        color: isOnline ? 0x00e5cc : 0xff4444,
        fields: [
          ...(creator
            ? [{ name: "Owner", value: creator, inline: true }]
            : []),
          ...(playing != null
            ? [{ name: "Players", value: String(playing), inline: true }]
            : []),
          ...(robloxUrl
            ? [{ name: "Roblox", value: robloxUrl, inline: false }]
            : []),
          ...(discordInvite
            ? [{ name: "Discord", value: discordInvite, inline: false }]
            : []),
        ],
        timestamp: new Date().toISOString(),
        footer: { text: "WAVE HUB Monitor" },
      },
    ],
  };
}

export function buildTestPayload(): DiscordWebhookPayload {
  return {
    content: "@everyone",
    embeds: [
      {
        title: "🌊 WAVE HUB — Webhook Test",
        description: "Your webhook is configured correctly and working.",
        color: 0x00e5cc,
        timestamp: new Date().toISOString(),
        footer: { text: "WAVE HUB Monitor" },
      },
    ],
  };
}
