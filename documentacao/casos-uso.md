# Casos de uso — Agenda de Tarefas

Ator: usuário. Exceto cadastro e login, as operações exigem uma sessão autenticada.

| Caso | Fluxo principal |
| --- | --- |
| UC-01 — Cadastro (RF-01) | Informa nome, e-mail e senha; o sistema valida, cria a conta e inicia a sessão. |
| UC-02 — Login e saída (RF-02) | Informa credenciais; o sistema autentica e abre a agenda. Ao sair, encerra a sessão. |
| UC-03 — Calendário (RF-03) | Seleciona mês e dia; o sistema apresenta os registros da data. |
| UC-04 — Criar (RF-04) | Preenche e salva o formulário; o registro aparece na agenda. |
| UC-05 — Editar ou excluir (RF-05) | Seleciona registro próprio, salva alterações ou confirma exclusão. |
| UC-06 — Notificação (RF-06) | Habilita a notificação; com data futura e permissão, o sistema agenda o alerta. |

Dados inválidos ou falhas geram mensagens de erro. Se o agendamento falhar, o registro permanece salvo.
