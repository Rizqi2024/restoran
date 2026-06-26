import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Card, ScreenHeader, SummaryTile, palette } from "../../components/ui-kit";
import { getMenus, getOrders } from "../../services/restaurantService";
import { Menu, Order } from "../../types/restaurant";

export default function Dashboard() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const [menuData, orderData] = await Promise.all([getMenus(), getOrders()]);
      setMenus(menuData);
      setOrders(orderData);
    } catch (error) {
      console.log("Gagal mengambil ringkasan dashboard:", error);
      Alert.alert("Error", "Gagal mengambil ringkasan dari Firebase.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = useMemo(() => {
    const totalPendapatan = orders.reduce((total, order) => total + order.total, 0);
    const totalItem = orders.reduce(
      (total, order) => total + order.items.reduce((sum, item) => sum + item.jumlah, 0),
      0
    );
    const kategori = new Set(menus.map((menu) => menu.kategori).filter(Boolean)).size;

    return { totalPendapatan, totalItem, kategori };
  }, [menus, orders]);

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadDashboard} />}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Dashboard restoQi"
          subtitle="Ringkasan operasional menu, transaksi, dan pendapatan restoQi."
        />

        {loading && menus.length === 0 && orders.length === 0 ? (
          <ActivityIndicator color={palette.primary} style={styles.loader} />
        ) : (
          <>
            <View style={styles.heroCard}>
              {menus.find((menu) => menu.image_url)?.image_url ? (
                <Image
                  source={{ uri: menus.find((menu) => menu.image_url)?.image_url }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={350}
                />
              ) : (
                <View style={styles.heroFallback} />
              )}
              <View style={styles.heroOverlay} />
              <View style={styles.heroContent}>
                <Text style={styles.heroLabel}>Seasonal Special</Text>
                <Text style={styles.heroTitle}>restoQi Table</Text>
                <Text style={styles.heroText}>
                  Pantau menu, pesanan, dan performa restoQi dari satu layar.
                </Text>
              </View>
            </View>

            <View style={styles.summaryGrid}>
              <SummaryTile label="Total Menu" value={String(menus.length)} tone="info" />
              <SummaryTile label="Kategori" value={String(stats.kategori)} />
              <SummaryTile label="Transaksi" value={String(orders.length)} tone="success" />
              <SummaryTile
                label="Pendapatan"
                value={`Rp ${stats.totalPendapatan.toLocaleString("id-ID")}`}
                tone="primary"
              />
            </View>

            <Card style={styles.statusCard}>
              <Text style={styles.statusLabel}>Status Firebase</Text>
              <Text style={styles.statusTitle}>
                {loading ? "Mengecek koneksi..." : "Terhubung"}
              </Text>
              <Text style={styles.statusText}>
                Data terakhir memuat {menus.length} menu dan {orders.length} transaksi.
              </Text>
            </Card>

            <Text style={styles.sectionTitle}>Akses Cepat</Text>
            <View style={styles.shortcuts}>
              <TouchableShortcut
                icon="food-variant"
                title="Kelola Menu"
                onPress={() => router.push("/menu")}
              />
              <TouchableShortcut
                icon="basket-outline"
                title="Buat Pesanan"
                onPress={() => router.push("/pemesanan")}
              />
              <TouchableShortcut
                icon="receipt-text-outline"
                title="Lihat Laporan"
                onPress={() => router.push("/laporan")}
              />
            </View>

            <Card style={styles.statusCard}>
              <Text style={styles.statusLabel}>Item Terjual</Text>
              <Text style={styles.statusTitle}>{stats.totalItem} item</Text>
              <Text style={styles.statusText}>
                Gunakan tab laporan untuk melihat transaksi terbaru dan menu paling laris.
              </Text>
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function TouchableShortcut({
  icon,
  title,
  onPress,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.shortcutButton} onPress={onPress} activeOpacity={0.86}>
      <MaterialCommunityIcons name={icon} color={palette.gold} size={24} />
      <Text style={styles.shortcutText}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.background,
    flex: 1,
    padding: 20,
  },
  loader: {
    marginTop: 28,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  heroCard: {
    borderRadius: 8,
    height: 330,
    justifyContent: "flex-end",
    marginBottom: 16,
    overflow: "hidden",
  },
  heroFallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: palette.surfaceSoft,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  heroContent: {
    padding: 20,
  },
  heroLabel: {
    color: palette.gold,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  heroTitle: {
    color: palette.text,
    fontFamily: "serif",
    fontSize: 34,
    fontWeight: "800",
    marginTop: 6,
  },
  heroText: {
    color: palette.muted,
    lineHeight: 22,
    marginTop: 8,
  },
  statusCard: {
    marginBottom: 18,
  },
  statusLabel: {
    color: palette.muted,
  },
  statusTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: "800",
    marginTop: 5,
  },
  statusText: {
    color: palette.muted,
    lineHeight: 21,
    marginTop: 6,
  },
  sectionTitle: {
    color: palette.text,
    fontFamily: "serif",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 12,
  },
  shortcuts: {
    gap: 10,
    marginBottom: 18,
  },
  shortcutButton: {
    alignItems: "center",
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 16,
  },
  shortcutText: {
    color: palette.text,
    fontWeight: "900",
  },
});
