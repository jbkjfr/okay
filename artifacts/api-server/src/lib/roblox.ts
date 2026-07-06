import { logger } from "./logger";

export interface RobloxGameInfo {
  name: string;
  creator: string;
  playing: number;
  visits: number;
  favorites: number;
  maxPlayers: number;
}

function extractPlaceId(url: string): string | null {
  // Matches: https://www.roblox.com/games/12345/...
  const match = url.match(/roblox\.com\/games\/(\d+)/);
  return match ? match[1] : null;
}

async function getUniverseId(placeId: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://apis.roblox.com/universes/v1/places/${placeId}/universe`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { universeId?: number };
    return data.universeId != null ? String(data.universeId) : null;
  } catch (err) {
    logger.warn({ err, placeId }, "Failed to get universe ID");
    return null;
  }
}

async function getGameDetails(universeId: string): Promise<{
  name: string;
  creator: string;
  playing: number;
  visits: number;
  favorites: number;
  maxPlayers: number;
} | null> {
  try {
    const res = await fetch(
      `https://games.roblox.com/v1/games?universeIds=${universeId}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      data?: Array<{
        name?: string;
        creator?: { name?: string };
        playing?: number;
        visits?: number;
        favoritedCount?: number;
        maxPlayers?: number;
      }>;
    };
    const game = data.data?.[0];
    if (!game) return null;
    return {
      name: game.name ?? "Unknown Game",
      creator: game.creator?.name ?? "Unknown",
      playing: game.playing ?? 0,
      visits: game.visits ?? 0,
      favorites: game.favoritedCount ?? 0,
      maxPlayers: game.maxPlayers ?? 0,
    };
  } catch (err) {
    logger.warn({ err, universeId }, "Failed to get game details");
    return null;
  }
}

export async function fetchRobloxGameInfo(
  url: string,
  existingPlaceId?: string | null,
  existingUniverseId?: string | null,
): Promise<{
  info: RobloxGameInfo | null;
  placeId: string | null;
  universeId: string | null;
}> {
  const placeId = existingPlaceId ?? extractPlaceId(url);
  if (!placeId) {
    logger.warn({ url }, "Could not extract place ID from URL");
    return { info: null, placeId: null, universeId: null };
  }

  const universeId = existingUniverseId ?? (await getUniverseId(placeId));
  if (!universeId) {
    logger.warn({ placeId }, "Could not get universe ID");
    return { info: null, placeId, universeId: null };
  }

  const details = await getGameDetails(universeId);

  if (!details) {
    return { info: null, placeId, universeId };
  }

  return {
    info: details,
    placeId,
    universeId,
  };
}
