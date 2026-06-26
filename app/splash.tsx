import { router } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { palette } from "../components/ui-kit";
export default function Splash() { 
useEffect(() => { 
const timer = setTimeout(() => { 
router.replace("/dashboard"); 
}, 2000); 
return () => clearTimeout(timer); 
}, []); 
return ( 
    <View style={styles.container}> 
      <Text style={styles.eyebrow}>Premium Dining</Text>
      <Text style={styles.title}>restoQi</Text> 
      <Text style={styles.subtitle}>Aplikasi Pemesanan Makanan & Minuman</Text> 
 
      <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: 30 }} /> 
      <Text style={styles.loading}>Memuat aplikasi...</Text> 
    </View> 
  ); 
} 
 
const styles = StyleSheet.create({ 
  container: { 
    flex: 1, 
    backgroundColor: palette.background, 
    justifyContent: "center", 
    alignItems: "center", 
    padding: 24, 
  }, 
  eyebrow: {
    color: palette.gold,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.4,
    marginBottom: 10,
    textTransform: "uppercase",
  },
  title: { 
    color: palette.primary,
    fontFamily: "serif",
    fontSize: 38, 
    fontWeight: "bold", 
  }, 
  subtitle: { 
    color: palette.muted, 
    textAlign: "center", 
    marginTop: 8, 
  }, 
  loading: { 
    color: palette.muted, 
    marginTop: 12, 
  }, 
}); 
