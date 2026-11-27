// Regras de autenticação local: cadastrar, verificar senha, recuperar e encerrar sessão. App.tsx chama estas funções. Perfis ficam em database.ts/AsyncStorage; hashes e ID da sessão ficam no SecureStore. Não há servidor remoto.

// import * as reúne as exportações da biblioteca sob um nome. Crypto gera UUIDs e hashes.
import * as Crypto from 'expo-crypto';
// SecureStore usa armazenamento protegido do dispositivo para informações de autenticação.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { UserProfile } from '../types';
import { readDatabase, updateDatabase } from './database';

// Chave cujo valor é o ID do usuário da sessão atual.
const SESSION_KEY = 'agenda-session-user-id';
// Gera uma chave exclusiva para cada usuário. Ex.: agenda-password-hash-123. A expressão entre ${} insere o ID na string.
const passwordKey = (userId: string) => `agenda-password-hash-${userId}`;

// Evita tentar gravar credenciais em uma plataforma sem armazenamento seguro.
async function ensureSecureStore() {
  if (Platform.OS === 'web') {
    throw new Error('A autenticação não está disponível no navegador. Abra o aplicativo no Android ou iOS.');
  }
  if (!(await SecureStore.isAvailableAsync())) {
    throw new Error('O armazenamento seguro não está disponível. Verifique a instalação do Expo SecureStore.');
  }
}

// Calcula SHA-256 da combinação salt:senha. O hash é unidirecional, não uma senha criptografada reversível. O salt aleatório faz senhas iguais normalmente gerarem hashes diferentes. SHA-256 simples é demonstrativo; produção requer um algoritmo próprio para senhas, como Argon2id.
async function hashPassword(salt: string, password: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`,
  );
}

// Cadastro: valida dados, impede duplicatas no fluxo normal, cria perfil, salva hash e inicia sessão. Retorna UserProfile.
export async function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<UserProfile> {
  // trim remove espaços nas extremidades do nome; no e-mail também usamos minúsculas para evitar duplicação por capitalização.
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  // Valida campos obrigatórios. throw new Error interrompe a operação e propaga o erro até o catch da tela.
  if (!cleanName || !cleanEmail || !password) {
    throw new Error('Preencha nome, e-mail e senha.');
  }
  // Expressão regular: verifica um formato básico de e-mail com @ e ponto, sem espaços. Não confirma que o endereço existe.
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
    throw new Error('Informe um endereço de e-mail válido.');
  }
  // Exige ao menos seis caracteres, conforme a regra local.
  if (password.length < 6) {
    throw new Error('A senha deve possuir pelo menos 6 caracteres.');
  }

  // Confirma a disponibilidade antes de criar o perfil e gravar o hash.
  await ensureSecureStore();

  // Recupera todos os perfis. some retorna true se algum usuário tiver o mesmo e-mail normalizado.
  const existing = await readDatabase();
  if (existing.users.some(user => user.email === cleanEmail)) {
    throw new Error('Já existe uma conta cadastrada com este e-mail.');
  }

  // Cria o perfil. randomUUID gera identificadores aleatórios para ID e salt; toISOString registra o momento da criação.
  const user: UserProfile = {
    id: Crypto.randomUUID(),
    name: cleanName,
    email: cleanEmail,
    passwordSalt: Crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  // Calcula o hash usando o salt recém-criado; a senha original não é gravada.
  const hash = await hashPassword(user.passwordSalt, password);
  // Grava o hash na chave específica da conta.
  await SecureStore.setItemAsync(passwordKey(user.id), hash);
  // Callback que copia o banco atual e acrescenta o novo usuário ao array users; result undefined indica que não precisamos de retorno dessa gravação.
  await updateDatabase(database => ({
    database: { ...database, users: [...database.users, user] },
    result: undefined,
  }));
  // Armazena o ID da conta como sessão ativa. No cadastro e no login isso permite entrar na agenda automaticamente.
  await SecureStore.setItemAsync(SESSION_KEY, user.id);
  // Devolve o perfil ao App.tsx, que carrega os registros e atualiza o estado user.
  return user;
}

// Login: procura o e-mail cadastrado, calcula o hash da senha informada e compara com o hash guardado.
export async function loginUser(email: string, password: string): Promise<UserProfile> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) throw new Error('Informe e-mail e senha.');
  await ensureSecureStore();

  // Lê os perfis persistidos; no login procura pelo e-mail, na recuperação da sessão procura pelo ID.
  const database = await readDatabase();
  // find devolve o primeiro objeto que atende à condição ou undefined se não encontrar.
  const user = database.users.find(item => item.email === cleanEmail);
  // Erro genérico para credenciais inválidas.
  if (!user) throw new Error('E-mail ou senha incorretos.');

  // Recupera o hash original do SecureStore, usando a chave específica do usuário.
  const savedHash = await SecureStore.getItemAsync(passwordKey(user.id));
  // Recalcula o hash com o mesmo salt do cadastro e a senha digitada agora.
  const informedHash = await hashPassword(user.passwordSalt, password);
  // Se o hash não existir ou não for igual, rejeita o login. Se passar, grava a sessão e retorna o perfil.
  if (!savedHash || savedHash !== informedHash) {
    throw new Error('E-mail ou senha incorretos.');
  }

  // Armazena o ID da conta como sessão ativa. No cadastro e no login isso permite entrar na agenda automaticamente.
  await SecureStore.setItemAsync(SESSION_KEY, user.id);
  // Devolve o perfil ao App.tsx, que carrega os registros e atualiza o estado user.
  return user;
}

// Executada ao abrir o aplicativo. Recupera a sessão sem precisar solicitar a senha novamente.
export async function getCurrentUser(): Promise<UserProfile | null> {
  // No navegador não existe sessão protegida para recuperar.
  if (Platform.OS === 'web') return null;
  await ensureSecureStore();
  // Busca o ID persistido no SecureStore. Sem ID, retorna null (não autenticado).
  const userId = await SecureStore.getItemAsync(SESSION_KEY);
  if (!userId) return null;
  // Lê os perfis persistidos; no login procura pelo e-mail, na recuperação da sessão procura pelo ID.
  const database = await readDatabase();
  // Localiza o perfil pelo ID da sessão. ?? null garante retorno nulo se o perfil não existir.
  return database.users.find(user => user.id === userId) ?? null;
}

// Encerra a sessão removendo apenas sua chave. Não remove os hashes, perfis ou registros.
export async function logoutUser(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
