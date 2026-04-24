import AsyncStorage from "@react-native-async-storage/async-storage";

const memCache = new Map<string, string | null>();
const STORAGE_PREFIX = "vehicle_img_v4:";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787";

export async function fetchVehicleImageUrl(
  make: string,
  model: string,
  year?: number,
): Promise<string | null> {
  const key = `${year ?? ""}:${make}:${model}`.toLowerCase();

  if (memCache.has(key)) return memCache.get(key) ?? null;

  try {
    const stored = await AsyncStorage.getItem(STORAGE_PREFIX + key);
    if (stored) {
      memCache.set(key, stored);
      return stored;
    }
  } catch {}

  try {
    const params = new URLSearchParams({ make, model, ...(year ? { year: String(year) } : {}) });
    const res = await fetch(`${BASE_URL}/api/vehicle-image?${params}`);
    if (res.ok) {
      const data = (await res.json()) as { url: string | null };
      const result = data.url
        ? `${BASE_URL}/api/image-proxy?url=${encodeURIComponent(data.url)}`
        : null;
      memCache.set(key, result);
      if (result) {
        AsyncStorage.setItem(STORAGE_PREFIX + key, result).catch(() => {});
      }
      return result;
    }
  } catch {}

  memCache.set(key, null);
  return null;
}

export async function preloadVehicleImages(
  vehicles: { make: string; model: string; year?: number }[],
): Promise<void> {
  await Promise.all(vehicles.map((v) => fetchVehicleImageUrl(v.make, v.model, v.year)));
}
