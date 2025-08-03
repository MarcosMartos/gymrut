// app/_layout.tsx
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { ActivityIndicator, View, StyleSheet, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import * as SplashScreen from "expo-splash-screen";

// Importar base de datos
import { initDatabase } from "../src/database/init";

// Prevenir que se oculte automáticamente la splash screen
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [isDbInitialized, setIsDbInitialized] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      await initDatabase();
      setIsDbInitialized(true);
      console.log("Aplicación inicializada correctamente");
    } catch (error) {
      console.error("Error al inicializar la aplicación:", error);
      setInitError("Error al inicializar la base de datos");
      Alert.alert(
        "Error de Inicialización",
        "Hubo un problema al inicializar la aplicación. Por favor, reinicia la app.",
        [{ text: "OK" }]
      );
    } finally {
      // Ocultar splash screen cuando termine la inicialización
      await SplashScreen.hideAsync();
    }
  };

  if (!isDbInitialized) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <StatusBar style="dark" />
      </View>
    );
  }

  if (initError) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color="#FF3B30" />
        <StatusBar style="dark" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F2F2F7",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F2F2F7",
  },
});
