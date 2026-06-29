import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';
import { router, Stack } from 'expo-router';

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#0B130E" />

      <View style={styles.content}>
        <Text style={styles.iconeCasa}>🏡</Text>
        <Text style={styles.titulo}>Casa Refúgio'''</Text>
        <Text style={styles.unidade}>Unidade Hebrom</Text>
        <Text style={styles.subtitulo}>Sistema de Chamada e Monitoramento</Text>

        <TouchableOpacity
          style={styles.botaoVerde}
          activeOpacity={0.7}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.textoBotao}>Acessar o Sistema</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botaoLink}
          activeOpacity={0.6}
          onPress={() => router.push('/cadastro')}
        >
          <Text style={styles.textoLink}>Criar uma nova conta</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B130E' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  iconeCasa: { fontSize: 60, marginBottom: 20 },
  titulo: { fontSize: 38, fontWeight: 'bold', color: '#70E000', textAlign: 'center' },
  unidade: { fontSize: 22, fontWeight: '600', color: '#FFFFFF', textAlign: 'center', marginTop: 4, letterSpacing: 1 },
  subtitulo: { fontSize: 14, color: '#758A7B', textAlign: 'center', marginTop: 10, marginBottom: 60 },
  botaoVerde: { backgroundColor: '#70E000', paddingVertical: 16, borderRadius: 10, width: '100%', alignItems: 'center', justifyContent: 'center', elevation: 4, marginBottom: 20, height: 56 },
  textoBotao: { color: '#0B130E', fontSize: 18, fontWeight: 'bold' },
  botaoLink: { padding: 10 },
  textoLink: { color: '#FFFFFF', fontSize: 16, textDecorationLine: 'underline' },
});
