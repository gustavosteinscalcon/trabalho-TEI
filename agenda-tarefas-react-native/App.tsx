import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Button, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { AgendaRecord, RecordDraft, UserProfile } from './src/types';
import { AuthScreen } from './src/screens/AuthScreen';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { RecordFormScreen } from './src/screens/RecordFormScreen';
import { getCurrentUser, loginUser, logoutUser, registerUser } from './src/services/authService';
import { getUserRecords, saveRecord, deleteRecord, setNotificationId } from './src/services/recordsService';
import { configureNotifications, scheduleRecordNotification, cancelRecordNotification } from './src/services/notificationService';
import { todayKey } from './src/utils/date';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [records, setRecords] = useState<AgendaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AgendaRecord | null>(null);
  const [selected, setSelected] = useState(todayKey);

  useEffect(() => {
    async function initialize() {
      try { await configureNotifications(); }
      catch { Alert.alert('Aviso', 'Não foi possível configurar as notificações.'); }
      try {
        const current = await getCurrentUser();
        if (current) await authenticate(current);
      } catch { Alert.alert('Erro', 'Não foi possível carregar a agenda.'); }
      finally { setLoading(false); }
    }
    void initialize();
  }, []);

  async function authenticate(profile: UserProfile) {
    setRecords(await getUserRecords(profile.id));
    setUser(profile);
  }

  async function login(email: string, password: string) {
    await authenticate(await loginUser(email, password));
  }

  async function register(name: string, email: string, password: string) {
    await authenticate(await registerUser(name, email, password));
  }

  async function logout() {
    try {
      await logoutUser();
      setUser(null);
      setRecords([]);
      closeForm();
      setSelected(todayKey());
    } catch { Alert.alert('Erro', 'Não foi possível sair.'); }
  }

  function openCreate(date: string) {
    setEditing(null);
    setSelected(date);
    setFormOpen(true);
  }

  function openEdit(record: AgendaRecord) {
    setEditing(record);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
  }

  async function handleSave(draft: RecordDraft) {
    if (!user) return;
    const saved = await saveRecord(user.id, draft, editing?.id);
    try {
      if (editing) await cancelRecordNotification(editing);
      await setNotificationId(user.id, saved.id, undefined);
      const id = await scheduleRecordNotification(saved);
      await setNotificationId(user.id, saved.id, id);
      if (draft.alertEnabled && !id) Alert.alert('Aviso', 'Registro salvo. Verifique a data e a permissão de notificação.');
    } catch { Alert.alert('Aviso', 'Registro salvo, mas houve falha ao atualizar a notificação.'); }
    setRecords(await getUserRecords(user.id));
    setSelected(saved.date);
    closeForm();
  }

  async function handleDelete() {
    if (!user || !editing) return;
    await cancelRecordNotification(editing);
    await deleteRecord(user.id, editing.id);
    setRecords(await getUserRecords(user.id));
    closeForm();
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="dark-content" />
      {loading ? <ActivityIndicator style={{ flex: 1 }} /> :
        !user ? <AuthScreen onLogin={login} onRegister={register} /> :
          <>
            <View style={styles.header}>
              <Text style={styles.title}>Agenda — {user.name}</Text>
              {!formOpen && <Button title="Sair" onPress={logout} />}
            </View>
            {formOpen ?
              <RecordFormScreen record={editing} initialDate={selected}
                onSave={handleSave} onDelete={handleDelete} onCancel={closeForm} /> :
              <CalendarScreen records={records} selected={selected} onSelect={setSelected} onCreate={openCreate} onEdit={openEdit} />}
          </>
      }
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f4f6fa' },
  header: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: 'bold', flex: 1, color: '#172033' },
});
