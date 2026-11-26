import AsyncStorage from '@react-native-async-storage/async-storage';
import { Database } from '../types';

const DATABASE_KEY = '@agenda-tarefas/database/v1';

export async function readDatabase(): Promise<Database> {
  const raw = await AsyncStorage.getItem(DATABASE_KEY);
  if (!raw) return { users: [], records: [] };
  const saved = JSON.parse(raw) as Database;
  return { ...saved, users: saved.users ?? [], records: saved.records ?? [] };
}

export async function updateDatabase<T>(
  updater: (database: Database) => { database: Database; result: T },
): Promise<T> {
  const updated = updater(await readDatabase());
  await AsyncStorage.setItem(DATABASE_KEY, JSON.stringify(updated.database));
  return updated.result;
}
