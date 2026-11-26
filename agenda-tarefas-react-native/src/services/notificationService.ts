import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AgendaRecord } from '../types';
import { parseLocalDate } from '../utils/date';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true,
    shouldPlaySound: true, shouldSetBadge: false,
  }),
});

export async function configureNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('agenda-default', {
      name: 'Agenda', importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

export async function cancelRecordNotification(record: AgendaRecord) {
  if (record.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(record.notificationId);
  }
}

export async function scheduleRecordNotification(record: AgendaRecord): Promise<string | undefined> {
  const date = parseLocalDate(record.date, record.time);
  if (!record.alertEnabled || !Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) return;
  const current = await Notifications.getPermissionsAsync();
  const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!permission.granted && permission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) return;
  return Notifications.scheduleNotificationAsync({
    content: { title: record.title, body: record.description || 'Está na hora!', sound: 'default' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE, date,
      ...(Platform.OS === 'android' ? { channelId: 'agenda-default' } : {}),
    },
  });
}
