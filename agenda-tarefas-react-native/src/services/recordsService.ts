import * as Crypto from 'expo-crypto';
import { AgendaRecord, RecordDraft } from '../types';
import { readDatabase, updateDatabase } from './database';

export async function getUserRecords(userId: string): Promise<AgendaRecord[]> {
  const db = await readDatabase();
  return db.records.filter(r => r.ownerId === userId)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export async function saveRecord(userId: string, draft: RecordDraft, id?: string): Promise<AgendaRecord> {
  return updateDatabase(db => {
    const old = db.records.find(r => r.id === id && r.ownerId === userId);
    if (id && !old) throw new Error('Registro não encontrado.');
    const record: AgendaRecord = {
      ...old, ...draft, id: id ?? Crypto.randomUUID(), ownerId: userId,
    };
    return {
      database: { ...db, records: [...db.records.filter(r => r.id !== record.id), record] },
      result: record,
    };
  });
}

export async function deleteRecord(userId: string, id: string): Promise<void> {
  await updateDatabase(db => ({
    database: { ...db, records: db.records.filter(r => r.id !== id || r.ownerId !== userId) },
    result: undefined,
  }));
}

export async function setNotificationId(userId: string, id: string, notificationId?: string): Promise<void> {
  await updateDatabase(db => ({
    database: { ...db, records: db.records.map(r =>
      r.id === id && r.ownerId === userId ? { ...r, notificationId } : r) },
    result: undefined,
  }));
}
