// Formulário usado para criar, editar e excluir registros. Guarda os valores digitados, valida os campos e envia um RecordDraft ao App.tsx. Não grava nem agenda notificações diretamente.

import React, { useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { AgendaRecord, RecordDraft, RecordType } from '../types';
import { isValidDateKey, isValidTime } from '../utils/date';

// record contém o registro em edição ou null; initialDate vem do calendário. onSave, onDelete e onCancel são callbacks do App.
interface Props {
  record: AgendaRecord | null;
  initialDate: string;
  onSave: (draft: RecordDraft) => Promise<void>;
  onDelete: () => Promise<void>;
  onCancel: () => void;
}

// Recebe as props e inicializa os campos. O mesmo componente funciona tanto para criação como edição.
export function RecordFormScreen({ record, initialDate, onSave, onDelete, onCancel }: Props) {
  // ?. acessa um campo apenas se record existir; ?? usa um valor padrão quando for null/undefined. Assim, na edição são usados os dados existentes e na criação os valores padrão.
  const [type, setType] = useState<RecordType>(record?.type ?? 'Tarefa');
  const [title, setTitle] = useState(record?.title ?? '');
  const [description, setDescription] = useState(record?.description ?? '');
  // Se for criação, começa na data selecionada do calendário (initialDate).
  const [date, setDate] = useState(record?.date ?? initialDate);
  // Horário padrão 09:00 se não houver registro anterior.
  const [time, setTime] = useState(record?.time ?? '09:00');
  // Guarda a opção de notificação; false é o padrão em um novo registro.
  const [alertEnabled, setAlertEnabled] = useState(record?.alertEnabled ?? false);
  // Controla a disponibilidade dos botões de ação enquanto uma operação assíncrona está em andamento.
  const [busy, setBusy] = useState(false);

  // Chamado ao pressionar Salvar. Primeiro valida; depois envia os campos ao App pelo callback onSave.
  async function submit() {
    // Exige título não vazio e data/horário válidos. As duas funções de validação vêm de utils/date.ts. || significa OU: basta uma condição inválida para bloquear.
    if (!title.trim() || !isValidDateKey(date) || !isValidTime(time)) {
      Alert.alert('Dados inválidos', 'Informe título, data AAAA-MM-DD e horário HH:MM válidos.');
      // Interrompe o salvamento antes de chamar o serviço.
      return;
    }
    // Marca processamento para impedir novos cliques nos botões de ação.
    setBusy(true);
    // Cria RecordDraft a partir dos estados, removendo espaços nas extremidades do título e descrição. onSave executa handleSave do App, que cria/edita o registro, trata notificações e atualiza o calendário.
    try { await onSave({ type, title: title.trim(), description: description.trim(), date, time, alertEnabled }); }
    // Exibe o erro retornado pela operação, se houver.
    catch (error) { Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar.'); }
    // Encerra o processamento mesmo se houver erro.
    finally { setBusy(false); }
  }

  // Abre uma confirmação antes de excluir; o usuário pode cancelar sem alterar nada.
  function confirmDelete() {
    // O terceiro argumento é um array de botões da caixa de diálogo.
    Alert.alert('Excluir registro?', 'Esta ação não pode ser desfeita.', [
      { text: 'Cancelar' },
      // Se confirmar, a função assíncrona chama onDelete (handleDelete do App), que cancela a notificação e remove o registro.
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        setBusy(true);
        // Aguarda a exclusão; catch mostra falha e finally reabilita os botões.
        try { await onDelete(); }
        catch { Alert.alert('Erro', 'Não foi possível excluir.'); }
        finally { setBusy(false); }
      }},
    ]);
  }

  // JSX do formulário: campos e botões, com rolagem se necessário.
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      {/* O título muda conforme a presença de um registro existente. */}
      <Text style={styles.title}>{record ? 'Editar registro' : 'Novo registro'}</Text>
      {/* map cria um botão por tipo de registro. A cor indica qual tipo está selecionado; setType altera o estado. */}
      <View style={styles.row}>
        {(['Tarefa', 'Lembrete', 'Alerta'] as RecordType[]).map(item =>
          <Button key={item} title={item} color={type === item ? '#1759a8' : '#637083'} onPress={() => setType(item)} />)}
      </View>
      <Text>Tipo selecionado: {type}</Text>
      {/* Campos controlados: value mostra o estado, onChangeText atualiza o estado. multiline permite descrição com várias linhas. */}
      <Text>Título</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} />
      <Text>Descrição</Text>
      <TextInput style={styles.input} value={description} onChangeText={setDescription} multiline />
      {/* Data e hora são textos no formato exigido pelas funções de validação. */}
      <Text>Data (AAAA-MM-DD)</Text>
      <TextInput style={styles.input} value={date} onChangeText={setDate} />
      <Text>Horário (HH:MM)</Text>
      <TextInput style={styles.input} value={time} onChangeText={setTime} />
      {/* Switch alterna alertEnabled entre true e false. O agendamento real só é tentado após salvar. */}
      <View style={styles.row}><Text>Notificação</Text><Switch value={alertEnabled} onValueChange={setAlertEnabled} /></View>
      {/* Salvar executa submit. disabled usa busy para impedir ações concorrentes pelos botões. */}
      <Button title="Salvar" onPress={submit} disabled={busy} />
      {/* Excluir aparece somente na edição, quando record existe; antes de excluir, pede confirmação. */}
      {record && <Button title="Excluir" color="#b91c1c" onPress={confirmDelete} disabled={busy} />}
      {/* Chama closeForm do App via onCancel e volta ao calendário sem salvar alterações. */}
      <Button title="Cancelar" onPress={onCancel} disabled={busy} />
    </ScrollView>
  );
}

// Estilos fixos da tela: espaçamento, título, linhas horizontais e campos de entrada.
const styles = StyleSheet.create({
  page: { padding: 16, gap: 10 },
  title: { fontSize: 22, fontWeight: 'bold' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  input: { padding: 10, borderWidth: 1, borderColor: '#aab3c2', borderRadius: 6, backgroundColor: '#fff', color: '#172033' },
});
