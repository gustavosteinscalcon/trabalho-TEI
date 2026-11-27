// Serviço de registros: implementa CRUD (Create, Read, Update, Delete). App.tsx chama estas funções, que usam database.ts para persistir as alterações. O ownerId associa cada tarefa ao usuário local.

import * as Crypto from 'expo-crypto';
import { AgendaRecord, RecordDraft } from '../types';
import { readDatabase, updateDatabase } from './database';

// READ: recupera apenas os registros da conta informada e devolve um array ordenado.
export async function getUserRecords(userId: string): Promise<AgendaRecord[]> {
  // Lê o objeto de dados completo salvo no AsyncStorage.
  const db = await readDatabase();
  // filter cria um novo array contendo apenas registros cujo ownerId é igual ao ID do usuário.
  return db.records.filter(r => r.ownerId === userId)
    // sort organiza o array; localeCompare compara as strings de data e hora. Como usam AAAA-MM-DD e HH:MM, a ordem é cronológica.
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

// CREATE e UPDATE usam a mesma função. draft contém os campos do formulário; id é opcional (id ausente cria, id existente edita).
export async function saveRecord(userId: string, draft: RecordDraft, id?: string): Promise<AgendaRecord> {
  // Entrega um callback ao banco; ele receberá os dados atuais, calculará a alteração e devolverá o registro salvo.
  return updateDatabase(db => {
    // find procura pelo ID e pelo proprietário, evitando editar registros de outra conta no fluxo normal.
    const old = db.records.find(r => r.id === id && r.ownerId === userId);
    // Se foi solicitada edição mas o registro não existe ou não pertence ao usuário, lança um erro.
    if (id && !old) throw new Error('Registro não encontrado.');
    // Monta o registro completo. ...old mantém dados anteriores (inclusive ID da notificação), ...draft sobrescreve os campos editáveis. ?? gera UUID somente se não houver ID.
    const record: AgendaRecord = {
      ...old, ...draft, id: id ?? Crypto.randomUUID(), ownerId: userId,
    };
    // O callback devolve a estrutura atualizada e o registro como result.
    return {
      // filter remove a versão antiga com o mesmo ID; depois acrescenta a versão nova. Na criação, apenas acrescenta o novo registro.
      database: { ...db, records: [...db.records.filter(r => r.id !== record.id), record] },
      // O App recebe o registro salvo para poder agendar a notificação e atualizar o calendário.
      result: record,
    };
  });
}

// DELETE: remove somente o registro que corresponde ao ID e ao proprietário.
export async function deleteRecord(userId: string, id: string): Promise<void> {
  await updateDatabase(db => ({
    // O filtro mantém o registro se o ID for diferente OU o proprietário for diferente. Só remove quando ambos correspondem.
    database: { ...db, records: db.records.filter(r => r.id !== id || r.ownerId !== userId) },
    result: undefined,
  }));
}

// Atualiza o ID do alerta depois de agendar ou cancelar a notificação. Receber undefined limpa essa associação.
export async function setNotificationId(userId: string, id: string, notificationId?: string): Promise<void> {
  await updateDatabase(db => ({
    // map produz um novo array: para o registro correto, copia seus campos e substitui notificationId; os demais continuam iguais.
    database: { ...db, records: db.records.map(r =>
      r.id === id && r.ownerId === userId ? { ...r, notificationId } : r) },
    result: undefined,
  }));
}
