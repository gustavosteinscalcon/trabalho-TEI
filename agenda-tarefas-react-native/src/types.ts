// Contratos de dados do projeto. TypeScript usa estes tipos para conferir o formato dos objetos durante o desenvolvimento; interfaces não criam objetos nem validam automaticamente dados em execução.

// União de tipos: só permite um dos três textos definidos. export permite importar o tipo em outros arquivos.
export type RecordType = 'Tarefa' | 'Lembrete' | 'Alerta';

// Perfil salvo no AsyncStorage; o hash da senha fica no SecureStore, não neste objeto.
export interface UserProfile {
  // Identificador único: nos perfis identifica a conta; nos registros identifica o compromisso.
  id: string;
  name: string;
  email: string;
  // Valor aleatório usado junto à senha para calcular o hash. Não é a senha nem precisa ser secreto.
  passwordSalt: string;
  // Data e hora de criação da conta no formato ISO.
  createdAt: string;
}

// Dados que o usuário preenche no formulário. Ainda não contém o ID nem o proprietário.
export interface RecordDraft {
  // Tipo escolhido entre tarefa, lembrete e alerta.
  type: RecordType;
  title: string;
  description: string;
  // Data local no formato AAAA-MM-DD.
  date: string;
  // Horário local no formato HH:MM.
  time: string;
  // Preferência do usuário: true solicita uma notificação; não garante que ela tenha sido agendada.
  alertEnabled: boolean;
}

// extends reaproveita todos os campos de RecordDraft e acrescenta os dados necessários ao registro persistido.
export interface AgendaRecord extends RecordDraft {
  // Identificador único: nos perfis identifica a conta; nos registros identifica o compromisso.
  id: string;
  // ID do usuário que possui o registro. Um usuário pode ter vários registros com o mesmo ownerId.
  ownerId: string;
  // O ? torna o campo opcional. Guarda o ID fornecido pelo sistema de notificações para cancelar o alerta depois.
  notificationId?: string;
}

// Estrutura geral do objeto JSON guardado no AsyncStorage.
export interface Database {
  // Array de perfis de todas as contas locais.
  users: UserProfile[];
  // Array de registros de todas as contas; o serviço filtra pelo ownerId para exibir apenas os da conta atual.
  records: AgendaRecord[];
}
