import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Stack, router } from 'expo-router';
import { db, auth } from '../../src/firebase';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';

export default function AdminUsuariosScreen() {
  const [carregando, setCarregando] = useState(true);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [processando, setProcessando] = useState<string | null>(null);

  useEffect(() => {
    async function carregar() {
      try {
        const snap = await getDocs(collection(db, "usuarios"));
        const lista: any[] = [];
        snap.forEach(d => lista.push({ id: d.id, ...d.data() }));
        lista.sort((a, b) => (a.nomeCompleto || "").localeCompare(b.nomeCompleto || ""));
        setUsuarios(lista);
      } catch {
        Alert.alert("Erro", "Falha ao carregar usuários.");
      } finally { setCarregando(false); }
    }
    carregar();
  }, []);

  const alternarAdmin = async (id: string, isAdmin: boolean) => {
    setProcessando(id);
    try {
      await updateDoc(doc(db, "usuarios", id), { isAdmin: !isAdmin });
      setUsuarios(prev => prev.map(u => u.id === id ? { ...u, isAdmin: !isAdmin } : u));
      Alert.alert("Sucesso", `Admin ${isAdmin ? "removido" : "concedido"}!`);
    } catch { Alert.alert("Erro", "Falha ao alterar permissão."); }
    finally { setProcessando(null); }
  };

  const resetarSenha = (email: string) => {
    Alert.alert("Redefinir Senha", `Enviar e-mail de redefinição para ${email}?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Enviar",
        onPress: async () => {
          try {
            await sendPasswordResetEmail(auth, email);
            Alert.alert("Sucesso", "E-mail de redefinição enviado!");
          } catch { Alert.alert("Erro", "Falha ao enviar e-mail."); }
        }
      }
    ]);
  };

  if (carregando) return <View style={styles.center}><ActivityIndicator size="large" color="#FFCC00" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />
      <View style={styles.header}>
        <Text style={styles.titulo}>👥 Gerenciar Usuários</Text>
        <Text style={styles.subtitulo}>{usuarios.length} usuário(s) cadastrado(s)</Text>
      </View>
      <ScrollView style={styles.lista}>
        {usuarios.map(item => {
          const nome = item.nomeCompleto || item.nome || "Sem nome";
          const admin = item.role === 'admin' || item.isAdmin === true;
          return (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.nome}>{nome}</Text>
                <View style={[styles.badgeRole, admin && styles.badgeAdmin]}>
                  <Text style={[styles.badgeTxt, admin && styles.badgeTxtAdmin]}>{admin ? 'Admin' : 'Monitor'}</Text>
                </View>
              </View>
              <Text style={styles.email}>{item.email}</Text>
              <View style={styles.acoes}>
                <TouchableOpacity
                  style={[styles.btnAcao, admin && styles.btnAcaoDanger]}
                  onPress={() => alternarAdmin(item.id, admin)}
                  disabled={processando === item.id}
                >
                  {processando === item.id ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <Text style={styles.btnAcaoTxt}>{admin ? 'Remover Admin' : 'Tornar Admin'}</Text>
                  )}
                </TouchableOpacity>
                {item.email && (
                  <TouchableOpacity style={styles.btnReset} onPress={() => resetarSenha(item.email)}>
                    <Text style={styles.btnResetTxt}>🔑 Redefinir Senha</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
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
  subtitulo: { color: '#888', fontSize: 13, marginTop: 4 },
  lista: { flex: 1, paddingHorizontal: 20 },
  card: { backgroundColor: '#1E1E1E', padding: 14, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#2A2A2A' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  nome: { color: '#FFF', fontSize: 15, fontWeight: 'bold', flex: 1 },
  badgeRole: { backgroundColor: '#333', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  badgeAdmin: { backgroundColor: '#FFCC00' },
  badgeTxt: { color: '#FFF', fontSize: 11, fontWeight: 'bold' },
  badgeTxtAdmin: { color: '#121212' },
  email: { color: '#888', fontSize: 13, marginBottom: 10 },
  acoes: { flexDirection: 'row', gap: 8 },
  btnAcao: { backgroundColor: '#1565C0', paddingVertical: 7, paddingHorizontal: 14, borderRadius: 6, flex: 1, alignItems: 'center' },
  btnAcaoDanger: { backgroundColor: '#C62828' },
  btnAcaoTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },
  btnReset: { backgroundColor: '#333', paddingVertical: 7, paddingHorizontal: 14, borderRadius: 6, alignItems: 'center' },
  btnResetTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },
  btnVoltar: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  txtVoltar: { color: '#FFF', fontWeight: 'bold' },
});
