// Componente principal da agenda. Guarda os dados em memória, escolhe qual tela mostrar e chama os serviços. Fluxo: tela -> função do App -> serviço -> armazenamento -> atualização do estado -> nova renderização. O código usa async/await para esperar operações de armazenamento sem bloquear a interface.

// useState guarda informações do componente; useEffect executa a inicialização após a montagem.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Button, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
// Tipos definidos em types.ts: descrevem o formato dos usuários e registros.
import { AgendaRecord, RecordDraft, UserProfile } from './src/types';
// As três telas são componentes filhos. Recebem dados e funções do App por meio de props.
import { AuthScreen } from './src/screens/AuthScreen';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { RecordFormScreen } from './src/screens/RecordFormScreen';
// Serviço de autenticação: verifica credenciais, cria contas e gerencia a sessão local.
import { getCurrentUser, loginUser, logoutUser, registerUser } from './src/services/authService';
// Serviço de registros: consulta, cria, atualiza e exclui tarefas, além de salvar o ID das notificações.
import { getUserRecords, saveRecord, deleteRecord, setNotificationId } from './src/services/recordsService';
// Serviço que conversa com o sistema operacional para agendar e cancelar alertas.
import { configureNotifications, scheduleRecordNotification, cancelRecordNotification } from './src/services/notificationService';
import { todayKey } from './src/utils/date';

