import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Card, Field, PrimaryButton, ScreenHeader, palette } from "../../components/ui-kit";
import { createOrder, generateOrderCode, getMenus } from "../../services/restaurantService";
import { Menu, OrderItem } from "../../types/restaurant";

type Receipt = {
  kode_pesan: string;
  atasnama: string;
  tanggal: string;
  jam: string;
  items: OrderItem[];
  total: number;
};

export default function PemesananScreen() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [kodePesan, setKodePesan] = useState("");
  const [atasnama, setAtasnama] = useState("");
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [jumlah, setJumlah] = useState("1");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const selectedMenu = menus.find((menu) => menu.id === selectedMenuId) || null;
  const totalBayar = items.reduce((total, item) => total + item.subtotal, 0);

  const filteredMenus = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return menus;
    }

    return menus.filter((menu) =>
      [menu.kode_menu, menu.nama_menu, menu.kategori].join(" ").toLowerCase().includes(keyword)
    );
  }, [menus, search]);

  const prepareData = useCallback(async () => {
    try {
      setLoading(true);
      const [menuData, code] = await Promise.all([getMenus(), generateOrderCode()]);
      setMenus(menuData);
      setKodePesan(code);
    } catch (error) {
      console.log("Gagal menyiapkan data pemesanan:", error);
      Alert.alert("Error", "Gagal mengambil data pemesanan.");
      setKodePesan("PE001");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    prepareData();
  }, [prepareData]);

  function tambahAtauUpdateItem() {
    if (!atasnama.trim()) {
      Alert.alert("Peringatan", "Atas nama wajib diisi terlebih dahulu.");
      return;
    }

    if (!selectedMenu) {
      Alert.alert("Peringatan", "Silakan pilih menu makanan/minuman.");
      return;
    }

    const jumlahNumber = Number(jumlah);

    if (!Number.isFinite(jumlahNumber) || jumlahNumber <= 0) {
      Alert.alert("Peringatan", "Jumlah pesanan harus berupa angka lebih dari 0.");
      return;
    }

    setItems((currentItems) => {
      const existingIndex = currentItems.findIndex(
        (item) => item.kode_menu === selectedMenu.kode_menu
      );
      const nextItems = [...currentItems];
      const existing = nextItems[existingIndex];
      const nextJumlah = (existing?.jumlah || 0) + jumlahNumber;

      const nextItem: OrderItem = {
        kode_menu: selectedMenu.kode_menu,
        nama_menu: selectedMenu.nama_menu,
        kategori: selectedMenu.kategori,
        harga: selectedMenu.harga,
        jumlah: nextJumlah,
        subtotal: selectedMenu.harga * nextJumlah,
      };

      if (existingIndex >= 0) {
        nextItems[existingIndex] = nextItem;
        return nextItems;
      }

      return [...currentItems, nextItem];
    });

    setSelectedMenuId(null);
    setJumlah("1");
    setSearch("");
  }

  function ubahJumlah(index: number, delta: number) {
    setItems((currentItems) =>
      currentItems
        .map((item, itemIndex) => {
          if (itemIndex !== index) {
            return item;
          }

          const nextJumlah = item.jumlah + delta;
          return {
            ...item,
            jumlah: nextJumlah,
            subtotal: item.harga * nextJumlah,
          };
        })
        .filter((item) => item.jumlah > 0)
    );
  }

  function hapusItem(index: number) {
    setItems((currentItems) => currentItems.filter((_, itemIndex) => itemIndex !== index));
  }

  async function pembayaran() {
    if (!kodePesan.trim() || !atasnama.trim()) {
      Alert.alert("Peringatan", "Kode pesan dan atas nama wajib diisi.");
      return;
    }

    if (items.length === 0) {
      Alert.alert("Peringatan", "Belum ada menu yang dimasukkan ke pesanan.");
      return;
    }

    try {
      setSaving(true);
      await createOrder({
        kode_pesan: kodePesan,
        atasnama,
        items,
        total: totalBayar,
      });

      const now = new Date();
      setReceipt({
        kode_pesan: kodePesan,
        atasnama,
        tanggal: now.toLocaleDateString("id-ID"),
        jam: now.toLocaleTimeString("id-ID"),
        items: [...items],
        total: totalBayar,
      });
      Alert.alert("Berhasil", "Transaksi berhasil disimpan.");
      resetTransaksi();
    } catch (error) {
      console.log("Gagal menyimpan pembayaran:", error);
      Alert.alert("Error", "Gagal menyimpan pembayaran ke Firebase.");
    } finally {
      setSaving(false);
    }
  }

  async function resetTransaksi() {
    setAtasnama("");
    setSelectedMenuId(null);
    setJumlah("1");
    setSearch("");
    setItems([]);
    setKodePesan(await generateOrderCode());
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title="Pemesanan"
          subtitle="Buat satu transaksi berisi beberapa item, lalu simpan sebagai satu dokumen pesanan."
        />

        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Form Pemesanan</Text>
          <Field editable={false} placeholder="Kode Pesan" value={kodePesan} />
          <Field placeholder="Atas Nama" value={atasnama} onChangeText={setAtasnama} />
          <View style={styles.searchWrap}>
            <MaterialCommunityIcons name="magnify" color={palette.muted} size={20} />
            <Field
              placeholder="Cravings? Search here..."
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>

          {loading ? (
            <ActivityIndicator color={palette.primary} style={styles.loader} />
          ) : (
            <View style={styles.menuGrid}>
              {filteredMenus.length === 0 ? (
                <Text style={styles.emptyText}>Menu tidak ditemukan.</Text>
              ) : (
                filteredMenus.map((menu) => (
                  <TouchableOpacity
                    key={menu.id}
                    onPress={() => setSelectedMenuId(menu.id)}
                    style={[
                      styles.menuOption,
                      selectedMenuId === menu.id && styles.menuOptionActive,
                    ]}
                  >
                    <View style={styles.menuThumbWrap}>
                      {menu.image_thumb_url || menu.image_url ? (
                        <Image
                          source={{ uri: menu.image_thumb_url || menu.image_url }}
                          style={styles.menuThumb}
                          contentFit="cover"
                          transition={250}
                        />
                      ) : (
                        <MaterialCommunityIcons name="image-outline" color={palette.gold} size={24} />
                      )}
                    </View>
                    <View style={styles.menuCopy}>
                      <Text style={styles.menuTitle}>{menu.nama_menu}</Text>
                      <Text style={styles.menuMeta}>
                        {menu.kode_menu} - {menu.kategori}
                      </Text>
                      <Text style={styles.menuPrice}>
                        Rp {menu.harga.toLocaleString("id-ID")}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          )}

          <View style={styles.selectedBox}>
            <View style={styles.selectedInfo}>
              <Text style={styles.selectedLabel}>Dipilih</Text>
              <Text style={styles.selectedText}>
                {selectedMenu ? selectedMenu.nama_menu : "Belum ada menu dipilih"}
              </Text>
            </View>
            <Field
              keyboardType="numeric"
              placeholder="Jumlah"
              value={jumlah}
              onChangeText={setJumlah}
              style={styles.qtyInput}
            />
          </View>

          <PrimaryButton title="Tambah ke Pesanan" onPress={tambahAtauUpdateItem} />
        </Card>

        <View style={styles.sectionHeader}>
          <Text style={styles.listTitle}>Ringkasan Pesanan</Text>
          <Text style={styles.countText}>{items.length} item</Text>
        </View>

        {items.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>Belum ada menu yang dimasukkan.</Text>
          </Card>
        ) : (
          items.map((item, index) => (
            <Card key={item.kode_menu} style={styles.orderCard}>
              <View style={styles.cardTop}>
                <View style={styles.orderThumbWrap}>
                  {menus.find((menu) => menu.kode_menu === item.kode_menu)?.image_thumb_url ||
                  menus.find((menu) => menu.kode_menu === item.kode_menu)?.image_url ? (
                    <Image
                      source={{
                        uri:
                          menus.find((menu) => menu.kode_menu === item.kode_menu)?.image_thumb_url ||
                          menus.find((menu) => menu.kode_menu === item.kode_menu)?.image_url,
                      }}
                      style={styles.orderThumb}
                      contentFit="cover"
                    />
                  ) : (
                    <MaterialCommunityIcons name="food-variant" color={palette.gold} size={24} />
                  )}
                </View>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.nama_menu}</Text>
                  <Text style={styles.itemMeta}>
                    {item.jumlah} x Rp {item.harga.toLocaleString("id-ID")}
                  </Text>
                </View>
                <Text style={styles.subtotal}>
                  Rp {item.subtotal.toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={styles.actions}>
                <PrimaryButton title="-" variant="ghost" onPress={() => ubahJumlah(index, -1)} style={styles.smallButton} />
                <Text style={styles.qtyValue}>{item.jumlah}</Text>
                <PrimaryButton title="+" variant="ghost" onPress={() => ubahJumlah(index, 1)} style={styles.smallButton} />
                <PrimaryButton title="Hapus" variant="danger" onPress={() => hapusItem(index)} style={styles.deleteButton} />
              </View>
            </Card>
          ))
        )}

        <Card style={styles.totalBox}>
          <Text style={styles.totalLabel}>Total Bayar</Text>
          <Text style={styles.totalText}>Rp {totalBayar.toLocaleString("id-ID")}</Text>
        </Card>

        <PrimaryButton
          disabled={saving}
          title={saving ? "Menyimpan..." : "Pembayaran / Simpan Struk"}
          variant="success"
          onPress={pembayaran}
          style={styles.payButton}
        />

        {receipt && <ReceiptPreview receipt={receipt} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ReceiptPreview({ receipt }: { receipt: Receipt }) {
  const serviceFee = 0;
  const subtotal = receipt.items.reduce((total, item) => total + item.subtotal, 0);

  return (
    <View style={styles.receiptShell}>
      <View style={styles.receiptNotchRow}>
        <View style={styles.receiptNotch} />
        <View style={styles.receiptNotch} />
      </View>

      <View style={styles.receiptHeader}>
        <View style={styles.receiptLogo}>
          <MaterialCommunityIcons name="silverware-fork-knife" color={palette.onPrimary} size={24} />
        </View>
        <Text style={styles.receiptBrand}>restoQi</Text>
        <Text style={styles.receiptSub}>Payment Receipt</Text>
      </View>

      <View style={styles.receiptMetaGrid}>
        <View style={styles.receiptMetaBox}>
          <Text style={styles.receiptMetaLabel}>Kode</Text>
          <Text style={styles.receiptMetaValue}>{receipt.kode_pesan}</Text>
        </View>
        <View style={styles.receiptMetaBox}>
          <Text style={styles.receiptMetaLabel}>Nama</Text>
          <Text style={styles.receiptMetaValue}>{receipt.atasnama}</Text>
        </View>
      </View>

      <View style={styles.receiptDateRow}>
        <Text style={styles.receiptMuted}>{receipt.tanggal}</Text>
        <Text style={styles.receiptMuted}>{receipt.jam}</Text>
      </View>

      <View style={styles.divider} />

      {receipt.items.map((item, index) => (
        <View key={`${item.kode_menu}-${index}`} style={styles.receiptItem}>
          <View style={styles.receiptItemIndex}>
            <Text style={styles.receiptItemIndexText}>{index + 1}</Text>
          </View>
          <View style={styles.receiptItemCopy}>
            <Text style={styles.receiptItemName}>{item.nama_menu}</Text>
            <Text style={styles.receiptItemDetail}>
              {item.jumlah} x Rp {item.harga.toLocaleString("id-ID")}
            </Text>
          </View>
          <Text style={styles.receiptItemTotal}>
            Rp {item.subtotal.toLocaleString("id-ID")}
          </Text>
        </View>
      ))}

      <View style={styles.dividerDashed} />

      <View style={styles.receiptSummaryRow}>
        <Text style={styles.receiptMuted}>Subtotal</Text>
        <Text style={styles.receiptSummaryValue}>Rp {subtotal.toLocaleString("id-ID")}</Text>
      </View>
      <View style={styles.receiptSummaryRow}>
        <Text style={styles.receiptMuted}>Service</Text>
        <Text style={styles.receiptSummaryValue}>Rp {serviceFee.toLocaleString("id-ID")}</Text>
      </View>

      <View style={styles.receiptTotalRow}>
        <View>
          <Text style={styles.receiptTotalLabel}>Total Bayar</Text>
          <Text style={styles.receiptThanks}>Terima kasih atas pesanan Anda.</Text>
        </View>
        <Text style={styles.receiptGrandTotal}>Rp {receipt.total.toLocaleString("id-ID")}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.background,
    flex: 1,
    padding: 20,
  },
  formCard: {
    marginBottom: 22,
  },
  formTitle: {
    color: palette.text,
    fontFamily: "serif",
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 14,
  },
  loader: {
    marginVertical: 18,
  },
  menuGrid: {
    gap: 10,
    marginBottom: 12,
  },
  menuOption: {
    alignItems: "center",
    backgroundColor: palette.surfaceSoft,
    borderColor: palette.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 12,
  },
  menuOptionActive: {
    borderColor: palette.primary,
    borderWidth: 2,
  },
  menuTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: "800",
  },
  menuMeta: {
    color: palette.muted,
    marginTop: 4,
  },
  menuPrice: {
    color: palette.primary,
    fontWeight: "800",
    marginTop: 7,
  },
  searchWrap: {
    alignItems: "center",
    backgroundColor: palette.surfaceSoft,
    borderRadius: 999,
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
    paddingLeft: 16,
  },
  searchInput: {
    backgroundColor: "transparent",
    borderWidth: 0,
    flex: 1,
    marginBottom: 0,
    paddingLeft: 0,
  },
  menuThumbWrap: {
    alignItems: "center",
    backgroundColor: palette.surface,
    borderRadius: 8,
    height: 72,
    justifyContent: "center",
    overflow: "hidden",
    width: 72,
  },
  menuThumb: {
    height: "100%",
    width: "100%",
  },
  menuCopy: {
    flex: 1,
  },
  selectedBox: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  selectedInfo: {
    flex: 1,
  },
  selectedLabel: {
    color: palette.muted,
    fontSize: 12,
  },
  selectedText: {
    color: palette.text,
    fontWeight: "800",
    marginTop: 4,
  },
  qtyInput: {
    marginBottom: 0,
    width: 92,
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  listTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 12,
  },
  countText: {
    color: palette.muted,
    marginBottom: 12,
  },
  emptyText: {
    color: palette.muted,
    textAlign: "center",
  },
  orderCard: {
    marginBottom: 12,
  },
  cardTop: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  orderThumbWrap: {
    alignItems: "center",
    backgroundColor: palette.surfaceSoft,
    borderRadius: 8,
    height: 64,
    justifyContent: "center",
    overflow: "hidden",
    width: 64,
  },
  orderThumb: {
    height: "100%",
    width: "100%",
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: palette.text,
    fontSize: 17,
    fontWeight: "800",
  },
  itemMeta: {
    color: palette.muted,
    marginTop: 5,
  },
  subtotal: {
    color: palette.text,
    fontWeight: "800",
    textAlign: "right",
  },
  actions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  smallButton: {
    minWidth: 44,
    paddingHorizontal: 0,
  },
  qtyValue: {
    color: palette.text,
    fontWeight: "800",
    minWidth: 28,
    textAlign: "center",
  },
  deleteButton: {
    flex: 1,
  },
  totalBox: {
    backgroundColor: "#7c2d12",
    borderColor: "#9a3412",
    marginBottom: 14,
    marginTop: 8,
  },
  totalLabel: {
    color: "#fed7aa",
  },
  totalText: {
    color: palette.text,
    fontSize: 30,
    fontWeight: "800",
    marginTop: 5,
  },
  payButton: {
    marginBottom: 14,
  },
  receiptShell: {
    backgroundColor: "#f6efe7",
    borderRadius: 8,
    marginBottom: 35,
    marginTop: 4,
    overflow: "hidden",
    padding: 18,
  },
  receiptNotchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: -26,
    marginTop: -26,
  },
  receiptNotch: {
    backgroundColor: palette.background,
    borderRadius: 999,
    height: 42,
    width: 42,
  },
  receiptHeader: {
    alignItems: "center",
    paddingTop: 4,
  },
  receiptLogo: {
    alignItems: "center",
    backgroundColor: palette.primary,
    borderRadius: 999,
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  receiptBrand: {
    color: "#2b1a12",
    fontFamily: "serif",
    fontSize: 30,
    fontWeight: "900",
    marginTop: 10,
  },
  receiptSub: {
    color: "#8a5d45",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginTop: 2,
    textTransform: "uppercase",
  },
  receiptMetaGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  receiptMetaBox: {
    backgroundColor: "#eadfd3",
    borderRadius: 8,
    flex: 1,
    padding: 12,
  },
  receiptMetaLabel: {
    color: "#8a5d45",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  receiptMetaValue: {
    color: "#2b1a12",
    fontSize: 16,
    fontWeight: "900",
    marginTop: 5,
  },
  receiptDateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  receiptMuted: {
    color: "#775340",
    fontSize: 13,
    fontWeight: "700",
  },
  divider: {
    backgroundColor: "#d7c6b8",
    height: 1,
    marginVertical: 16,
  },
  dividerDashed: {
    borderColor: "#c6aa98",
    borderStyle: "dashed",
    borderTopWidth: 1,
    marginVertical: 16,
  },
  receiptItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 13,
  },
  receiptItemIndex: {
    alignItems: "center",
    backgroundColor: "#2b1a12",
    borderRadius: 999,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  receiptItemIndexText: {
    color: "#f6efe7",
    fontSize: 12,
    fontWeight: "900",
  },
  receiptItemCopy: {
    flex: 1,
  },
  receiptItemName: {
    color: "#2b1a12",
    fontSize: 15,
    fontWeight: "900",
  },
  receiptItemDetail: {
    color: "#775340",
    fontSize: 12,
    marginTop: 3,
  },
  receiptItemTotal: {
    color: "#2b1a12",
    fontSize: 13,
    fontWeight: "900",
    textAlign: "right",
  },
  receiptSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 9,
  },
  receiptSummaryValue: {
    color: "#2b1a12",
    fontWeight: "900",
  },
  receiptTotalRow: {
    alignItems: "flex-end",
    backgroundColor: "#2b1a12",
    borderRadius: 8,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    marginTop: 10,
    padding: 14,
  },
  receiptTotalLabel: {
    color: "#f2c16d",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  receiptThanks: {
    color: "#e8d6c6",
    fontSize: 12,
    marginTop: 5,
  },
  receiptGrandTotal: {
    color: "#ffffff",
    fontFamily: "serif",
    fontSize: 22,
    fontWeight: "900",
    textAlign: "right",
  },
});
