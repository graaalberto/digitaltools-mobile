import * as SecureStore from 'expo-secure-store';
import type { ThemePreference } from '@/utils/theme';

const TOKEN_KEY = 'dt_access_token';
const THEME_KEY = 'dt_theme_preference';
const FAV_PREFIX = 'dt_favorite_tools_';

/**
 * Armazena o token de sessão exclusivamente no SecureStore (Keystore Android / Keychain iOS).
 * Nunca usar AsyncStorage nem armazenar senhas em texto simples.
 */
export async function getAccessToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setAccessToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearAccessToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Ignora falha ao limpar chave inexistente
  }
}

export async function getThemePreference(): Promise<ThemePreference> {
  try {
    const val = await SecureStore.getItemAsync(THEME_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
    return 'system';
  } catch {
    return 'system';
  }
}

export async function setThemePreference(pref: ThemePreference): Promise<void> {
  try {
    await SecureStore.setItemAsync(THEME_KEY, pref);
  } catch {
    // Preferência visual não é crítica
  }
}

function safeFavKey(userId: string): string {
  const sanitized = userId.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
  return `${FAV_PREFIX}${sanitized}`;
}

/**
 * Favoritos são apenas preferência local de interface; nunca concedem permissão a ferramentas.
 */
export async function getFavoriteToolSlugs(userId: string): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(safeFavKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export async function setFavoriteToolSlugs(userId: string, slugs: string[]): Promise<void> {
  try {
    const unique = Array.from(new Set(slugs.filter((s) => typeof s === 'string' && s.length > 0)));
    await SecureStore.setItemAsync(safeFavKey(userId), JSON.stringify(unique));
  } catch {
    // Preferência visual não é crítica
  }
}
