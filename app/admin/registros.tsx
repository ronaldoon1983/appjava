import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Stack, router } from 'expo-router';
import { db } from '../../src/firebase';
import { collection, getDocs } from 'firebase/firestore';

export default function AdminRegistrosScreen() {
  const [carregando, setCarregando] = useState(true);
  const [registros, setRegistros] = useState<any[]>([]);

  useEffect(() => {
    async function carregar() {
      try {
        const snap = await getDocs(collection(db, "registros_massa"));
        const lista: any[] = [];
        snap.forEach(d => lista.push({ id: d.id, ...d.data() }));
        lista.sort((a, b) => (b.dataHoraISO || "").localeCompare(a.dataHoraISO || ""));
        setRegistros(lista);
      } catch { Alert.alert("Erro", "Falha ao carregar registros."); }
      finally { setCarregando(false); }
    }
    carregar();
  }, []);

  if (carregando) return <View style={styles.center}><ActivityIndicator size="large" color="#FFCC00" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />
      <View style={styles.header}>
        <Text style={styles.titulo}>📊 Histórico de Operações</Text>
        <Text style={styles.subtitulo}>{registros.length} operação(ões) em massa realizada(s)</Text>
      </View>
      <ScrollView style={styles.lista}>
        {registros.length === 0 ? (
          <Text style={styles.vazio}>Nenhuma operação em massa registrada.</Text>
        ) : (
          registros.map((r, i) => {
            const incluidos = r.incluidos || [];
            const excluidos = r.excluidos || [];
            return (
              <View key={r.id || i} style={styles.card}>
                <Text style={styles.cardData}>📅 {r.dataOperacao}</Text>
                <Text style={styles.cardOperador}>👤 {r.operadorEmail}</Text>
                <View style={styles.resumo}>
                  <Text style={styles.resumoItem}>✅ Incluídos: <Text style={{ color: '#4CAF50' }}>{incluidos.length}</Text></Text>
                  <Text style={styles.resumoItem}>🗑️ Excluídos: <Text style={{ color: '#EF5350' }}>{excluidos.length}</Text></Text>
                  <Text style={styles.resumoItem}>📊 {r.totalAntes} → {r.totalDepois}</Text>
                </View>
                {(incluidos.length > 0 || excluidos.length > 0) && (
                  <TouchableOpacity
                    style={styles.btnExpandir}
                    onPress={() => {
                      let msg = '';
                      if (incluidos.length > 0) msg += `✅ INCLUÍDOS:\n${incluidos.join('\n')}\n\n`;
                      if (excluidos.length > 0) msg += `🗑️ EXCLUÍDOS:\n${excluidos.join('\n')}`;
                      Alert.alert(`Operação - ${r.dataOperacao}`, msg);
                    }}
                  >
                    <Text style={styles.btnExpandirTxt}>👁️ Ver Detalhes</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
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
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#FFCC00' },
  subtitulo: { fontSize: 13, color: '#888', marginTop: 4 },
  lista: { flex: 1, paddingHorizontal: 20 },
  vazio: { color: '#666', textAlign: 'center', marginTop: 40, fontSize: 15 },
  card: { backgroundColor: '#1E1E1E', padding: 14, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#2A2A2A' },
  cardData: { color: '#FFCC00', fontSize: 14, fontWeight: 'bold' },
  cardOperador: { color: '#888', fontSize: 12, marginVertical: 4 },
  resumo: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  resumoItem: { color: '#CCC', fontSize: 12 },
  btnExpandir: { backgroundColor: '#333', paddingVertical: 7, borderRadius: 6, alignItems: 'center' },
  btnExpandirTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },
  btnVoltar: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  txtVoltar: { color: '#FFF', fontWeight: 'bold' },
});
