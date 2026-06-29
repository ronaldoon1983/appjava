import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { Stack, router } from 'expo-router';
import { auth, db } from '../../src/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';

export default function AdminLayout() {
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    const check = async () => {
      const user = auth.currentUser;
      if (!user?.email) {
        router.replace('/login');
        return;
      }
      try {
        const q = query(collection(db, "usuarios"), where("email", "==", user.email.trim().toLowerCase()), limit(1));
        const snap = await getDocs(q);
        if (snap.empty) {
          router.replace('/login');
          return;
        }
        const data = snap.docs[0].data();
        if (data.role !== 'admin' && data.isAdmin !== true) {
          router.replace('/painel');
          return;
        }
      } catch {
        router.replace('/login');
        return;
      }
      setVerificando(false);
    };
    check();
  }, []);

  if (verificando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#121212' } }} />
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: '#121212', justifyContent: 'center', alignItems: 'center' },
});
