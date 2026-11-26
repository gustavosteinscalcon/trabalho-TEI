# Arquitetura — Agenda de Tarefas

Aplicativo local em React Native, Expo e TypeScript.

| Parte | Responsabilidade |
| --- | --- |
| App.tsx | Coordena sessão, telas e operações. |
| screens/ | Autenticação, calendário e formulário. |
| services/ | Autenticação, registros, persistência e notificações. |
| types.ts | Estrutura dos dados. |
| utils/date.ts | Manipulação e validação de datas e horários. |

Fluxo: tela → App.tsx → serviço → armazenamento → atualização da tela.

AsyncStorage guarda perfis e registros em JSON. SecureStore guarda a sessão e hashes de senhas. O campo ownerId associa cada registro à conta.

Expo Notifications programa alertas locais mediante permissão, com data futura. A notificação anterior é cancelada ao editar ou excluir.

Não há servidor remoto, sincronização ou compartilhamento entre contas. A autenticação é demonstrativa; os registros não são criptografados.
