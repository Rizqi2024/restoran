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
import { getOrders, parseIndonesianDate } from "../../services/restaurantService";
import { Order, OrderItem, ReportRange } from "../../types/restaurant";

type BestSeller = OrderItem & { totalTerjual: number; totalPendapatan: number };

const rangeOptions: { label: string; value: ReportRange }[] = [
  { label: "Semua", value: "semua" },
  { label: "Hari Ini", value: "hari" },
  { label: "Minggu", value: "minggu" },
  { label: "Bulan", value: "bulan" },
];

export default function LaporanScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [range, setRange] = useState<ReportRange>("semua");
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      setOrders(await getOrders());
    } catch (error) {
      console.log("Gagal mengambil laporan:", error);
      Alert.alert("Error", "Gagal mengambil laporan dari Firebase.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const start = getRangeStart(range, now);

    if (!start) {
      return orders;
    }

    return orders.filter((order) => getOrderTime(order) >= start.getTime());
  }, [orders, range]);

  const reportRows = useMemo(() => {
    return filteredOrders.flatMap((order) =>
      order.items.map((item) => ({
        id: `${order.id}-${item.kode_menu}`,
        kode_pesan: order.kode_pesan,
        atasnama: order.atasnama,
        tanggal: order.tanggal,
        jam: order.jam,
        ...item,
      }))
    );
  }, [filteredOrders]);

  const totalPendapatan = filteredOrders.reduce((total, order) => total + order.total, 0);
  const totalItemTerjual = reportRows.reduce((total, item) => total + item.jumlah, 0);
  const bestSeller = useMemo(() => getBestSeller(reportRows), [reportRows]);
  const maxOrderTotal = Math.max(...filteredOrders.map((order) => order.total), 1);

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadReports} />}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Laporan Keuangan"
          subtitle="Rekap transaksi, filter periode, dan detail menu terjual."
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          <View style={styles.filterRow}>
            {rangeOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                onPress={() => setRange(option.value)}
                style={[styles.filterChip, range === option.value && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, range === option.value && styles.filterTextActive]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <View style={styles.summaryGrid}>
          <SummaryTile
            label="Total Pendapatan"
            value={`Rp ${totalPendapatan.toLocaleString("id-ID")}`}
            tone="primary"
          />
          <SummaryTile label="Transaksi" value={String(filteredOrders.length)} tone="info" />
          <SummaryTile label="Item Terjual" value={String(totalItemTerjual)} tone="success" />
        </View>

        {bestSeller && (
          <Card style={styles.insightCard}>
            <Text style={styles.insightLabel}>Menu Paling Laris</Text>
            <Text style={styles.insightTitle}>{bestSeller.nama_menu}</Text>
            <Text style={styles.insightText}>
              {bestSeller.totalTerjual} item terjual - Rp {bestSeller.totalPendapatan.toLocaleString("id-ID")}
            </Text>
          </Card>
        )}

        {loading && orders.length === 0 ? (
          <ActivityIndicator color={palette.primary} style={styles.loader} />
        ) : (
          <>
            <Text style={styles.listTitle}>Rekap Per Transaksi</Text>
            {filteredOrders.length === 0 ? (
              <Card>
                <Text style={styles.emptyText}>Belum ada transaksi pada periode ini.</Text>
              </Card>
            ) : (
              filteredOrders.map((order) => (
                <Card key={order.id} style={styles.orderCard}>
                  <View style={styles.cardTop}>
                    <View style={styles.orderInfo}>
                      <Text style={styles.orderCode}>{order.kode_pesan}</Text>
                      <Text style={styles.orderName}>{order.atasnama}</Text>
                      <Text style={styles.meta}>
                        {order.tanggal} - {order.jam}
                      </Text>
                    </View>
                    <Text style={styles.orderTotal}>
                      Rp {order.total.toLocaleString("id-ID")}
                    </Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${Math.max((order.total / maxOrderTotal) * 100, 6)}%` }]} />
                  </View>
                  <Text style={styles.meta}>
                    {order.items.reduce((total, item) => total + item.jumlah, 0)} item - {order.status}
                  </Text>
                </Card>
              ))
            )}

            <Text style={styles.listTitle}>Detail Menu Terjual</Text>
            {reportRows.length === 0 ? (
              <Card>
                <Text style={styles.emptyText}>Belum ada detail transaksi.</Text>
              </Card>
            ) : (
              reportRows.map((item) => (
                <Card key={item.id} style={styles.detailCard}>
                  <View style={styles.cardTop}>
                    <View style={styles.orderInfo}>
                      <Text style={styles.itemName}>{item.nama_menu}</Text>
                      <Text style={styles.meta}>
                        {item.kode_pesan} - {item.atasnama} - {item.kategori}
                      </Text>
                    </View>
                    <Text style={styles.orderTotal}>
                      Rp {item.subtotal.toLocaleString("id-ID")}
                    </Text>
                  </View>
                  <Text style={styles.meta}>
                    {item.jumlah} x Rp {item.harga.toLocaleString("id-ID")} - {item.tanggal}
                  </Text>
                </Card>
              ))
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function getRangeStart(range: ReportRange, now: Date) {
  if (range === "semua") {
    return null;
  }

  if (range === "hari") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  if (range === "minggu") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = start.getDay() || 7;
    start.setDate(start.getDate() - day + 1);
    return start;
  }

  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function getOrderTime(order: Order) {
  return order.created_at?.toMillis?.() || parseIndonesianDate(order.tanggal, order.jam);
}

function getBestSeller(rows: (OrderItem & { id: string })[]) {
  const sellerMap = new Map<string, BestSeller>();

  rows.forEach((row) => {
    const existing = sellerMap.get(row.kode_menu);

    if (!existing) {
      sellerMap.set(row.kode_menu, {
        ...row,
        totalTerjual: row.jumlah,
        totalPendapatan: row.subtotal,
      });
      return;
    }

    existing.totalTerjual += row.jumlah;
    existing.totalPendapatan += row.subtotal;
  });

  return Array.from(sellerMap.values()).sort((a, b) => b.totalTerjual - a.totalTerjual)[0];
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.background,
    flex: 1,
    padding: 20,
  },
  filterScroll: {
    marginBottom: 14,
  },
  filterRow: {
    flexDirection: "row",
    gap: 10,
  },
  filterChip: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  filterChipActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  filterText: {
    color: palette.muted,
    fontWeight: "800",
  },
  filterTextActive: {
    color: "#ffffff",
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  insightCard: {
    marginBottom: 22,
  },
  insightLabel: {
    color: palette.muted,
  },
  insightTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: "800",
    marginTop: 5,
  },
  insightText: {
    color: palette.muted,
    marginTop: 6,
  },
  loader: {
    marginTop: 28,
  },
  listTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 12,
    marginTop: 8,
  },
  emptyText: {
    color: palette.muted,
    textAlign: "center",
  },
  orderCard: {
    marginBottom: 12,
  },
  detailCard: {
    marginBottom: 10,
  },
  cardTop: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  orderInfo: {
    flex: 1,
  },
  orderCode: {
    color: palette.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  orderName: {
    color: palette.text,
    fontSize: 18,
    fontWeight: "800",
    marginTop: 3,
  },
  itemName: {
    color: palette.text,
    fontSize: 17,
    fontWeight: "800",
  },
  meta: {
    color: palette.muted,
    lineHeight: 20,
    marginTop: 5,
  },
  orderTotal: {
    color: palette.text,
    fontWeight: "800",
    textAlign: "right",
  },
  barTrack: {
    backgroundColor: "#101827",
    borderRadius: 999,
    height: 8,
    marginTop: 14,
    overflow: "hidden",
  },
  barFill: {
    backgroundColor: palette.primary,
    borderRadius: 999,
    height: 8,
  },
});
