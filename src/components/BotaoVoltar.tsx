import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';

interface BotaoVoltarProps {
  label?: string;
}

export default function BotaoVoltar({ label = "Voltar ao Menu" }: BotaoVoltarProps) {
  return (
    <TouchableOpacity style={styles.botao} onPress={() => router.back()}>
      <Text style={styles.texto}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  botao: {
    backgroundColor: '#222',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: '#444',
  },
  texto: {
    color: '#FFF',
    fontWeight: 'bold',
  },
});
