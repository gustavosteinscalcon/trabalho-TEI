// Camada de persistência. Os serviços authService e recordsService usam este arquivo para ler e atualizar o armazenamento. Não é um banco SQL: AsyncStorage salva pares chave/valor em texto, localmente e sem criptografia própria.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Database } from '../types';

// Chave única sob a qual ficam os perfis e registros em formato JSON. Mantém a mesma chave da versão anterior.
const DATABASE_KEY = '@agenda-tarefas/database/v1';

// Função assíncrona que retorna Promise<Database>: após aguardar a leitura, o resultado é o objeto de dados.
export async function readDatabase(): Promise<Database> {
  // getItem procura a chave; await aguarda a leitura, que retorna uma string ou null.
  const raw = await AsyncStorage.getItem(DATABASE_KEY);
  // Primeira execução: se não houver dados, retorna dois arrays vazios.
  if (!raw) return { users: [], records: [] };
  // JSON.parse transforma texto em objeto. as Database informa o tipo ao compilador, mas não valida o conteúdo.
  const saved = JSON.parse(raw) as Database;
  // ... copia os campos existentes; ?? usa um array vazio quando o campo é null ou undefined.
  return { ...saved, users: saved.users ?? [], records: saved.records ?? [] };
}

// Recebe uma função (callback) que descreve a alteração. T é um tipo genérico: permite devolver, por exemplo, um registro ou undefined. Assim não repetimos a lógica de gravação a cada operação.
export async function updateDatabase<T>(
  // O callback recebe o banco atual e retorna o banco alterado e o resultado desejado pelo serviço.
  updater: (database: Database) => { database: Database; result: T },
): Promise<T> {
  // Lê o banco e entrega o objeto ao callback; ele cria a nova estrutura. Ex.: acrescentar um usuário ou remover um registro.
  const updated = updater(await readDatabase());
  // JSON.stringify converte o objeto atualizado em texto. setItem substitui o valor associado à chave, persistindo a alteração.
  await AsyncStorage.setItem(DATABASE_KEY, JSON.stringify(updated.database));
  // Devolve ao serviço somente o resultado escolhido pelo callback, após a gravação. Observação: esta leitura e gravação não constituem uma transação atômica para operações simultâneas.
  return updated.result;
}
