// Gerencia notificações locais (não push de um servidor). App.tsx chama este serviço ao inicializar, salvar, editar ou excluir registros. O sistema operacional é responsável pela entrega, conforme permissões e restrições do aparelho.

// Platform.OS permite distinguir Android e iOS; cada plataforma tem regras diferentes de notificação.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AgendaRecord } from '../types';
import { parseLocalDate } from '../utils/date';

// Configura a apresentação de notificações quando o app está em primeiro plano: banner, lista e som habilitados; contador no ícone desativado.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true,
    shouldPlaySound: true, shouldSetBadge: false,
  }),
});

// Chamada durante a inicialização no App.tsx. No Android, configura um canal para agrupar as notificações da agenda.
export async function configureNotifications() {
  // Só cria o canal no Android. O iOS não usa esse mecanismo.
  if (Platform.OS === 'android') {
    // O canal agenda-default usa importância alta. O usuário e o sistema ainda podem alterar o comportamento de entrega.
    await Notifications.setNotificationChannelAsync('agenda-default', {
      name: 'Agenda', importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

// Usada na edição e exclusão. Se houver ID de notificação, solicita ao sistema o cancelamento do agendamento.
export async function cancelRecordNotification(record: AgendaRecord) {
  // Sem ID não há alerta associado para cancelar. Se a chamada falhar, o erro chega ao chamador.
  if (record.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(record.notificationId);
  }
}

// Tenta programar uma notificação única e retorna seu identificador ou undefined quando não é possível/agendável.
export async function scheduleRecordNotification(record: AgendaRecord): Promise<string | undefined> {
  // Converte as strings de data e hora do registro para um Date no horário local do dispositivo.
  const date = parseLocalDate(record.date, record.time);
  // Sai se alerta estiver desativado, se a data for inválida ou se o horário não estiver no futuro. getTime e Date.now usam milissegundos desde a época Unix.
  if (!record.alertEnabled || !Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) return;
  // Consulta as permissões atuais do sistema operacional.
  const current = await Notifications.getPermissionsAsync();
  // Ternário: se já houver permissão, reutiliza; caso contrário, solicita autorização.
  const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
  // Sem permissão, não agenda. Também considera a autorização provisória do iOS.
  if (!permission.granted && permission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) return;
  // Envia a solicitação de agendamento ao sistema. A Promise retorna um ID que App.tsx grava via setNotificationId.
  return Notifications.scheduleNotificationAsync({
    // Conteúdo do alerta: título, descrição (ou texto padrão se vazia) e som padrão.
    content: { title: record.title, body: record.description || 'Está na hora!', sound: 'default' },
    // Gatilho de data específica: notificação pontual, não recorrente.
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE, date,
      // Spread condicional: acrescenta channelId apenas no Android. No iOS espalha um objeto vazio.
      ...(Platform.OS === 'android' ? { channelId: 'agenda-default' } : {}),
    },
  });
}
