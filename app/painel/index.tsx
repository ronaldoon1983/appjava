import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, StatusBar, ScrollView, ActivityIndicator, Image } from 'react-native';
import { router, Stack } from 'expo-router';
import { db, auth } from '../../src/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { versiculoDoDia } from '../../src/versiculos';

export default function MenuPrincipalScreen() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [nomeUsuario, setNomeUsuario] = useState('');

  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const versiculo = versiculoDoDia();

  const botoes = [
    { label: 'Fazer Chamada', icon: '📋', cor: '#FFCC00', corTexto: '#121212', rota: '/painel/config_chamada', destaque: true },
    { label: 'Relatórios', icon: '📊', cor: '#1E1E1E', corTexto: '#FFFFFF', rota: '/painel/relatorios' },
    ...(isAdmin ? [
      { label: 'Histórico / Editar Chamadas', icon: '📋', cor: '#1E1E1E', corTexto: '#FFFFFF', rota: '/painel/lista_chamadas' },
      { label: '🔧 Painel Administrativo', icon: '🔧', cor: '#B71C1C', corTexto: '#FFFFFF', rota: '/admin' },
    ] : []),
  ];

  useEffect(() => {
    const check = async () => {
      const user = auth.currentUser;
      if (!user?.email) return;
      try {
        const q = query(collection(db, "usuarios"), where("email", "==", user.email.trim().toLowerCase()), limit(1));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const data = snap.docs[0].data();
          setNomeUsuario(data.nomeCompleto || data.nome || user.email || '');
          setIsAdmin(data.role === 'admin' || data.isAdmin === true);
        }
      } catch { }
    };
    check();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#0D0D0D" />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerArea}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.saudacao}>Olá, {nomeUsuario || 'carregando...'}</Text>
          {isAdmin !== null && (
            <View style={[styles.badgeRole, isAdmin && styles.badgeAdmin]}>
              <Text style={[styles.badgeTxt, isAdmin && styles.badgeTxtAdmin]}>
                {isAdmin ? 'Administrador' : 'Monitor'}
              </Text>
            </View>
          )}
          <Text style={styles.dataHoje}>{hoje}</Text>
          <Text style={styles.tituloSistema}>Chamada Hebrom</Text>
        </View>

        <View style={styles.versiculoCard}>
          <Text style={styles.versiculoTexto}>"{versiculo.texto}"</Text>
          <Text style={styles.versiculoRef}>— {versiculo.ref}</Text>
        </View>

        <View style={styles.menuGrid}>
          {botoes.map((btn, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.botao,
                btn.destaque && styles.botaoDestaque,
              ]}
              activeOpacity={0.7}
              onPress={() => router.push(btn.rota)}
            >
              <View style={styles.botaoConteudo}>
                <Text style={styles.botaoIcone}>{btn.icon}</Text>
                <Text style={[
                  styles.textoBotao,
                  btn.destaque ? styles.textoDestaque : styles.textoNormal,
                ]}>
                  {btn.label}
                </Text>
              </View>
              <Text style={styles.seta}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={styles.botaoSair}
          activeOpacity={0.6}
          onPress={() => router.replace('/login')}
        >
          <Text style={styles.textoSair}>Sair do Sistema</Text>
        </TouchableOpacity>

        <Text style={styles.creditos}>Desenvolvido por Ronaldo Oliveira do Nascimento — v2.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0D0D' },
  scroll: { flexGrow: 1, padding: 20, paddingBottom: 30 },
  headerArea: { marginTop: 20, marginBottom: 16, alignItems: 'center' },
  logo: { width: 100, height: 100, marginBottom: 12 },
  saudacao: { fontSize: 17, color: '#FFF', fontWeight: '600', marginBottom: 3 },
  dataHoje: { fontSize: 13, color: '#888', marginBottom: 8 },
  tituloSistema: { fontSize: 26, fontWeight: 'bold', color: '#FFCC00', letterSpacing: 1 },
  versiculoCard: {
    backgroundColor: '#1A1A1A',
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    marginBottom: 20,
  },
  versiculoTexto: { color: '#CCC', fontSize: 14, fontStyle: 'italic', lineHeight: 20, textAlign: 'center' },
  versiculoRef: { color: '#FFCC00', fontSize: 12, marginTop: 6, textAlign: 'center', fontWeight: '600' },
  menuGrid: { gap: 10 },
  botao: {
    backgroundColor: '#1A1A1A',
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  botaoDestaque: {
    backgroundColor: '#FFCC00',
    borderColor: '#FFCC00',
  },
  botaoConteudo: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  botaoIcone: { fontSize: 20 },
  textoBotao: { fontSize: 15, fontWeight: '600' },
  textoDestaque: { color: '#121212' },
  textoNormal: { color: '#FFFFFF' },
  seta: { fontSize: 22, color: '#555' },
  botaoSair: { alignItems: 'center', paddingVertical: 16, marginTop: 20 },
  textoSair: { color: '#FF4444', fontSize: 15, fontWeight: '600' },
  creditos: { color: '#555', fontSize: 12, textAlign: 'center', marginTop: 20, marginBottom: 10 },
  badgeRole: {
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    marginBottom: 6,
  },
  badgeAdmin: {
    backgroundColor: '#B71C1C',
    borderColor: '#B71C1C',
  },
  badgeTxt: { color: '#888', fontSize: 11, fontWeight: '600' },
  badgeTxtAdmin: { color: '#FFF' },
});
