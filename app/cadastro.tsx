import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, ScrollView, StatusBar } from 'react-native';
import { router, Stack } from 'expo-router';
import { auth, db } from '../src/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';

export default function CadastroScreen() {
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const aplicarMascaraCPF = (texto: string) => {
    const apenasNumeros = texto.replace(/\D/g, '');
    let cpfFormatado = apenasNumeros;

    if (apenasNumeros.length <= 11) {
      cpfFormatado = apenasNumeros
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    }
    setCpf(cpfFormatado);
  };

  const handleCadastro = async () => {
    if (!nomeCompleto.trim() || !cpf.trim() || !email.trim() || !senha.trim()) {
      Alert.alert("Erro", "Por favor, preencha todos os campos obrigatórios!");
      return;
    }

    const emailFormatado = email.trim().toLowerCase();
    const cpfLimpo = cpf.replace(/\D/g, '');

    if (cpfLimpo.length !== 11) {
      Alert.alert("Erro", "O CPF digitado deve conter 11 números.");
      return;
    }

    setCarregando(true);

    try {
      const qCpfCheck = query(collection(db, "usuarios"), where("cpf", "==", cpfLimpo));
      const snapshotCpf = await getDocs(qCpfCheck);

      if (!snapshotCpf.empty) {
        Alert.alert("Erro de Cadastro", "Este CPF já está registrado por outro operador.");
        setCarregando(false);
        return;
      }

      await createUserWithEmailAndPassword(auth, emailFormatado, senha);

      await addDoc(collection(db, "usuarios"), {
        nomeCompleto: nomeCompleto.trim(),
        email: emailFormatado,
        cpf: cpfLimpo,
        dataCadastro: new Date().toISOString(),
        ativo: true
      });

      Alert.alert("Sucesso!", "Sua conta de operador foi criada de forma completa!");
      router.replace('/login');
    } catch (error: any) {
      console.error(error);
      let mensagemErro = "Não foi possível criar a conta.";

      if (error.code === 'auth/email-already-in-use') mensagemErro = "Este e-mail já está em uso por outro usuário!";
      if (error.code === 'auth/weak-password') mensagemErro = "A senha deve ter pelo menos 6 dígitos!";
      if (error.code === 'auth/invalid-email') mensagemErro = "Formato de e-mail inválido!";

      Alert.alert("Erro no Cadastro", mensagemErro);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#0B130E" />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.tituloAcentuado}>🏡 Casa Refúgio</Text>
        <Text style={styles.titulo}>Criar Conta</Text>
        <Text style={styles.subtitulo}>Unidade Hebrom</Text>

        <Text style={styles.label}>Nome Completo</Text>
        <TextInput
          style={styles.input}
          placeholder="Digite seu nome completo"
          placeholderTextColor="#55645A"
          value={nomeCompleto}
          onChangeText={setNomeCompleto}
          autoCapitalize="words"
          editable={!carregando}
        />

        <Text style={styles.label}>CPF</Text>
        <TextInput
          style={styles.input}
          placeholder="000.000.000-00"
          placeholderTextColor="#55645A"
          value={cpf}
          onChangeText={aplicarMascaraCPF}
          keyboardType="numeric"
          maxLength={14}
          editable={!carregando}
        />

        <Text style={styles.label}>E-mail (Será seu Login)</Text>
        <TextInput
          style={styles.input}
          placeholder="exemplo@email.com"
          placeholderTextColor="#55645A"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!carregando}
        />

        <Text style={styles.label}>Senha de Acesso</Text>
        <View style={styles.senhaContainer}>
          <TextInput
            style={styles.inputSenha}
            placeholder="Mínimo 6 dígitos"
            placeholderTextColor="#55645A"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry={!mostrarSenha}
            autoCapitalize="none"
            editable={!carregando}
          />
          <TouchableOpacity style={styles.olhoBtn} onPress={() => setMostrarSenha(!mostrarSenha)}>
            <Text style={styles.olhoTexto}>{mostrarSenha ? '🙈' : '👁'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.botaoVerde} onPress={handleCadastro} disabled={carregando}>
          {carregando ? (
            <ActivityIndicator color="#0B130E" />
          ) : (
            <Text style={styles.textoBotao}>Finalizar Cadastro</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.botaoVoltar} onPress={() => router.back()} disabled={carregando}>
          <Text style={styles.textoVoltar}>Cancelar e Voltar</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B130E' },
  scrollContent: { padding: 24, justifyContent: 'center' },
  tituloAcentuado: { fontSize: 16, fontWeight: '600', color: '#758A7B', textAlign: 'center', marginBottom: 2 },
  titulo: { fontSize: 30, fontWeight: 'bold', color: '#70E000', textAlign: 'center' },
  subtitulo: { fontSize: 14, color: '#FFFFFF', textAlign: 'center', marginBottom: 30, fontWeight: '500', opacity: 0.8 },
  label: { color: '#758A7B', fontSize: 14, fontWeight: '600', marginBottom: 6, marginLeft: 2 },
  input: { backgroundColor: '#17251C', color: '#FFFFFF', padding: 15, borderRadius: 8, marginBottom: 16, fontSize: 16, borderWidth: 1, borderColor: '#243A2B' },
  botaoVerde: { backgroundColor: '#70E000', paddingVertical: 16, borderRadius: 8, alignItems: 'center', marginTop: 15, height: 55, justifyContent: 'center', elevation: 2 },
  textoBotao: { color: '#0B130E', fontSize: 17, fontWeight: 'bold' },
  senhaContainer: { position: 'relative', marginBottom: 16 },
  inputSenha: { backgroundColor: '#17251C', color: '#FFFFFF', padding: 15, borderRadius: 8, fontSize: 16, borderWidth: 1, borderColor: '#243A2B', paddingRight: 50 },
  olhoBtn: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center', padding: 8 },
  olhoTexto: { fontSize: 20 },
  botaoVoltar: { marginTop: 24, alignItems: 'center', paddingVertical: 5 },
  textoVoltar: { color: '#758A7B', fontSize: 16 },
});
