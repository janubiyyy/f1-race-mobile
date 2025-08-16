import AsyncStorage from "@react-native-async-storage/async-storage";

export type BoxPos = { id: string; x: number; y: number };
const KEY = "container_layout_v1";

export const saveLayout = async (items: BoxPos[]) => {
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
};

export const loadLayout = async (): Promise<BoxPos[]> => {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return [];
};
