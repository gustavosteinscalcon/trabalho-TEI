export type RecordType = 'Tarefa' | 'Lembrete' | 'Alerta';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordSalt: string;
  createdAt: string;
}

export interface RecordDraft {
  type: RecordType;
  title: string;
  description: string;
  date: string;
  time: string;
  alertEnabled: boolean;
}

export interface AgendaRecord extends RecordDraft {
  id: string;
  ownerId: string;
  notificationId?: string;
}

export interface Database {
  users: UserProfile[];
  records: AgendaRecord[];
}