// O Expo carrega este componente como raiz da aplicação. Uma alteração de estado solicita nova renderização.
export default function App() {
  // Usuário autenticado; null significa que ainda não há uma sessão carregada.
  const [user, setUser] = useState<UserProfile | null>(null);
  // Lista de registros da conta atual. O array em memória não substitui os dados persistentes.
  const [records, setRecords] = useState<AgendaRecord[]>([]);
  // Enquanto true, mostramos o indicador de carregamento.
  const [loading, setLoading] = useState(true);
  // Controla a navegação: false = calendário, true = formulário.
  const [formOpen, setFormOpen] = useState(false);
  // Se houver um registro aqui, o formulário editará esse objeto; null indica uma criação.
  const [editing, setEditing] = useState<AgendaRecord | null>(null);
  // Data selecionada no calendário. Passar todayKey sem parênteses faz o React chamá-la para inicializar o estado.
  const [selected, setSelected] = useState(todayKey);

  // O array de dependências vazio faz o efeito executar na montagem; em desenvolvimento pode haver uma execução adicional.
  useEffect(() => {
    // Primeiro configura notificações. Mesmo que essa configuração falhe, ainda tenta restaurar a sessão.
    async function initialize() {
      try { await configureNotifications(); }
      catch { Alert.alert('Aviso', 'Não foi possível configurar as notificações.'); }
      try {
        // Busca no SecureStore o ID da sessão e no AsyncStorage o perfil correspondente.
        const current = await getCurrentUser();
        // Se encontrar um perfil, carrega os registros e entra na agenda sem solicitar senha novamente.
        if (current) await authenticate(current);
      } catch { Alert.alert('Erro', 'Não foi possível carregar a agenda.'); }
      // finally executa mesmo se houver erro, evitando deixar a aplicação presa na tela de carregamento.
      finally { setLoading(false); }
    }
    // Inicia a função assíncrona dentro do efeito; void indica que não usamos sua Promise como retorno do efeito.
    void initialize();
  }, []);

  // Recebe um perfil já autenticado. Busca os registros pelo ID e só então atualiza o usuário do estado.
  async function authenticate(profile: UserProfile) {
    setRecords(await getUserRecords(profile.id));
    setUser(profile);
  }

  // Recebe os campos da AuthScreen. loginUser valida a senha e retorna o perfil; authenticate carrega a agenda.
  async function login(email: string, password: string) {
    await authenticate(await loginUser(email, password));
  }

  // registerUser cria o perfil, salva o hash e inicia a sessão; depois authenticate abre a agenda.
  async function register(name: string, email: string, password: string) {
    await authenticate(await registerUser(name, email, password));
  }

  // Remove a sessão persistida e limpa os estados da conta. Não apaga o cadastro nem os registros salvos.
  async function logout() {
    try {
      await logoutUser();
      setUser(null);
      setRecords([]);
      closeForm();
      setSelected(todayKey());
    } catch { Alert.alert('Erro', 'Não foi possível sair.'); }
  }

  // Abre o formulário vazio para a data escolhida; editing = null diferencia a criação da edição.
  function openCreate(date: string) {
    setEditing(null);
    setSelected(date);
    setFormOpen(true);
  }

  // Guarda o registro clicado no calendário. O formulário usa seus valores para preencher os campos.
  function openEdit(record: AgendaRecord) {
    setEditing(record);
    setFormOpen(true);
  }

  // Volta ao calendário e remove a referência ao registro em edição.
  function closeForm() {
    setFormOpen(false);
    setEditing(null);
  }

  // Recebe RecordDraft do formulário. Coordena salvamento, notificações e atualização do calendário.
  async function handleSave(draft: RecordDraft) {
    // Sem usuário autenticado, não há proprietário para o registro; return interrompe a função.
    if (!user) return;
    // editing?.id retorna undefined na criação. O serviço usa esse ID opcional para decidir entre criar e editar. O registro é persistido antes de mexer nas notificações.
    const saved = await saveRecord(user.id, draft, editing?.id);
    try {
      // Na edição, tenta cancelar o alerta antigo antes de programar outro. Se falhar, entra no catch e não continua o agendamento.
      if (editing) await cancelRecordNotification(editing);
      // Limpa o ID antigo no armazenamento, após o cancelamento.
      await setNotificationId(user.id, saved.id, undefined);
      // Tenta agendar um alerta local; retorna undefined se estiver desativado ou não houver condições para agendar.
      const id = await scheduleRecordNotification(saved);
      // Guarda o identificador retornado pelo sistema para permitir cancelamento futuro.
      await setNotificationId(user.id, saved.id, id);
      // Se o usuário pediu alerta mas não há ID, avisa que o registro foi salvo sem confirmação do agendamento.
      if (draft.alertEnabled && !id) Alert.alert('Aviso', 'Registro salvo. Verifique a data e a permissão de notificação.');
    // Uma falha de notificação não desfaz o registro já salvo.
    } catch { Alert.alert('Aviso', 'Registro salvo, mas houve falha ao atualizar a notificação.'); }
    // Reconsulta os registros persistidos para que a interface reflita os dados atuais.
    setRecords(await getUserRecords(user.id));
    // Seleciona a data do registro salvo, permitindo vê-lo ao retornar ao calendário.
    setSelected(saved.date);
    closeForm();
  }

  // Só exclui quando há usuário e registro selecionado. Cancela o alerta antes de remover o registro, para evitar uma notificação de tarefa excluída.
  async function handleDelete() {
    if (!user || !editing) return;
    await cancelRecordNotification(editing);
    // O serviço remove o registro do armazenamento pelo ID e pelo proprietário.
    await deleteRecord(user.id, editing.id);
    // Reconsulta os registros persistidos para que a interface reflita os dados atuais.
    setRecords(await getUserRecords(user.id));
    closeForm();
  }

  // JSX: descreve os componentes visuais. As expressões entre chaves são código JavaScript/TypeScript.
  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="dark-content" />
      {/* Renderização condicional: carregando -> indicador; sem usuário -> AuthScreen; com usuário -> área da agenda. onLogin e onRegister são referências às funções acima. */}
      {loading ? <ActivityIndicator style={{ flex: 1 }} /> :
        !user ? <AuthScreen onLogin={login} onRegister={register} /> :
          <>
            {/* Cabeçalho com nome da conta. O operador && exibe o botão Sair apenas quando o formulário está fechado. */}
            <View style={styles.header}>
              <Text style={styles.title}>Agenda — {user.name}</Text>
              {!formOpen && <Button title="Sair" onPress={logout} />}
            </View>
            {/* O ternário escolhe formulário ou calendário. Props levam dados aos filhos e callbacks permitem que os filhos chamem as funções do App (salvar, excluir, selecionar, criar ou editar). */}
            {formOpen ?
              <RecordFormScreen record={editing} initialDate={selected}
                onSave={handleSave} onDelete={handleDelete} onCancel={closeForm} /> :
              <CalendarScreen records={records} selected={selected} onSelect={setSelected} onCreate={openCreate} onEdit={openEdit} />}
          </>
      }
    </SafeAreaView>
  );
}

// Estilos do React Native: flex ocupa espaço disponível; flexDirection row organiza o cabeçalho horizontalmente; padding define espaçamento interno.
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f4f6fa' },
  header: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: 'bold', flex: 1, color: '#172033' },
});
