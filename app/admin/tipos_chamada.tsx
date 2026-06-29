import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Stack, router } from 'expo-router';
import { db } from '../../src/firebase';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';

export default function AdminTiposChamadaScreen() {
  const [carregando, setCarregando] = useState(true);
  const [tipos, setTipos] = useState<any[]>([]);
  const [novoTipo, setNovoTipo] = useState('');
  const [novosPontos, setNovosPontos] = useState('');
  const [adicionando, setAdicionando] = useState(false);

  useEffect(() => {
    carregar();
  }, []);

  const carregar = async () => {
    try {
      const snap = await getDocs(collection(db, "tipo_chamada"));
      const lista: any[] = [];
      snap.forEach(d => lista.push({ id: d.id, ...d.data() }));
      lista.sort((a, b) => (a.nomeTipo || "").localeCompare(b.nomeTipo || ""));
      setTipos(lista);
    } catch { Alert.alert("Erro", "Falha ao carregar tipos."); }
    finally { setCarregando(false); }
  };

  const adicionar = async () => {
    if (novoTipo.trim() === '') return;
    const pontos = parseInt(novosPontos, 10);
    if (isNaN(pontos) || pontos < 0) {
      Alert.alert("Atenção", "Digite um valor de pontos válido.");
      return;
    }
    setAdicionando(true);
    try {
      await addDoc(collection(db, "tipo_chamada"), {
        nomeTipo: novoTipo.trim().toUpperCase(),
        pontos: pontos,
        dataCriacao: new Date().toISOString()
      });
      setNovoTipo('');
      setNovosPontos('');
      await carregar();
    } catch { Alert.alert("Erro", "Falha ao adicionar."); }
    finally { setAdicionando(false); }
  };

  const excluir = (id: string, nome: string) => {
    Alert.alert("Excluir Tipo", `Excluir "${nome}"?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: async () => {
        try {
          await deleteDoc(doc(db, "tipo_chamada", id));
          setTipos(prev => prev.filter(t => t.id !== id));
        } catch { Alert.alert("Erro", "Falha ao excluir."); }
      }}
    ]);
  };

  if (carregando) return <View style={styles.center}><ActivityIndicator size="large" color="#FFCC00" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />
      <View style={styles.header}>
        <Text style={styles.titulo}>⚙️ Tipos de Chamada</Text>
        <Text style={styles.subtitulo}>{tipos.length} tipo(s) cadastrado(s)</Text>
      </View>
      <ScrollView style={styles.lista}>
        <View style={styles.addLinha}>
          <TextInput
            style={styles.addInput}
            placeholder="Nome do tipo (ex: TRIAGEM)"
            placeholderTextColor="#666"
            value={novoTipo}
            onChangeText={setNovoTipo}
            autoCapitalize="characters"
          />
          <TextInput
            style={styles.pontosInput}
            placeholder="Pts"
            placeholderTextColor="#666"
            value={novosPontos}
            onChangeText={setNovosPontos}
            keyboardType="numeric"
          />
          <TouchableOpacity style={styles.addBtn} onPress={adicionar} disabled={adicionando}>
            {adicionando ? <ActivityIndicator color="#121212" size="small" /> : <Text style={styles.addBtnTxt}>Adicionar</Text>}
          </TouchableOpacity>
        </View>

        {tipos.map(t => (
          <View key={t.id} style={styles.card}>
            <View style={styles.cardInfo}>
              <Text style={styles.nome}>{t.nomeTipo}</Text>
              <Text style={styles.pontos}>{t.pontos ?? 0} pt(s)</Text>
            </View>
            <TouchableOpacity style={styles.btnExcluir} onPress={() => excluir(t.id, t.nomeTipo)}>
              <Text style={styles.btnExcluirTxt}>🗑️</Text>
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
          <Text style={styles.txtVoltar}>← Voltar ao Admin</Text>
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
  addLinha: { flexDirection: 'row', gap: 6, marginBottom: 16 },
  addInput: { flex: 1, backgroundColor: '#1E1E1E', color: '#FFF', padding: 12, borderRadius: 8, fontSize: 14, borderWidth: 1, borderColor: '#333' },
  pontosInput: { width: 60, backgroundColor: '#1E1E1E', color: '#FFF', padding: 12, borderRadius: 8, fontSize: 14, borderWidth: 1, borderColor: '#333', textAlign: 'center' },
  addBtn: { backgroundColor: '#FFCC00', paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  addBtnTxt: { color: '#121212', fontWeight: 'bold', fontSize: 13 },
  card: { backgroundColor: '#1E1E1E', padding: 14, borderRadius: 8, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#2A2A2A' },
  cardInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  nome: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  pontos: { color: '#FFCC00', fontSize: 13, fontWeight: '600' },
  btnExcluir: { backgroundColor: '#C62828', padding: 8, borderRadius: 6 },
  btnExcluirTxt: { color: '#FFF', fontSize: 14 },
  btnVoltar: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  txtVoltar: { color: '#FFF', fontWeight: 'bold' },
});
