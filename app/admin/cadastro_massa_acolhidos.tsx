import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Stack, router } from 'expo-router';
import { db, auth } from '../../src/firebase';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';

type Etapa = 'entrada' | 'comparacao' | 'resultado';

export default function CadastroMassaAcolhidosAdminScreen() {
  const [etapa, setEtapa] = useState<Etapa>('entrada');
  const [textoLista, setTextoLista] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [incluir, setIncluir] = useState<string[]>([]);
  const [excluir, setExcluir] = useState<{ id: string; nome: string }[]>([]);
  const [totalAntes, setTotalAntes] = useState(0);
  const [registroId, setRegistroId] = useState<string | null>(null);

  const emailLogado = auth.currentUser?.email || "";

  const compararListas = async () => {
    const nomesNovos = textoLista
      .split('\n')
      .map(n => n.trim().toUpperCase())
      .filter(n => n.length > 0);

    if (nomesNovos.length === 0) {
      Alert.alert("Atenção", "Cole a lista de nomes primeiro!");
      return;
    }

    setCarregando(true);
    try {
      const snapshot = await getDocs(collection(db, "acolhidos"));
      const existentes: { id: string; nome: string }[] = [];
      snapshot.forEach(d => existentes.push({ id: d.id, nome: (d.data().nomeCompleto || "").toUpperCase() }));

      const nomesExistentesSet = new Set(existentes.map(e => e.nome));
      const nomesNovosSet = new Set(nomesNovos);

      const aIncluir = nomesNovos.filter(n => !nomesExistentesSet.has(n)).sort();
      const aExcluir = existentes.filter(e => !nomesNovosSet.has(e.nome));

      setIncluir(aIncluir);
      setExcluir(aExcluir);
      setTotalAntes(existentes.length);
      setEtapa('comparacao');
    } catch (error) {
      Alert.alert("Erro", "Não foi possível carregar a lista atual.");
    } finally {
      setCarregando(false);
    }
  };

  const executar = async () => {
    setProcessando(true);
    try {
      for (const nome of incluir) {
        await addDoc(collection(db, "acolhidos"), {
          nomeCompleto: nome,
          dataCadastro: new Date().toISOString(),
        });
      }

      for (const item of excluir) {
        await deleteDoc(doc(db, "acolhidos", item.id));
      }

      const docRef = await addDoc(collection(db, "registros_massa"), {
        dataOperacao: new Date().toLocaleDateString('pt-BR'),
        dataHoraISO: new Date().toISOString(),
        operadorEmail: emailLogado,
        incluidos: incluir,
        excluidos: excluir.map(e => e.nome),
        totalAntes: totalAntes,
        totalDepois: totalAntes + incluir.length - excluir.length,
      });

      setRegistroId(docRef.id);
      setEtapa('resultado');
    } catch (error) {
      Alert.alert("Erro", "Falha ao processar a operação.");
    } finally {
      setProcessando(false);
    }
  };

  if (etapa === 'comparacao') {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="light-content" backgroundColor="#121212" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.titulo}>📋 Comparação de Listas</Text>
          <Text style={styles.subtitulo}>Revise as alterações antes de confirmar</Text>

          <View style={styles.cardResumo}>
            <Text style={styles.resumoTexto}>Total atual: <Text style={styles.resumoValor}>{totalAntes}</Text></Text>
            <Text style={styles.resumoTexto}>A incluir: <Text style={[styles.resumoValor, { color: '#4CAF50' }]}>{incluir.length}</Text></Text>
            <Text style={styles.resumoTexto}>A excluir: <Text style={[styles.resumoValor, { color: '#EF5350' }]}>{excluir.length}</Text></Text>
            <Text style={styles.resumoTexto}>Total final: <Text style={styles.resumoValor}>{totalAntes + incluir.length - excluir.length}</Text></Text>
          </View>

          {incluir.length > 0 && (
            <View style={styles.secao}>
              <Text style={styles.secaoTitulo}>✅ Incluir ({incluir.length})</Text>
              {incluir.map((n, i) => (
                <Text key={i} style={styles.itemIncluir}>{n}</Text>
              ))}
            </View>
          )}

          {excluir.length > 0 && (
            <View style={styles.secao}>
              <Text style={styles.secaoTitulo}>🗑️ Excluir ({excluir.length})</Text>
              {excluir.map((item, i) => (
                <Text key={i} style={styles.itemExcluir}>{item.nome}</Text>
              ))}
            </View>
          )}

          {incluir.length === 0 && excluir.length === 0 && (
            <Text style={styles.vazio}>Nenhuma diferença encontrada. As listas são idênticas.</Text>
          )}

          <View style={styles.botoesAcao}>
            <TouchableOpacity
              style={[styles.btnConfirmar, (incluir.length === 0 && excluir.length === 0) && { opacity: 0.4 }]}
              onPress={executar}
              disabled={processando || (incluir.length === 0 && excluir.length === 0)}
            >
              {processando ? (
                <ActivityIndicator color="#121212" />
              ) : (
                <Text style={styles.txtConfirmar}>Confirmar e Aplicar</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnVoltar} onPress={() => setEtapa('entrada')} disabled={processando}>
              <Text style={styles.txtVoltar}>Voltar e Editar Lista</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (etapa === 'resultado') {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="light-content" backgroundColor="#121212" />
        <View style={styles.centerContent}>
          <Text style={styles.iconeResultado}>✅</Text>
          <Text style={styles.titulo}>Operação Concluída</Text>

          <View style={styles.cardResumo}>
            <Text style={styles.resumoTexto}>Incluídos: <Text style={[styles.resumoValor, { color: '#4CAF50' }]}>{incluir.length}</Text></Text>
            <Text style={styles.resumoTexto}>Excluídos: <Text style={[styles.resumoValor, { color: '#EF5350' }]}>{excluir.length}</Text></Text>
            <Text style={styles.resumoTexto}>Acolhidos antes: <Text style={styles.resumoValor}>{totalAntes}</Text></Text>
            <Text style={styles.resumoTexto}>Acolhidos agora: <Text style={styles.resumoValor}>{totalAntes + incluir.length - excluir.length}</Text></Text>
          </View>

          <Text style={styles.registroInfo}>Registro salvo em "registros_massa"</Text>

          <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
            <Text style={styles.txtVoltar}>Voltar ao Painel Admin</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />

      <View style={styles.header}>
        <Text style={styles.titulo}>📋 Cadastro em Massa</Text>
        <Text style={styles.subtitulo}>Cole a lista completa de acolhidos (um por linha) para sincronizar</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <TextInput
          style={styles.textArea}
          placeholder={"MARIA DA SILVA\nJOAO SANTOS\nANA BEATRIZ"}
          placeholderTextColor="#444"
          multiline
          value={textoLista}
          onChangeText={setTextoLista}
          autoCapitalize="characters"
        />
        <Text style={styles.contador}>{textoLista.split('\n').filter(n => n.trim()).length} nome(s) na lista</Text>

        <TouchableOpacity
          style={[styles.btnComparar, textoLista.trim() === '' && { opacity: 0.4 }]}
          onPress={compararListas}
          disabled={carregando || textoLista.trim() === ''}
        >
          {carregando ? (
            <ActivityIndicator color="#121212" />
          ) : (
            <Text style={styles.txtComparar}>Comparar Listas</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
          <Text style={styles.txtVoltar}>← Voltar ao Painel Admin</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  scroll: { padding: 20, flexGrow: 1 },
  header: { padding: 20, paddingBottom: 0 },
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#FFCC00', marginBottom: 6 },
  subtitulo: { fontSize: 13, color: '#888', marginBottom: 20, lineHeight: 18 },
  textArea: {
    backgroundColor: '#1E1E1E',
    color: '#FFF',
    padding: 16,
    borderRadius: 8,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#333',
    minHeight: 250,
    textAlignVertical: 'top',
    lineHeight: 22,
  },
  contador: { color: '#666', fontSize: 12, marginTop: 8, marginBottom: 20 },
  btnComparar: { backgroundColor: '#FFCC00', padding: 16, borderRadius: 8, alignItems: 'center', height: 55, justifyContent: 'center' },
  txtComparar: { color: '#121212', fontSize: 17, fontWeight: 'bold' },
  btnVoltar: { marginTop: 20, alignItems: 'center', paddingVertical: 12 },
  txtVoltar: { color: '#888', fontSize: 15 },

  cardResumo: { backgroundColor: '#1E1E1E', padding: 16, borderRadius: 8, marginBottom: 20, gap: 6, borderWidth: 1, borderColor: '#2A2A2A' },
  resumoTexto: { color: '#CCC', fontSize: 14 },
  resumoValor: { color: '#FFCC00', fontWeight: 'bold', fontSize: 15 },

  secao: { marginBottom: 20 },
  secaoTitulo: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  itemIncluir: { color: '#A5D6A7', fontSize: 14, paddingVertical: 3, paddingLeft: 12 },
  itemExcluir: { color: '#EF9A9A', fontSize: 14, paddingVertical: 3, paddingLeft: 12 },

  vazio: { color: '#666', textAlign: 'center', fontSize: 15, marginVertical: 30 },

  botoesAcao: { marginTop: 10, gap: 10 },
  btnConfirmar: { backgroundColor: '#FFCC00', padding: 16, borderRadius: 8, alignItems: 'center', height: 55, justifyContent: 'center' },
  txtConfirmar: { color: '#121212', fontSize: 17, fontWeight: 'bold' },

  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  iconeResultado: { fontSize: 48, marginBottom: 16 },
  registroInfo: { color: '#666', fontSize: 12, marginVertical: 20 },
});
