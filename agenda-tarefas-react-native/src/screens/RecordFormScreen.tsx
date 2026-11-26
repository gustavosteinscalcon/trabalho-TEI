import React, { useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { AgendaRecord, RecordDraft, RecordType } from '../types';
import { isValidDateKey, isValidTime } from '../utils/date';

interface Props {
  record: AgendaRecord | null;
  initialDate: string;
  onSave: (draft: RecordDraft) => Promise<void>;
  onDelete: () => Promise<void>;
  onCancel: () => void;
}

export function RecordFormScreen({ record, initialDate, onSave, onDelete, onCancel }: Props) {
  const [type, setType] = useState<RecordType>(record?.type ?? 'Tarefa');
  const [title, setTitle] = useState(record?.title ?? '');
  const [description, setDescription] = useState(record?.description ?? '');
  const [date, setDate] = useState(record?.date ?? initialDate);
  const [time, setTime] = useState(record?.time ?? '09:00');
  const [alertEnabled, setAlertEnabled] = useState(record?.alertEnabled ?? false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!title.trim() || !isValidDateKey(date) || !isValidTime(time)) {
      Alert.alert('Dados inválidos', 'Informe título, data AAAA-MM-DD e horário HH:MM válidos.');
      return;
    }
    setBusy(true);
    try { await onSave({ type, title: title.trim(), description: description.trim(), date, time, alertEnabled }); }
    catch (error) { Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar.'); }
    finally { setBusy(false); }
  }

  function confirmDelete() {
    Alert.alert('Excluir registro?', 'Esta ação não pode ser desfeita.', [
      { text: 'Cancelar' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        setBusy(true);
        try { await onDelete(); }
        catch { Alert.alert('Erro', 'Não foi possível excluir.'); }
        finally { setBusy(false); }
      }},
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{record ? 'Editar registro' : 'Novo registro'}</Text>
      <View style={styles.row}>
        {(['Tarefa', 'Lembrete', 'Alerta'] as RecordType[]).map(item =>
          <Button key={item} title={item} color={type === item ? '#1759a8' : '#637083'} onPress={() => setType(item)} />)}
      </View>
      <Text>Tipo selecionado: {type}</Text>
      <Text>Título</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} />
      <Text>Descrição</Text>
      <TextInput style={styles.input} value={description} onChangeText={setDescription} multiline />
      <Text>Data (AAAA-MM-DD)</Text>
      <TextInput style={styles.input} value={date} onChangeText={setDate} />
      <Text>Horário (HH:MM)</Text>
      <TextInput style={styles.input} value={time} onChangeText={setTime} />
      <View style={styles.row}><Text>Notificação</Text><Switch value={alertEnabled} onValueChange={setAlertEnabled} /></View>
      <Button title="Salvar" onPress={submit} disabled={busy} />
      {record && <Button title="Excluir" color="#b91c1c" onPress={confirmDelete} disabled={busy} />}
      <Button title="Cancelar" onPress={onCancel} disabled={busy} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 10 },
  title: { fontSize: 22, fontWeight: 'bold' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  input: { padding: 10, borderWidth: 1, borderColor: '#aab3c2', borderRadius: 6, backgroundColor: '#fff', color: '#172033' },
});
