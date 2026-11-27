// Constrói o calendário mensal sem biblioteca externa. Recebe os registros da conta e a data selecionada do App.tsx. Quando o usuário muda de data, cria ou edita um registro, chama callbacks do componente pai.

import React from 'react';
import { Button, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AgendaRecord } from '../types';
import { dateToKey, monthLabel, parseLocalDate } from '../utils/date';

// records contém os registros já filtrados por usuário; selected é a data atual; onSelect, onCreate e onEdit são funções fornecidas pelo App.
interface Props {
  records: AgendaRecord[];
  selected: string;
  onSelect: (date: string) => void;
  onCreate: (date: string) => void;
  onEdit: (record: AgendaRecord) => void;
}

// Recebe as props por desestruturação. O estado da data está no App, por isso esta tela não precisa de useState.
export function CalendarScreen({ records, selected, onSelect, onCreate, onEdit }: Props) {
  // Converte a data selecionada em Date para obter o ano e o mês exibidos.
  const month = parseLocalDate(selected);
  const year = month.getFullYear();
  // getMonth retorna o mês começando em zero.
  const m = month.getMonth();
  // Dia da semana do primeiro dia do mês (0 = domingo, 6 = sábado). Indica quantas células vazias devem aparecer antes do dia 1.
  const offset = new Date(year, m, 1).getDay();
  // O dia zero do próximo mês é o último dia do mês atual; getDate obtém sua quantidade de dias, inclusive em ano bissexto.
  const total = new Date(year, m + 1, 0).getDate();
  // Array.from cria offset + total posições. i - offset + 1 gera dias reais e valores <= 0 para espaços vazios. Ex.: offset 2 gera [-1, 0, 1, 2, ...].
  const days = Array.from({ length: offset + total }, (_, i) => i - offset + 1);
  // filter seleciona apenas os registros da data escolhida, para a lista abaixo do calendário.
  const daily = records.filter(r => r.date === selected);

  // step -1 volta um mês; +1 avança. Date ajusta automaticamente as viradas de ano. onSelect atualiza o estado no App e o calendário é renderizado novamente.
  function changeMonth(step: number) {
    onSelect(dateToKey(new Date(year, m + step, 1)));
  }

  // JSX da interface: cabeçalho do mês, grade de dias e lista de registros.
  return (
    <ScrollView contentContainerStyle={styles.page}>
      {/* Cabeçalho com botão anterior, nome do mês formatado por monthLabel e botão seguinte. */}
      <View style={styles.header}>
        <Button title="‹" onPress={() => changeMonth(-1)} />
        <Text style={styles.title}>{monthLabel(month)}</Text>
        <Button title="›" onPress={() => changeMonth(1)} />
      </View>
      {/* A grade usa sete colunas (uma por dia da semana); flexWrap permite quebrar para a próxima linha. */}
      <View style={styles.grid}>
        {/* map gera os títulos dos dias da semana. key é uma identificação usada pelo React para os elementos da lista. */}
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, i) =>
          <Text key={'weekday-' + i} style={styles.cell}>{day}</Text>)}
        {/* map transforma cada posição do array em célula visual. Valores menores que 1 viram células vazias. */}
        {days.map(day => {
          if (day < 1) return <View key={day} style={styles.cell} />;
          // Converte o dia numérico em uma data AAAA-MM-DD para comparar com selected e com os registros.
          const key = dateToKey(new Date(year, m, day));
          // some retorna true se pelo menos um registro estiver naquela data; serve para marcar o dia.
          const hasRecord = records.some(r => r.date === key);
          // Cada dia real é um Pressable (elemento clicável). Ao pressioná-lo, onSelect recebe a data.
          return (
            <Pressable key={day} onPress={() => onSelect(key)}
              style={[styles.cell, key === selected && styles.selected]}>
              {/* Dias com registros ficam em negrito e recebem um ponto. O estilo styles.selected destaca a data escolhida. */}
              <Text style={{ color: '#172033', fontWeight: hasRecord ? 'bold' : 'normal' }}>
                {day}{hasRecord ? ' •' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {/* Inverte as partes da data para exibir DD/MM/AAAA. */}
      <Text style={styles.title}>Registros de {selected.split('-').reverse().join('/')}</Text>
      {/* Chama openCreate do App através de onCreate, passando a data selecionada. */}
      <Button title="Novo registro" onPress={() => onCreate(selected)} />
      {/* Exibe a mensagem quando não há registros; && permite renderizar apenas se a condição for verdadeira. */}
      {daily.length === 0 && <Text>Nenhum registro neste dia.</Text>}
      {/* Cria um cartão clicável para cada registro do dia. onEdit envia o objeto ao App, que abre o formulário preenchido. */}
      {daily.map(record => (
        <Pressable key={record.id} style={styles.record} onPress={() => onEdit(record)}>
          <Text style={styles.title}>{record.time} — {record.title}</Text>
          {/* Mostra o tipo e se a notificação foi habilitada. Isso indica a preferência, não confirma que o agendamento ocorreu. */}
          <Text>{record.type}{record.alertEnabled ? ' · Notificação habilitada' : ''}</Text>
          {/* !! converte a descrição em booleano; só mostra o texto se ele não estiver vazio. */}
          {!!record.description && <Text>{record.description}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

// A largura de aproximadamente 1/7 da grade por célula permite sete colunas. Os demais estilos controlam espaçamento, seleção e apresentação dos registros.
const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: 'bold', color: '#172033' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.285%', height: 40, textAlign: 'center', alignItems: 'center', justifyContent: 'center', textAlignVertical: 'center' },
  selected: { backgroundColor: '#c9e1ff', borderRadius: 6 },
  record: { backgroundColor: '#fff', padding: 12, borderRadius: 6, borderWidth: 1, borderColor: '#d5dce5', gap: 4 },
});
