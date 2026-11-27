// Tela de autenticação reutilizada para cadastro e login. Guarda os campos digitados em estados e chama funções recebidas do App.tsx. Não acessa diretamente o armazenamento; a validação de credenciais acontece em authService.ts.

import React, { useState } from 'react';
import { Button, ScrollView, Text, TextInput, StyleSheet, Platform } from 'react-native';

// Props são dados e funções recebidos do componente pai. onLogin e onRegister retornam Promises porque as operações são assíncronas.
interface Props {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
}

// Desestrutura as props: extrai onLogin e onRegister do objeto recebido do App.
export function AuthScreen({ onLogin, onRegister }: Props) {
  // Define o modo da tela: false = login, true = cadastro.
  const [registering, setRegistering] = useState(false);
  // Estados dos campos digitados. O useState retorna o valor atual e a função que o atualiza e solicita nova renderização.
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Indica processamento; será usado para desabilitar os botões.
  const [busy, setBusy] = useState(false);
  // Guarda a mensagem na própria tela: Alert.alert não funciona no navegador.
  const [errorMessage, setErrorMessage] = useState('');

  // Função executada ao pressionar Entrar/Cadastrar. Chama o callback correspondente, que por sua vez chama authService.
  async function submit() {
    if (busy) return;
    setErrorMessage('');
    // Desabilita os botões enquanto a operação está em andamento.
    setBusy(true);
    try {
      // No cadastro envia nome, e-mail e senha; no login envia só e-mail e senha.
      if (registering) await onRegister(name, email, password);
      else await onLogin(email, password);
    // Recebe os erros lançados pelo serviço, por exemplo, e-mail duplicado ou senha incorreta. instanceof Error verifica se existe uma mensagem de erro utilizável.
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível autenticar. Tente novamente.');
    // Reabilita os botões, mesmo se ocorrer erro.
    } finally { setBusy(false); }
  }

  // JSX da tela. ScrollView permite rolar o conteúdo quando necessário; style usa os estilos definidos abaixo.
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      {/* O ternário muda o título conforme o modo escolhido. */}
      <Text style={styles.title}>{registering ? 'Criar conta' : 'Entrar na agenda'}</Text>
      {/* A autenticação usa SecureStore, disponível apenas em plataformas móveis compatíveis. */}
      {Platform.OS === 'web' && <Text style={styles.error}>A autenticação deve ser testada no Android ou iOS, pelo Expo Go ou por uma build compatível.</Text>}
      {/* O campo nome só aparece no cadastro. value liga o campo ao estado; onChangeText atualiza o estado quando o usuário digita. */}
      {registering && <TextInput style={styles.input} placeholder="Nome" value={name} onChangeText={setName} />}
      {/* Campo controlado pelo estado email. Desativa capitalização automática e sugere teclado de e-mail. */}
      <TextInput style={styles.input} placeholder="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      {/* secureTextEntry oculta os caracteres visualmente; não é o mecanismo de armazenamento seguro da senha. */}
      <TextInput style={styles.input} placeholder="Senha" value={password} onChangeText={setPassword} secureTextEntry />
      {/* Exibe erros de validação ou armazenamento diretamente na interface. */}
      {!!errorMessage && <Text accessibilityLiveRegion="polite" style={styles.error}>{errorMessage}</Text>}
      {/* Botão de confirmação: onPress recebe a função submit sem executá-la imediatamente. disabled usa busy. */}
      <Button title={busy ? 'Aguarde...' : registering ? 'Cadastrar' : 'Entrar'} onPress={submit} disabled={busy} />
      {/* Inverte registering para alternar entre login e cadastro. */}
      <Button title={registering ? 'Já tenho conta' : 'Criar conta'} onPress={() => { setErrorMessage(''); setRegistering(previous => !previous); }} disabled={busy} />
    </ScrollView>
  );
}

// Estilos da tela: espaçamentos, alinhamento central, título e bordas dos campos. Não afetam a autenticação.
const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#172033' },
  error: { color: '#b91c1c', fontSize: 14 },
  input: { borderWidth: 1, borderColor: '#aab3c2', borderRadius: 6, padding: 12, backgroundColor: '#fff', color: '#172033' },
});
