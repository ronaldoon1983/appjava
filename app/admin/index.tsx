import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, StatusBar } from 'react-native';
import { router, Stack } from 'expo-router';
import { db } from '../../src/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { auth } from '../../src/firebase';

type Stat = { label: string; value: number; cor: string };

export default function AdminDashboardScreen() {
  const [stats, setStats] = useState<Stat[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        const [snapAcolhidos, snapUsuarios, snapChamadas] = await Promise.all([
          getDocs(collection(db, "acolhidos")),
          getDocs(collection(db, "usuarios")),
          getDocs(collection(db, "chamadas_presenca")),
        ]);

        const hoje = new Date().toLocaleDateString('pt-BR');
        const chamadasHoje = snapChamadas.docs.filter(d => d.data().dataChamada === hoje).length;

        setStats([
          { label: 'Acolhidos', value: snapAcolhidos.size, cor: '#4CAF50' },
          { label: 'Usuários', value: snapUsuarios.size, cor: '#2196F3' },
          { label: 'Chamadas Hoje', value: chamadasHoje, cor: '#FF9800' },
          { label: 'Total Chamadas', value: snapChamadas.size, cor: '#9C27B0' },
        ]);
      } catch { } finally { setCarregando(false); }
    }
    carregar();
  }, []);

  const cards = [
    { label: '👥 Gerenciar Usuários', rota: '/admin/usuarios', desc: 'Gerenciar monitores, permissões e redefinir senhas' },
    { label: '📋 Chamadas', rota: '/admin/chamadas', desc: 'Visualizar e excluir chamadas de qualquer data' },
    { label: '⚙️ Tipos de Chamada', rota: '/admin/tipos_chamada', desc: 'Cadastrar e excluir tipos de chamada' },
    { label: '📦 Cadastro em Massa', rota: '/admin/cadastro_massa_acolhidos', desc: 'Sincronizar lista completa de acolhidos' },
    { label: '📊 Histórico de Operações', rota: '/admin/registros', desc: 'Registro de operações em massa realizadas' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#0D0D0D" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.titulo}>🔧 Painel Administrativo</Text>
          <Text style={styles.subtitulo}>Bem-vindo, {auth.currentUser?.email}</Text>
        </View>

        {carregando ? (
          <ActivityIndicator color="#FFCC00" style={{ marginVertical: 30 }} />
        ) : (
          <View style={styles.statsRow}>
            {stats.map((s, i) => (
              <View key={i} style={[styles.statCard, { borderColor: s.cor }]}>
                <Text style={[styles.statValue, { color: s.cor }]}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.grid}>
          {cards.map((c, i) => (
            <TouchableOpacity key={i} style={styles.card} activeOpacity={0.7} onPress={() => router.push(c.rota)}>
              <Text style={styles.cardLabel}>{c.label}</Text>
              <Text style={styles.cardDesc}>{c.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
          <Text style={styles.txtVoltar}>← Voltar ao Menu</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0D0D' },
  scroll: { padding: 20 },
  header: { marginTop: 10, marginBottom: 24 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#FFCC00' },
  subtitulo: { fontSize: 13, color: '#888', marginTop: 4 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  statCard: { backgroundColor: '#1A1A1A', padding: 16, borderRadius: 10, borderWidth: 1, minWidth: '47%', flex: 1 },
  statValue: { fontSize: 28, fontWeight: 'bold' },
  statLabel: { color: '#AAA', fontSize: 12, marginTop: 2 },
  grid: { gap: 10 },
  card: { backgroundColor: '#1A1A1A', padding: 18, borderRadius: 12, borderWidth: 1, borderColor: '#2A2A2A' },
  cardLabel: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  cardDesc: { color: '#888', fontSize: 13, lineHeight: 18 },
  btnVoltar: { alignItems: 'center', paddingVertical: 16, marginTop: 20 },
  txtVoltar: { color: '#888', fontSize: 15 },
});
