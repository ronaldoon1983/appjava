import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Stack, router } from 'expo-router';
import { db, auth } from '../../src/firebase';
import { collection, getDocs, query, where, deleteDoc, doc, limit } from 'firebase/firestore';

export default function ListaChamadasScreen() {
  const [carregando, setCarregando] = useState(true);
  const [datasDisponiveis, setDatasDisponiveis] = useState<string[]>([]);
  const [chamadasDoDia, setChamadasDoDia] = useState<any[]>([]);
  const [dataSelecionada, setDataSelecionada] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const emailLogado = auth.currentUser?.email || "";

  useEffect(() => {
    async function carregarHistorico() {
      try {
        if (emailLogado) {
          const qUser = query(collection(db, "usuarios"), where("email", "==", emailLogado.trim().toLowerCase()), limit(1));
          const snapUser = await getDocs(qUser);
          if (!snapUser.empty) {
            const dadosUser = snapUser.docs[0].data();
            if (dadosUser.role === 'admin' || dadosUser.isAdmin === true) {
              setIsAdmin(true);
            }
          }
        }

        const snap = await getDocs(collection(db, "chamadas_presenca"));
        const setDatas = new Set<string>();

        snap.forEach((docSnap) => {
          const dados = docSnap.data();
          if (dados.dataChamada && dados.evento) {
            setDatas.add(dados.dataChamada);
          }
        });

        const listaDatas = Array.from(setDatas).sort((a, b) => {
          const [diaA, mesA, anoA] = a.split('/').map(Number);
          const [diaB, mesB, anoB] = b.split('/').map(Number);
          return new Date(anoB, mesB - 1, diaB).getTime() - new Date(anoA, mesA - 1, diaA).getTime();
        });

        setDatasDisponiveis(listaDatas);
      } catch (error) {
        console.error(error);
        Alert.alert("Erro", "Falha ao carregar histórico.");
      } finally {
        setCarregando(false);
      }
    }
    carregarHistorico();
  }, [emailLogado]);

  const selecionarData = async (dataEscolhida: string) => {
    try {
      setCarregando(true);
      setDataSelecionada(dataEscolhida);

      const q = query(
        collection(db, "chamadas_presenca"),
        where("dataChamada", "==", dataEscolhida),
      );
      const snap = await getDocs(q);

      const lista: any[] = [];
      snap.forEach((docSnap) => {
        lista.push({ id: docSnap.id, ...docSnap.data() });
      });

      lista.sort((a, b) => {
        const ordem = ['DESPERTAR','C. DO LIVRO','MATIN.','CAMA (M)','GAVET. (M)','ATIVID. (M)','ALMOÇO','RETORNO','CAMA (T)','GAVET. (T)','ATIVID. (T)','C. TARDE','BANHO','NOT.','JANTAR','DESCAN'];
        return ordem.indexOf(a.evento) - ordem.indexOf(b.evento);
      });

      setChamadasDoDia(lista);
    } catch (e) {
      Alert.alert("Erro", "Não foi possível carregar os dados.");
    } finally {
      setCarregando(false);
    }
  };

  const handleDestravar = (id: string, evento: string) => {
    Alert.alert(
      "Destravar Chamada",
      `Excluir "${evento}"? Isso permite refazer a chamada deste evento.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sim, Excluir",
          style: "destructive",
          onPress: async () => {
            try {
              setCarregando(true);
              await deleteDoc(doc(db, "chamadas_presenca", id));
              setChamadasDoDia(prev => prev.filter(item => item.id !== id));
              Alert.alert("Sucesso", "Registro excluído!");
            } catch (e) {
              Alert.alert("Erro", "Falha ao excluir.");
            } finally {
              setCarregando(false);
            }
          }
        }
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

      {!dataSelecionada ? (
        <View style={{ flex: 1 }}>
          <View style={styles.header}>
            <Text style={styles.titulo}>Histórico de Chamadas</Text>
            <Text style={styles.subtitulo}>Selecione um dia para ver os registros</Text>
          </View>
          <ScrollView style={styles.lista}>
            {datasDisponiveis.length === 0 ? (
              <Text style={styles.vazio}>Nenhum registro encontrado.</Text>
            ) : (
              datasDisponiveis.map((data) => (
                <TouchableOpacity
                  key={data}
                  style={styles.cardData}
                  onPress={() => selecionarData(data)}
                >
                  <Text style={styles.cardDataTxt}>📅 {data}</Text>
                  <Text style={styles.cardDataAbrir}>Abrir ➔</Text>
                </TouchableOpacity>
              ))
            )}
            <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
              <Text style={styles.btnTxt}>Voltar ao Menu</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.header}>
            <Text style={styles.titulo}>Dia: {dataSelecionada}</Text>
            <Text style={styles.subtitulo}>{chamadasDoDia.length} chamadas realizadas</Text>
          </View>
          <ScrollView style={styles.lista}>
            {chamadasDoDia.length === 0 ? (
              <Text style={styles.vazio}>Nenhum registro para este dia.</Text>
            ) : (
              chamadasDoDia.map((chamada) => {
                const lista = chamada.listaPresenca || [];
                const presentes = lista.filter((a: any) => a.statusChamada === 'presente').length;
                const ausentes = lista.filter((a: any) => a.statusChamada === 'ausente').length;
                const menos25 = lista.filter((a: any) => a.statusChamada === '-25').length;
                const j1 = lista.filter((a: any) => a.statusChamada === 'j1').length;
                return (
                  <View key={chamada.id} style={styles.cardChamada}>
                    <View style={styles.linhaInfo}>
                      <Text style={styles.eventoNome}>{chamada.evento}</Text>
                      <View style={styles.badge}>
                        <Text style={styles.badgeTxt}>🔒</Text>
                      </View>
                    </View>
                    <Text style={styles.monitor}>👤 {chamada.monitorResponsavel || "N/I"}</Text>
                    <View style={styles.resumo}>
                      <Text style={styles.resumoItem}>✔ {presentes}</Text>
                      <Text style={styles.resumoItem}>❌ {ausentes}</Text>
                      <Text style={styles.resumoItem}>⚠️ {menos25}</Text>
                      <Text style={styles.resumoItem}>⭐ {j1}</Text>
                    </View>
                    {isAdmin && (
                      <TouchableOpacity
                        style={styles.btnDestravar}
                        onPress={() => handleDestravar(chamada.id, chamada.evento)}
                      >
                        <Text style={styles.btnDestravarTxt}>🗑 Excluir</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            )}
            <TouchableOpacity style={styles.btnFechar} onPress={() => setDataSelecionada(null)}>
              <Text style={styles.btnTxt}>◀ Voltar para Lista de Datas</Text>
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
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#FFCC00' },
  subtitulo: { fontSize: 13, color: '#888', marginTop: 4 },
  lista: { flex: 1, paddingHorizontal: 20 },
  vazio: { color: '#666', textAlign: 'center', marginTop: 40, fontStyle: 'italic', fontSize: 15 },
  cardData: { backgroundColor: '#1E1E1E', padding: 18, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: '#2A2A2A', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardDataTxt: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  cardDataAbrir: { color: '#FFCC00', fontSize: 12 },
  cardChamada: { backgroundColor: '#1E1E1E', padding: 14, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#2A2A2A' },
  linhaInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  eventoNome: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  badge: { backgroundColor: '#2E7D32', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  badgeTxt: { color: '#FFF', fontSize: 11 },
  monitor: { color: '#888', fontSize: 12, marginBottom: 8 },
  resumo: { flexDirection: 'row', gap: 16, backgroundColor: '#121212', padding: 8, borderRadius: 6 },
  resumoItem: { color: '#FFF', fontSize: 13 },
  btnDestravar: { backgroundColor: '#C62828', paddingVertical: 8, borderRadius: 6, alignItems: 'center', marginTop: 8 },
  btnDestravarTxt: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  btnVoltar: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  btnFechar: { backgroundColor: '#1565C0', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20, marginBottom: 40 },
  btnTxt: { color: '#FFF', fontWeight: 'bold' },
});
