import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Stack, router } from 'expo-router';
import { db } from '../../src/firebase';
import { collection, getDocs, query, where, deleteDoc, doc, orderBy } from 'firebase/firestore';

export default function AdminChamadasScreen() {
  const [carregando, setCarregando] = useState(true);
  const [datas, setDatas] = useState<string[]>([]);
  const [dataSel, setDataSel] = useState<string | null>(null);
  const [chamadas, setChamadas] = useState<any[]>([]);
  const [detalhe, setDetalhe] = useState<any | null>(null);

  useEffect(() => {
    async function carregar() {
      try {
        const snap = await getDocs(collection(db, "chamadas_presenca"));
        const setD = new Set<string>();
        snap.forEach(d => { if (d.data().dataChamada) setD.add(d.data().dataChamada); });
        setDatas(Array.from(setD).sort((a, b) => {
          const [dA, mA, aA] = a.split('/').map(Number);
          const [dB, mB, aB] = b.split('/').map(Number);
          return new Date(aB, mB - 1, dB).getTime() - new Date(aA, mA - 1, dA).getTime();
        }));
      } catch { } finally { setCarregando(false); }
    }
    carregar();
  }, []);

  const selecionarData = async (data: string) => {
    setCarregando(true);
    setDataSel(data);
    setDetalhe(null);
    try {
      const q = query(collection(db, "chamadas_presenca"), where("dataChamada", "==", data));
      const snap = await getDocs(q);
      const lista: any[] = [];
      snap.forEach(d => lista.push({ id: d.id, ...d.data() }));
      const ordem = ['DESPERTAR','C. DO LIVRO','MATIN.','CAMA (M)','GAVET. (M)','ATIVID. (M)','ALMOÇO','RETORNO','CAMA (T)','GAVET. (T)','ATIVID. (T)','C. TARDE','BANHO','NOT.','JANTAR','DESCAN'];
      lista.sort((a, b) => ordem.indexOf(a.evento) - ordem.indexOf(b.evento));
      setChamadas(lista);
    } catch { Alert.alert("Erro", "Falha ao carregar."); }
    finally { setCarregando(false); }
  };

  const excluirChamada = (id: string, evento: string) => {
    Alert.alert("Excluir Chamada", `Excluir "${evento}"?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: async () => {
        try {
          await deleteDoc(doc(db, "chamadas_presenca", id));
          setChamadas(prev => prev.filter(c => c.id !== id));
          Alert.alert("Sucesso", "Chamada excluída!");
        } catch { Alert.alert("Erro", "Falha ao excluir."); }
      }}
    ]);
  };

  const apagarTudoData = () => {
    Alert.alert(
      "Apagar Todas as Chamadas",
      `Tem certeza que deseja APAGAR TODAS as ${chamadas.length} chamada(s) de ${dataSel}?\n\nEssa ação não pode ser desfeita!`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sim, Apagar Tudo",
          style: "destructive",
          onPress: async () => {
            setCarregando(true);
            try {
              const promises = chamadas.map(c => deleteDoc(doc(db, "chamadas_presenca", c.id)));
              await Promise.all(promises);
              setChamadas([]);
              setDataSel(null);
              Alert.alert("Sucesso", `Todas as chamadas de ${dataSel} foram apagadas.`);
            } catch {
              Alert.alert("Erro", "Falha ao apagar.");
            } finally { setCarregando(false); }
          },
        },
      ]
    );
  };

  if (detalhe) {
    const lista = detalhe.listaPresenca || [];
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="light-content" backgroundColor="#121212" />
        <View style={styles.header}>
          <Text style={styles.titulo}>{detalhe.evento}</Text>
          <Text style={styles.subtitulo}>{detalhe.dataChamada} — 👤 {detalhe.monitorResponsavel}</Text>
        </View>
        <ScrollView style={styles.lista}>
          {lista.map((a: any, i: number) => (
            <View key={i} style={styles.itemPresenca}>
              <Text style={styles.presencaNome}>{a.nome}</Text>
              <Text style={styles.presencaStatus}>{a.statusChamada}</Text>
            </View>
          ))}
          <TouchableOpacity style={styles.btnVoltar} onPress={() => setDetalhe(null)}>
            <Text style={styles.txtVoltar}>← Voltar</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (carregando) return <View style={styles.center}><ActivityIndicator size="large" color="#FFCC00" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />
      {!dataSel ? (
        <View style={{ flex: 1 }}>
          <View style={styles.header}>
            <Text style={styles.titulo}>📋 Chamadas</Text>
            <Text style={styles.subtitulo}>{datas.length} dia(s) com registros</Text>
          </View>
          <ScrollView style={styles.lista}>
            {datas.map(d => (
              <TouchableOpacity key={d} style={styles.cardData} onPress={() => selecionarData(d)}>
                <Text style={styles.cardDataTxt}>📅 {d}</Text>
                <Text style={styles.seta}>›</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
              <Text style={styles.txtVoltar}>← Voltar ao Admin</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.header}>
            <Text style={styles.titulo}>📅 {dataSel}</Text>
            <Text style={styles.subtitulo}>{chamadas.length} chamada(s)</Text>
            {chamadas.length > 0 && (
              <TouchableOpacity style={styles.btnApagarTudo} onPress={apagarTudoData}>
                <Text style={styles.btnApagarTudoTxt}>🗑️ Apagar Tudo</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView style={styles.lista}>
            {chamadas.map(c => {
              const lista = c.listaPresenca || [];
              const presentes = lista.filter((a: any) => a.statusChamada === 'presente').length;
              return (
                <View key={c.id} style={styles.cardChamada}>
                  <View style={styles.chamadaHeader}>
                    <Text style={styles.eventoNome}>{c.evento}</Text>
                    <Text style={styles.chamadaCont}>✔ {presentes}/{lista.length}</Text>
                  </View>
                  <Text style={styles.monitor}>👤 {c.monitorResponsavel}</Text>
                  <View style={styles.chamadaAcoes}>
                    <TouchableOpacity style={styles.btnDetalhe} onPress={() => setDetalhe(c)}>
                      <Text style={styles.btnDetalheTxt}>👁️ Detalhes</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.btnExcluir} onPress={() => excluirChamada(c.id, c.evento)}>
                      <Text style={styles.btnExcluirTxt}>🗑️ Excluir</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
            <TouchableOpacity style={styles.btnFechar} onPress={() => setDataSel(null)}>
              <Text style={styles.txtVoltar}>◀ Voltar para Lista de Datas</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}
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
  cardData: { backgroundColor: '#1E1E1E', padding: 16, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#2A2A2A', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardDataTxt: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  seta: { color: '#FFCC00', fontSize: 20 },
  cardChamada: { backgroundColor: '#1E1E1E', padding: 14, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#2A2A2A' },
  chamadaHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  eventoNome: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  chamadaCont: { color: '#4CAF50', fontSize: 13 },
  monitor: { color: '#888', fontSize: 12, marginBottom: 8 },
  chamadaAcoes: { flexDirection: 'row', gap: 8 },
  btnDetalhe: { backgroundColor: '#333', paddingVertical: 7, paddingHorizontal: 14, borderRadius: 6, flex: 1, alignItems: 'center' },
  btnDetalheTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },
  btnExcluir: { backgroundColor: '#C62828', paddingVertical: 7, paddingHorizontal: 14, borderRadius: 6, flex: 1, alignItems: 'center' },
  btnExcluirTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },
  itemPresenca: { backgroundColor: '#1E1E1E', padding: 12, borderRadius: 6, marginBottom: 6, flexDirection: 'row', justifyContent: 'space-between', borderWidth: 1, borderColor: '#2A2A2A' },
  presencaNome: { color: '#FFF', fontSize: 14 },
  presencaStatus: { color: '#AAA', fontSize: 13 },
  btnVoltar: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  btnFechar: { backgroundColor: '#1565C0', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20, marginBottom: 40 },
  txtVoltar: { color: '#FFF', fontWeight: 'bold' },
  btnApagarTudo: { backgroundColor: '#4A0000', padding: 10, borderRadius: 6, borderWidth: 1, borderColor: '#8B0000', marginTop: 8, alignItems: 'center' },
  btnApagarTudoTxt: { color: '#FF6B6B', fontWeight: 'bold', fontSize: 13 },
});
