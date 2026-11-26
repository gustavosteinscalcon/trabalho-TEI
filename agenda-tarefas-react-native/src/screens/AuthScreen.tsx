import React, { useState } from 'react';
import { Alert, Button, ScrollView, Text, TextInput, StyleSheet } from 'react-native';

interface Props {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
}

export function AuthScreen({ onLogin, onRegister }: Props) {
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      if (registering) await onRegister(name, email, password);
      else await onLogin(email, password);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Tente novamente.');
    } finally { setBusy(false); }
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{registering ? 'Criar conta' : 'Entrar na agenda'}</Text>
      {registering && <TextInput style={styles.input} placeholder="Nome" value={name} onChangeText={setName} />}
      <TextInput style={styles.input} placeholder="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <TextInput style={styles.input} placeholder="Senha" value={password} onChangeText={setPassword} secureTextEntry />
      <Button title={registering ? 'Cadastrar' : 'Entrar'} onPress={submit} disabled={busy} />
      <Button title={registering ? 'Já tenho conta' : 'Criar conta'} onPress={() => setRegistering(!registering)} disabled={busy} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#172033' },
  input: { borderWidth: 1, borderColor: '#aab3c2', borderRadius: 6, padding: 12, backgroundColor: '#fff', color: '#172033' },
});
