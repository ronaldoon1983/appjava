import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { router, Stack } from 'expo-router';
import { auth } from '../src/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const handleLogin = async () => {
    if (email === '' || senha === '') {
      Alert.alert("Erro", "Preencha todos os campos para entrar!");
      return;
    }

    setCarregando(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), senha);
      router.replace('/painel');
    } catch (error: any) {
      console.error(error);
      let mensagemErro = "E-mail ou senha incorretos.";
      if (error.code === 'auth/invalid-credential') mensagemErro = "Dados incorretos ou usuário não existe.";
      if (error.code === 'auth/invalid-email') mensagemErro = "E-mail inválido.";

      Alert.alert("Erro no Login", mensagemErro);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#0B130E" />

      <View style={styles.content}>
        <Text style={styles.tituloAcentuado}>🏡 Casa Refúgio</Text>
        <Text style={styles.titulo}>Acessar Sistema</Text>
        <Text style={styles.subtitulo}>Unidade Hebrom</Text>

        <TextInput
          style={styles.input}
          placeholder="E-mail de acesso"
          placeholderTextColor="#55645A"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <View style={styles.senhaContainer}>
          <TextInput
            style={styles.inputSenha}
            placeholder="Sua senha"
            placeholderTextColor="#55645A"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry={!mostrarSenha}
            autoCapitalize="none"
          />
          <TouchableOpacity style={styles.olhoBtn} onPress={() => setMostrarSenha(!mostrarSenha)}>
            <Text style={styles.olhoTexto}>{mostrarSenha ? '🙈' : '👁'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.botaoVerde} onPress={handleLogin} disabled={carregando}>
          {carregando ? (
            <ActivityIndicator color="#0B130E" />
          ) : (
            <Text style={styles.textoBotao}>Entrar</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.botaoVoltar} onPress={() => router.back()}>
          <Text style={styles.textoVoltar}>Voltar ao início</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B130E' },
  content: { flex: 1, justifyContent: 'center', padding: 24 },
  tituloAcentuado: { fontSize: 18, fontWeight: '600', color: '#758A7B', textAlign: 'center', marginBottom: 4 },
  titulo: { fontSize: 30, fontWeight: 'bold', color: '#70E000', textAlign: 'center' },
  subtitulo: { fontSize: 14, color: '#FFFFFF', textAlign: 'center', marginBottom: 40, fontWeight: '500', opacity: 0.8 },
  input: { backgroundColor: '#17251C', color: '#FFFFFF', padding: 16, borderRadius: 8, marginBottom: 16, fontSize: 16, borderWidth: 1, borderColor: '#243A2B' },
  botaoVerde: { backgroundColor: '#70E000', paddingVertical: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, height: 55, justifyContent: 'center', elevation: 2 },
  textoBotao: { color: '#0B130E', fontSize: 18, fontWeight: 'bold' },
  senhaContainer: { position: 'relative', marginBottom: 16 },
  inputSenha: { backgroundColor: '#17251C', color: '#FFFFFF', padding: 16, borderRadius: 8, fontSize: 16, borderWidth: 1, borderColor: '#243A2B', paddingRight: 50 },
  olhoBtn: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center', padding: 8 },
  olhoTexto: { fontSize: 20 },
  botaoVoltar: { marginTop: 24, alignItems: 'center' },
  textoVoltar: { color: '#758A7B', fontSize: 16 },
});
