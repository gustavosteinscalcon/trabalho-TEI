import React from 'react';
import { Button, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AgendaRecord } from '../types';
import { dateToKey, monthLabel, parseLocalDate } from '../utils/date';

interface Props {
  records: AgendaRecord[];
  selected: string;
  onSelect: (date: string) => void;
  onCreate: (date: string) => void;
  onEdit: (record: AgendaRecord) => void;
}

export function CalendarScreen({ records, selected, onSelect, onCreate, onEdit }: Props) {
  const month = parseLocalDate(selected);
  const year = month.getFullYear();
  const m = month.getMonth();
  const offset = new Date(year, m, 1).getDay();
  const total = new Date(year, m + 1, 0).getDate();
  const days = Array.from({ length: offset + total }, (_, i) => i - offset + 1);
  const daily = records.filter(r => r.date === selected);

  function changeMonth(step: number) {
    onSelect(dateToKey(new Date(year, m + step, 1)));
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.header}>
        <Button title="‹" onPress={() => changeMonth(-1)} />
        <Text style={styles.title}>{monthLabel(month)}</Text>
        <Button title="›" onPress={() => changeMonth(1)} />
      </View>
      <View style={styles.grid}>
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, i) =>
          <Text key={'weekday-' + i} style={styles.cell}>{day}</Text>)}
        {days.map(day => {
          if (day < 1) return <View key={day} style={styles.cell} />;
          const key = dateToKey(new Date(year, m, day));
          const hasRecord = records.some(r => r.date === key);
          return (
            <Pressable key={day} onPress={() => onSelect(key)}
              style={[styles.cell, key === selected && styles.selected]}>
              <Text style={{ color: '#172033', fontWeight: hasRecord ? 'bold' : 'normal' }}>
                {day}{hasRecord ? ' •' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.title}>Registros de {selected.split('-').reverse().join('/')}</Text>
      <Button title="Novo registro" onPress={() => onCreate(selected)} />
      {daily.length === 0 && <Text>Nenhum registro neste dia.</Text>}
      {daily.map(record => (
        <Pressable key={record.id} style={styles.record} onPress={() => onEdit(record)}>
          <Text style={styles.title}>{record.time} — {record.title}</Text>
          <Text>{record.type}{record.alertEnabled ? ' · Notificação habilitada' : ''}</Text>
          {!!record.description && <Text>{record.description}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: 'bold', color: '#172033' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.285%', height: 40, textAlign: 'center', alignItems: 'center', justifyContent: 'center', textAlignVertical: 'center' },
  selected: { backgroundColor: '#c9e1ff', borderRadius: 6 },
  record: { backgroundColor: '#fff', padding: 12, borderRadius: 6, borderWidth: 1, borderColor: '#d5dce5', gap: 4 },
});
