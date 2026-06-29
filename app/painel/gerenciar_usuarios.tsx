import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Stack, router } from 'expo-router';
import { db, auth } from '../../src/firebase';
import { collection, getDocs } from 'firebase/firestore';

export default function GerenciarUsuariosScreen() {
  const [carregando, setCarregando] = useState(true);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [souAdmin, setSouAdmin] = useState(false);

  const emailLogado = auth.currentUser?.email || "";

  useEffect(() => {
    async function carregar() {
      try {
        const snap = await getDocs(collection(db, "usuarios"));
        const lista: any[] = [];
        let admin = false;
        snap.forEach((d) => {
          const data = d.data();
          lista.push({ id: d.id, ...data });
          if (data.email?.toLowerCase() === emailLogado.toLowerCase() && (data.role === 'admin' || data.isAdmin === true)) {
            admin = true;
          }
        });
        lista.sort((a, b) => (a.nomeCompleto || "").localeCompare(b.nomeCompleto || ""));
        setUsuarios(lista);
        setSouAdmin(admin);
      } catch {
        Alert.alert("Erro", "Falha ao carregar usuários.");
      } finally { setCarregando(false); }
    }
    carregar();
  }, [emailLogado]);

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
        <Text style={styles.titulo}>Equipe</Text>
        <Text style={styles.subtitulo}>{usuarios.length} membro(s) cadastrado(s)</Text>
      </View>

      <ScrollView style={styles.lista} showsVerticalScrollIndicator={false}>
        {usuarios.map((user) => {
          const ehAdmin = user.role === 'admin' || user.isAdmin === true;
          return (
            <View key={user.id} style={styles.cardUser}>
              <View style={styles.infoRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txtNome}>{user.nomeCompleto || user.nome || "Sem nome"}</Text>
                  <Text style={styles.txtEmail}>{user.email || "Sem e-mail"}</Text>
                </View>
                <View style={[styles.badge, ehAdmin ? styles.badgeAdmin : styles.badgeMonitor]}>
                  <Text style={[styles.txtBadge, ehAdmin && { color: '#121212' }]}>{ehAdmin ? "ADMIN" : "MONITOR"}</Text>
                </View>
              </View>
            </View>
          );
        })}

        {souAdmin && (
          <TouchableOpacity style={styles.btnAdmin} onPress={() => router.push('/admin')}>
            <Text style={styles.txtAdmin}>🔧 Ir para Painel Administrativo</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
          <Text style={styles.txtVoltar}>Voltar ao Menu Principal</Text>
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
  cardUser: { backgroundColor: '#1E1E1E', padding: 16, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#2A2A2A' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  txtNome: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  txtEmail: { color: '#888', fontSize: 13, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  badgeAdmin: { backgroundColor: '#FFCC00' },
  badgeMonitor: { backgroundColor: '#333' },
  txtBadge: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  btnAdmin: { backgroundColor: '#B71C1C', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  txtAdmin: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  btnVoltar: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  txtVoltar: { color: '#FFF', fontWeight: 'bold' },
});
