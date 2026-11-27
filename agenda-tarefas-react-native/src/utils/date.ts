// Funções auxiliares de datas usadas por App.tsx, CalendarScreen, RecordFormScreen e notificationService. O projeto guarda datas como AAAA-MM-DD e horas como HH:MM, evitando ambiguidades de formato.

// Converte um objeto Date em texto AAAA-MM-DD usando a data local.
export function dateToKey(date: Date): string {
  // getFullYear obtém o ano completo.
  const year = date.getFullYear();
  // getMonth começa em zero (janeiro = 0), por isso soma 1. String converte para texto; padStart completa com zero à esquerda.
  const month = String(date.getMonth() + 1).padStart(2, '0');
  // getDate retorna o dia do mês; padStart garante dois dígitos.
  const day = String(date.getDate()).padStart(2, '0');
  // Template literal: junta ano, mês e dia com hífens.
  return `${year}-${month}-${day}`;
}

// Retorna a data atual formatada. App.tsx usa na inicialização e ao sair da conta.
export function todayKey(): string {
  return dateToKey(new Date());
}

// Faz o inverso: transforma strings de data e horário em objeto Date local. Se não houver horário, assume meia-noite.
export function parseLocalDate(date: string, time = '00:00'): Date {
  // split separa o texto por hífens; map(Number) converte as partes em números; a desestruturação atribui cada uma à sua variável.
  const [year, month, day] = date.split('-').map(Number);
  // Separa o horário pelos dois-pontos e converte horas e minutos em números.
  const [hour, minute] = time.split(':').map(Number);
  // O construtor recebe mês de 0 a 11, portanto subtrai 1; segundos e milissegundos ficam em zero.
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

// Formata uma data por extenso em português. Função auxiliar que permaneceu da versão anterior e não é usada nas telas atuais.
export function formatDateLong(date: string): string {
  return parseLocalDate(date).toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
}

// Valida datas informadas no formulário. Primeiro verifica o formato, depois a existência da data.
export function isValidDateKey(value: string): boolean {
  // Expressão regular exige quatro dígitos, hífen, dois dígitos, hífen e dois dígitos.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // Date pode normalizar datas inexistentes, como 30 de fevereiro, para outro dia.
  const date = parseLocalDate(value);
  // A comparação após reconverter detecta se houve normalização e rejeita a data original inválida.
  return dateToKey(date) === value;
}

// Valida o formato HH:MM e os limites das horas e minutos.
export function isValidTime(value: string): boolean {
  // Exige dois dígitos antes e depois dos dois-pontos.
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  // Separa o horário pelos dois-pontos e converte horas e minutos em números.
  const [hour, minute] = value.split(':').map(Number);
  // Somente horas de 0 a 23 e minutos de 0 a 59 são aceitos.
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

// Cria o título do calendário (ex.: Novembro de 2026), em português.
export function monthLabel(date: Date): string {
  // toLocaleDateString formata o mês por extenso e o ano.
  const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  // Coloca a primeira letra em maiúscula e mantém o restante da string.
  return label.charAt(0).toUpperCase() + label.slice(1);
}
