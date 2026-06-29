import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Stack, router } from 'expo-router';
import { db } from '../../src/firebase';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';

export default function RemoverAcolhidoScreen() {
  const [carregando, setCarregando] = useState(true);
  const [acolhidos, setAcolhidos] = useState<any[]>([]);

  useEffect(() => {
    async function carregar() {
      try {
        const snapshot = await getDocs(collection(db, "acolhidos"));
        const lista: any[] = [];
        snapshot.forEach((d) => lista.push({ id: d.id, ...d.data() }));
        lista.sort((a, b) => (a.nomeCompleto || "").localeCompare(b.nomeCompleto || ""));
        setAcolhidos(lista);
      } catch (error) {
        Alert.alert("Erro", "Não foi possível carregar a lista.");
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  const confirmarRemocao = (id: string, nome: string) => {
    Alert.alert(
      "Remover Acolhido",
      `Tem certeza que deseja remover "${nome}"? Esta ação não pode ser desfeita.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Remover",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "acolhidos", id));
              setAcolhidos(prev => prev.filter(a => a.id !== id));
              Alert.alert("Sucesso", `${nome} foi removido.`);
            } catch {
              Alert.alert("Erro", "Falha ao remover o acolhido.");
            }
          },
        },
      ]
    );
  };

  if (carregando) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />

      <View style={styles.header}>
        <Text style={styles.titulo}>Remover Acolhido</Text>
        <Text style={styles.subtitulo}>Selecione um acolhido para remover do sistema</Text>
      </View>

      <ScrollView style={styles.lista}>
        {acolhidos.length === 0 ? (
          <Text style={styles.vazio}>Nenhum acolhido cadastrado.</Text>
        ) : (
          acolhidos.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.nome}>{(item.nomeCompleto || "Sem nome").toUpperCase()}</Text>
              <TouchableOpacity
                style={styles.botaoRemover}
                onPress={() => confirmarRemocao(item.id, item.nomeCompleto || "Sem nome")}
              >
                <Text style={styles.txtRemover}>Remover</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
          <Text style={styles.txtVoltar}>Voltar ao Menu</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' },
  header: { padding: 20 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#FFCC00' },
  subtitulo: { fontSize: 13, color: '#888', marginTop: 4 },
  lista: { flex: 1, paddingHorizontal: 20 },
  vazio: { color: '#666', textAlign: 'center', marginTop: 40, fontSize: 15 },
  card: { backgroundColor: '#1E1E1E', padding: 16, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#2A2A2A', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nome: { color: '#FFF', fontSize: 16, fontWeight: 'bold', flex: 1 },
  botaoRemover: { backgroundColor: '#C62828', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 6 },
  txtRemover: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  btnVoltar: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  txtVoltar: { color: '#FFF', fontWeight: 'bold' },
});
