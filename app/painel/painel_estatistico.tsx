import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, StatusBar, Alert } from 'react-native';
import { Stack, router } from 'expo-router';
import { db } from '../../src/firebase';
import { collection, getDocs } from 'firebase/firestore';

export default function PainelEstatisticoScreen() {
  const [carregando, setCarregando] = useState(true);
  const [lista, setLista] = useState<AlunoSemana[]>([]);

  const hoje = new Date();
  const diaSemana = hoje.getDay();
  const segunda = new Date(hoje);
  segunda.setDate(hoje.getDate() + (diaSemana === 0 ? -6 : 1 - diaSemana));
  segunda.setHours(0, 0, 0, 0);
  const sexta = new Date(segunda);
  sexta.setDate(segunda.getDate() + 4);

  const fmt = (d: Date) => d.toLocaleDateString('pt-BR');
  const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];

  useEffect(() => {
    async function carregar() {
      try {
        setCarregando(true);
        const snap = await getDocs(collection(db, "chamadas_presenca"));

        const alunos: Record<string, AlunoSemana> = {};

        snap.forEach((doc) => {
          const reg = doc.data();
          const dataStr = reg.dataChamada;
          if (!dataStr) return;

          const [dia, mes, ano] = dataStr.split('/').map(Number);
          const dataChamada = new Date(ano, mes - 1, dia);
          if (dataChamada < segunda || dataChamada > sexta) return;

          const diaIdx = dataChamada.getDay() - 1;
          if (diaIdx < 0 || diaIdx > 4) return;

          reg.listaPresenca?.forEach((p: any) => {
            const id = p.idAcolhido;
            const nome = p.nome || 'N/I';
            const pts = Number(p.pontosGerados) || 0;

            if (!alunos[id]) {
              alunos[id] = { nome, pontosDia: [0, 0, 0, 0, 0], total: 0 };
            }
            alunos[id].pontosDia[diaIdx] += pts;
            alunos[id].total += pts;
          });
        });

        setLista(Object.values(alunos).sort((a, b) => a.nome.localeCompare(b.nome)));
      } catch (e) {
        console.error(e);
        Alert.alert("Erro", "Falha ao carregar relatório.");
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  const maxTotal = lista.length > 0 ? Math.max(...lista.map(o => o.total), 1) : 1;
  const piores = [...lista].sort((a, b) => a.total - b.total).slice(0, 5);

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
      <ScrollView style={styles.body}>
        <View style={styles.header}>
          <Text style={styles.titulo}>Relatório Semanal</Text>
          <Text style={styles.subtitulo}>Semana de {fmt(segunda)} — {fmt(sexta)}</Text>
        </View>

        {lista.length === 0 ? (
          <Text style={styles.vazio}>Nenhum registro nesta semana.</Text>
        ) : (
          <>
            <View style={styles.rankingBox}>
              <Text style={styles.rankTitulo}>🏆 Ranking</Text>
              {piores.map((a, i) => (
                <View key={i} style={styles.rankLinha}>
                  <Text style={styles.rankNome} numberOfLines={1}>{a.nome}</Text>
                  <View style={styles.rankBarra}>
                    <View style={[styles.rankPreenchimento, { width: `${(a.total / maxTotal) * 100}%` }]} />
                    <Text style={styles.rankPts}>{a.total} pts</Text>
                  </View>
                </View>
              ))}
            </View>

            <Text style={styles.secTitulo}>Detalhamento</Text>
            {lista.map((a, i) => {
              const totalSeg = Math.min(a.total * 6, 780);
              const min = Math.floor(totalSeg / 60);
              const seg = totalSeg % 60;
              return (
                <View key={i} style={styles.card}>
                  <View style={styles.cardTopo}>
                    <Text style={styles.cardNome} numberOfLines={1}>{i + 1}. {a.nome}</Text>
                    <View style={styles.badge}>
                      <Text style={styles.badgeTxt}>{a.total} pts</Text>
                    </View>
                  </View>
                  <View style={styles.dias}>
                    {DIAS.map((d, j) => (
                      <View key={d} style={styles.diaBloco}>
                        <Text style={styles.diaLabel}>{d}</Text>
                        <Text style={styles.diaValor}>{a.pontosDia[j]}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={styles.tempo}>
                    📞 {min}:{seg.toString().padStart(2, '0')} / 13:00 (1pt = 6s)
                  </Text>
                  <View style={styles.barraTempo}>
                    <View style={[styles.barraPreenchimento, { width: `${(totalSeg / 780) * 100}%` }]} />
                  </View>
                </View>
              );
            })}
          </>
        )}

        <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
          <Text style={styles.btnTxt}>Voltar ao Painel</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

interface AlunoSemana {
  nome: string;
  pontosDia: number[];
  total: number;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' },
  body: { flex: 1, paddingHorizontal: 20 },
  header: { paddingVertical: 20 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#FFCC00' },
  subtitulo: { fontSize: 13, color: '#888', marginTop: 4 },
  vazio: { color: '#666', textAlign: 'center', marginTop: 40, fontStyle: 'italic' },
  rankingBox: { backgroundColor: '#1E1E1E', padding: 16, borderRadius: 10, marginBottom: 24, borderWidth: 1, borderColor: '#2A2A2A' },
  rankTitulo: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginBottom: 16 },
  rankLinha: { marginBottom: 12 },
  rankNome: { color: '#AAA', fontSize: 13, marginBottom: 4 },
  rankBarra: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2A2A2A', borderRadius: 4, height: 22, overflow: 'hidden' },
  rankPreenchimento: { backgroundColor: '#FFCC00', height: '100%', borderRadius: 4 },
  rankPts: { position: 'absolute', right: 8, color: '#FFF', fontSize: 11, fontWeight: 'bold' },
  secTitulo: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  card: { backgroundColor: '#1E1E1E', padding: 16, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#2A2A2A' },
  cardTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardNome: { color: '#FFF', fontSize: 15, fontWeight: 'bold', flex: 1 },
  badge: { backgroundColor: '#FFCC00', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
  badgeTxt: { color: '#121212', fontWeight: 'bold', fontSize: 12 },
  dias: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderColor: '#2A2A2A', paddingTop: 12, marginBottom: 12 },
  diaBloco: { alignItems: 'center', flex: 1 },
  diaLabel: { color: '#888', fontSize: 11, marginBottom: 4 },
  diaValor: { color: '#FFCC00', fontSize: 18, fontWeight: 'bold' },
  tempo: { color: '#AAA', fontSize: 12, borderTopWidth: 1, borderColor: '#2A2A2A', paddingTop: 12, marginBottom: 8 },
  barraTempo: { backgroundColor: '#2A2A2A', borderRadius: 4, height: 6, overflow: 'hidden' },
  barraPreenchimento: { backgroundColor: '#4CAF50', height: '100%', borderRadius: 4 },
  btn: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  btnTxt: { color: '#FFF', fontWeight: 'bold' },
});
