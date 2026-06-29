import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { router, Stack } from 'expo-router';
import { db } from '../../src/firebase';
import { collection, addDoc } from 'firebase/firestore';

export default function CadastroAcolhidoScreen() {
  const [nome, setNome] = useState('');
  const [carregando, setCarregando] = useState(false);

  const salvarAcolhido = async () => {
    if (nome.trim() === '') {
      Alert.alert("Atenção", "Por favor, digite o nome completo do acolhido!");
      return;
    }

    setCarregando(true);

    try {
      const nomeUpper = nome.trim().toUpperCase();
      await addDoc(collection(db, "acolhidos"), {
        nomeCompleto: nomeUpper,
        dataCadastro: new Date().toISOString()
      });

      Alert.alert("Sucesso!", `${nomeUpper} foi cadastrado com sucesso!`);
      setNome('');
    } catch (error) {
      console.error(error);
      Alert.alert("Erro", "Não foi possível salvar o acolhido. Verifique a conexão.");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />

      <View style={styles.content}>
        <Text style={styles.titulo}>Novo Acolhido</Text>
        <Text style={styles.subtitulo}>Insira o nome completo para registrar no sistema da clínica</Text>

        <TextInput
          style={styles.input}
          placeholder="Nome completo do acolhido"
          placeholderTextColor="#666666"
          value={nome}
          onChangeText={setNome}
          autoCapitalize="words"
        />

        <TouchableOpacity
          style={styles.botaoAmarelo}
          onPress={salvarAcolhido}
          disabled={carregando}
          activeOpacity={0.7}
        >
          {carregando ? (
            <ActivityIndicator color="#121212" />
          ) : (
            <Text style={styles.textoBotao}>Salvar Cadastro</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.botaoVoltar} onPress={() => router.back()}>
          <Text style={styles.textoVoltar}>← Voltar ao Menu</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  content: { flex: 1, justifyContent: 'center', padding: 24 },
  titulo: { fontSize: 26, fontWeight: 'bold', color: '#FFCC00', marginBottom: 5, textAlign: 'center' },
  subtitulo: { fontSize: 15, color: '#888888', marginBottom: 35, textAlign: 'center' },
  input: { backgroundColor: '#1E1E1E', color: '#FFFFFF', padding: 16, borderRadius: 8, fontSize: 16, borderWidth: 1, borderColor: '#333333', marginBottom: 20 },
  botaoAmarelo: { backgroundColor: '#FFCC00', paddingVertical: 16, borderRadius: 8, alignItems: 'center', height: 55, justifyContent: 'center', elevation: 3 },
  textoBotao: { color: '#121212', fontSize: 18, fontWeight: 'bold' },
  botaoVoltar: { marginTop: 30, alignItems: 'center' },
  textoVoltar: { color: '#888888', fontSize: 16 },
});
