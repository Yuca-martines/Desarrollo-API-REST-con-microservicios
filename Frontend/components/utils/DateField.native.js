import React from 'react';
import { useState } from 'react';
import {
  Modal,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { bwStyles } from './bwStyles';

function parseDate(value) {
  if (!value) return new Date();
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DateField({ value, onChange }) {
  const pickerValue = parseDate(value);
  const [visible, setVisible] = useState(false);
  const [draftDate, setDraftDate] = useState(pickerValue);

  if (Platform.OS === 'android') {
    return (
      <TouchableOpacity
        style={bwStyles.input}
        onPress={() =>
          DateTimePickerAndroid.open({
            value: pickerValue,
            mode: 'date',
            display: 'calendar',
            maximumDate: new Date(),
            onValueChange: (_event, selectedDate) => onChange(formatDate(selectedDate)),
          })
        }
        accessibilityRole="button"
        accessibilityLabel="Seleccionar fecha de nacimiento"
      >
        <Text style={{ color: value ? '#202124' : '#969BA2', fontSize: 15 }}>
          {value || 'Selecciona una fecha'}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <>
      <TouchableOpacity
        style={bwStyles.input}
        onPress={() => {
          setDraftDate(pickerValue);
          setVisible(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Seleccionar fecha de nacimiento"
      >
        <Text style={{ color: value ? '#202124' : '#969BA2', fontSize: 15 }}>
          {value || 'Selecciona una fecha'}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={bwStyles.modalBackdrop}>
          <View style={[bwStyles.modalSheet, { borderRadius: 20 }]}>
            <View style={bwStyles.modalHeader}>
              <Text style={bwStyles.subtitle}>Fecha de nacimiento</Text>
              <TouchableOpacity
                style={bwStyles.closeButton}
                onPress={() => setVisible(false)}
                accessibilityLabel="Cerrar calendario"
              >
                <Ionicons name="close" size={21} color="#42464D" />
              </TouchableOpacity>
            </View>

            <DateTimePicker
              style={{ alignSelf: 'center' }}
              value={draftDate}
              mode="date"
              display="inline"
              locale="es"
              themeVariant="light"
              accentColor="#25282C"
              maximumDate={new Date()}
              onValueChange={(_event, selectedDate) => setDraftDate(selectedDate)}
            />

            <TouchableOpacity
              style={bwStyles.primaryButton}
              onPress={() => {
                onChange(formatDate(draftDate));
                setVisible(false);
              }}
            >
              <Text style={bwStyles.primaryButtonText}>Usar fecha</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}
