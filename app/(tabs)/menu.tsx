import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Card, Field, PrimaryButton, ScreenHeader, palette } from "../../components/ui-kit";
import {
  deleteMenu,
  getMenus,
  isKodeMenuDuplicate,
  saveMenu,
  updateMenuPhoto,
} from "../../services/restaurantService";
import { fetchFoodPhotoFromUnsplash } from "../../services/unsplashService";
import { Menu } from "../../types/restaurant";

const categoryFilters = ["Semua", "Makanan", "Minuman", "Dessert", "Best Seller"];

export default function MenuScreen() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [kodeMenu, setKodeMenu] = useState("");
  const [namaMenu, setNamaMenu] = useState("");
  const [kategori, setKategori] = useState("");
  const [harga, setHarga] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageThumbUrl, setImageThumbUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [imageCredit, setImageCredit] = useState("");
  const [unsplashPhotoId, setUnsplashPhotoId] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("Semua");
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchingPhoto, setFetchingPhoto] = useState(false);
  const [batchGenerating, setBatchGenerating] = useState(false);
  const [photoLoadingId, setPhotoLoadingId] = useState<string | null>(null);

  const loadMenus = useCallback(async () => {
    try {
      setLoading(true);
      setMenus(await getMenus());
    } catch (error) {
      console.log("Gagal mengambil data menu:", error);
      Alert.alert("Error", "Gagal mengambil data menu dari Firebase.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenus();
  }, [loadMenus]);

  const filteredMenus = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return menus.filter((menu) => {
      const matchesKeyword = [menu.kode_menu, menu.nama_menu, menu.kategori, menu.keterangan]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
      const matchesFilter =
        activeFilter === "Semua" ||
        menu.kategori.toLowerCase().includes(activeFilter.toLowerCase()) ||
        (activeFilter === "Best Seller" && menu.harga >= 25000);

      return matchesKeyword && matchesFilter;
    });
  }, [menus, search, activeFilter]);

  const featuredMenu = filteredMenus.find((menu) => menu.image_url) || filteredMenus[0];
  const missingPhotoCount = menus.filter((menu) => !menu.image_url && !menu.image_thumb_url).length;
  const photoCoverage = menus.length === 0 ? 0 : Math.round(((menus.length - missingPhotoCount) / menus.length) * 100);

  function resetForm() {
    setKodeMenu("");
    setNamaMenu("");
    setKategori("");
    setHarga("");
    setKeterangan("");
    setImageUrl("");
    setImageThumbUrl("");
    setImageAlt("");
    setImageCredit("");
    setUnsplashPhotoId("");
    setEditId(null);
  }

  async function ambilFotoUnsplash() {
    const query = [namaMenu, kategori, keterangan].filter(Boolean).join(" ") || "fine dining food";

    try {
      setFetchingPhoto(true);
      const photo = await fetchFoodPhotoFromUnsplash(query);
      setImageUrl(photo.image_url);
      setImageThumbUrl(photo.image_thumb_url);
      setImageAlt(photo.image_alt);
      setImageCredit(photo.image_credit);
      setUnsplashPhotoId(photo.unsplash_photo_id);
    } catch (error) {
      console.log("Gagal mengambil foto Unsplash:", error);
      Alert.alert("Foto belum tersedia", getErrorMessage(error));
    } finally {
      setFetchingPhoto(false);
    }
  }

  async function simpanMenu() {
    const kodeMenuBersih = kodeMenu.trim().toUpperCase();
    const hargaNumber = Number(harga);

    if (!kodeMenuBersih || !namaMenu.trim() || !kategori.trim() || !harga.trim()) {
      Alert.alert("Peringatan", "Kode, nama menu, kategori, dan harga wajib diisi.");
      return;
    }

    if (!Number.isFinite(hargaNumber) || hargaNumber <= 0) {
      Alert.alert("Peringatan", "Harga harus berupa angka lebih dari 0.");
      return;
    }

    try {
      setSaving(true);

      if (await isKodeMenuDuplicate(kodeMenuBersih, editId)) {
        Alert.alert("Peringatan", `Kode menu ${kodeMenuBersih} sudah digunakan.`);
        return;
      }

      let nextImageUrl = imageUrl;
      let nextThumbUrl = imageThumbUrl;
      let nextImageAlt = imageAlt;
      let nextImageCredit = imageCredit;
      let nextPhotoId = unsplashPhotoId;

      if (!nextImageUrl) {
        try {
          const photo = await fetchFoodPhotoFromUnsplash(`${namaMenu} ${kategori}`);
          nextImageUrl = photo.image_url;
          nextThumbUrl = photo.image_thumb_url;
          nextImageAlt = photo.image_alt;
          nextImageCredit = photo.image_credit;
          nextPhotoId = photo.unsplash_photo_id;
        } catch (error) {
          console.log("Menu disimpan tanpa foto Unsplash:", error);
        }
      }

      await saveMenu(
        {
          kode_menu: kodeMenuBersih,
          nama_menu: namaMenu,
          kategori,
          harga: hargaNumber,
          keterangan,
          image_url: nextImageUrl || undefined,
          image_thumb_url: nextThumbUrl || undefined,
          image_alt: nextImageAlt || undefined,
          image_credit: nextImageCredit || undefined,
          unsplash_photo_id: nextPhotoId || undefined,
        },
        editId
      );

      Alert.alert("Berhasil", editId ? "Data menu diperbarui." : "Data menu ditambahkan.");
      resetForm();
      await loadMenus();
    } catch (error) {
      console.log("Gagal menyimpan data menu:", error);
      Alert.alert("Error", "Gagal menyimpan data menu.");
    } finally {
      setSaving(false);
    }
  }

  function pilihEdit(item: Menu) {
    setEditId(item.id);
    setKodeMenu(item.kode_menu);
    setNamaMenu(item.nama_menu);
    setKategori(item.kategori);
    setHarga(String(item.harga));
    setKeterangan(item.keterangan);
    setImageUrl(item.image_url || "");
    setImageThumbUrl(item.image_thumb_url || "");
    setImageAlt(item.image_alt || "");
    setImageCredit(item.image_credit || "");
    setUnsplashPhotoId(item.unsplash_photo_id || "");
  }

  async function generatePhotoForMenu(item: Menu) {
    try {
      setPhotoLoadingId(item.id);
      const photo = await fetchFoodPhotoFromUnsplash(`${item.nama_menu} ${item.kategori}`);
      await updateMenuPhoto(item.id, photo);
      await loadMenus();
    } catch (error) {
      console.log("Gagal update foto menu:", error);
      Alert.alert("Foto belum tersedia", getErrorMessage(error));
    } finally {
      setPhotoLoadingId(null);
    }
  }

  async function lengkapiFotoKosong() {
    const targets = menus.filter((menu) => !menu.image_url && !menu.image_thumb_url).slice(0, 8);

    if (targets.length === 0) {
      Alert.alert("Foto lengkap", "Semua menu sudah memiliki foto.");
      return;
    }

    try {
      setBatchGenerating(true);

      for (const item of targets) {
        const photo = await fetchFoodPhotoFromUnsplash(`${item.nama_menu} ${item.kategori}`);
        await updateMenuPhoto(item.id, photo);
      }

      await loadMenus();
      Alert.alert("Berhasil", `${targets.length} foto menu berhasil dilengkapi.`);
    } catch (error) {
      console.log("Gagal melengkapi foto kosong:", error);
      Alert.alert("Sebagian foto belum terisi", getErrorMessage(error));
      await loadMenus();
    } finally {
      setBatchGenerating(false);
    }
  }

  function konfirmasiHapus(item: Menu) {
    Alert.alert("Konfirmasi", `Hapus menu ${item.nama_menu}?`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteMenu(item.id);
            if (editId === item.id) {
              resetForm();
            }
            await loadMenus();
            Alert.alert("Berhasil", "Data menu dihapus.");
          } catch (error) {
            console.log("Gagal menghapus data menu:", error);
            Alert.alert("Error", "Gagal menghapus data menu.");
          }
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadMenus} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <MaterialCommunityIcons name="silverware-fork-knife" color={palette.primary} size={24} />
            <Text style={styles.brandText}>restoQi</Text>
          </View>
          <MaterialCommunityIcons name="magnify" color={palette.primary} size={24} />
        </View>

        {featuredMenu && (
          <View style={styles.hero}>
            {featuredMenu.image_url ? (
              <Image
                source={{ uri: featuredMenu.image_url }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                transition={350}
              />
            ) : (
              <View style={styles.heroFallback} />
            )}
            <View style={styles.heroOverlay} />
            <View style={styles.heroContent}>
              <Text style={styles.heroLabel}>Chef Choice</Text>
              <Text style={styles.heroTitle}>{featuredMenu.nama_menu}</Text>
              <Text style={styles.heroDescription} numberOfLines={2}>
                {featuredMenu.keterangan || `${featuredMenu.kategori} pilihan dapur hari ini.`}
              </Text>
              <View style={styles.heroFooter}>
                <Text style={styles.heroPrice}>
                  Rp {featuredMenu.harga.toLocaleString("id-ID")}
                </Text>
                <TouchableOpacity style={styles.heroAction} onPress={() => pilihEdit(featuredMenu)}>
                  <MaterialCommunityIcons name="pencil" color={palette.onPrimary} size={22} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        <View style={styles.stickySearch}>
          <View style={styles.searchWrap}>
            <MaterialCommunityIcons name="magnify" color={palette.muted} size={20} />
            <Field
              placeholder="Cari menu favorit..."
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filterRow}>
              {categoryFilters.map((filter) => (
                <TouchableOpacity
                  key={filter}
                  onPress={() => setActiveFilter(filter)}
                  style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}
                >
                  <Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>
                    {filter}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        <ScreenHeader
          title="Menu Studio"
          subtitle="Kelola katalog menu bergambar. Foto dari Unsplash disimpan ke Firebase agar visual menu stabil."
        />

        <Card style={styles.unsplashPanel}>
          <View style={styles.unsplashTop}>
            <View style={styles.unsplashIcon}>
              <MaterialCommunityIcons name="camera-iris" color={palette.onPrimary} size={24} />
            </View>
            <View style={styles.unsplashCopy}>
              <Text style={styles.unsplashTitle}>Unsplash Photo Sync</Text>
              <Text style={styles.unsplashText}>
                {photoCoverage}% katalog sudah memiliki foto. {missingPhotoCount} menu masih kosong.
              </Text>
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${photoCoverage}%` }]} />
          </View>
          <PrimaryButton
            disabled={batchGenerating || missingPhotoCount === 0}
            title={
              batchGenerating
                ? "Mengisi Foto..."
                : missingPhotoCount === 0
                ? "Semua Foto Lengkap"
                : "Lengkapi Foto Kosong"
            }
            variant="success"
            onPress={lengkapiFotoKosong}
            style={styles.syncButton}
          />
        </Card>

        <Card style={styles.formCard}>
          <View style={styles.formHeader}>
            <View>
              <Text style={styles.formTitle}>{editId ? "Edit Menu" : "Tambah Menu"}</Text>
              <Text style={styles.formSubtitle}>Kode, detail, harga, dan foto hero menu.</Text>
            </View>
            <TouchableOpacity style={styles.iconButton} onPress={resetForm}>
              <MaterialCommunityIcons name="plus" color={palette.onPrimary} size={22} />
            </TouchableOpacity>
          </View>

          {(imageUrl || imageThumbUrl) && (
            <View style={styles.previewWrap}>
              <Image
                source={{ uri: imageUrl || imageThumbUrl }}
                style={styles.previewImage}
                contentFit="cover"
                transition={250}
              />
              {!!imageCredit && <Text style={styles.creditText}>{imageCredit}</Text>}
            </View>
          )}

          <Field placeholder="Kode Menu, contoh: M001" value={kodeMenu} onChangeText={setKodeMenu} />
          <Field placeholder="Nama Menu" value={namaMenu} onChangeText={setNamaMenu} />
          <Field placeholder="Kategori, contoh: Makanan / Minuman" value={kategori} onChangeText={setKategori} />
          <Field placeholder="Harga" keyboardType="numeric" value={harga} onChangeText={setHarga} />
          <Field
            multiline
            placeholder="Keterangan"
            style={styles.textArea}
            value={keterangan}
            onChangeText={setKeterangan}
          />

          <View style={styles.formActions}>
            <PrimaryButton
              disabled={fetchingPhoto}
              title={fetchingPhoto ? "Mengambil Foto..." : "Ambil Foto Unsplash"}
              variant="ghost"
              onPress={ambilFotoUnsplash}
              style={styles.flexButton}
            />
            <PrimaryButton
              disabled={saving}
              title={saving ? "Menyimpan..." : editId ? "Update" : "Simpan"}
              onPress={simpanMenu}
              style={styles.flexButton}
            />
          </View>
        </Card>

        <View style={styles.sectionHeader}>
          <Text style={styles.listTitle}>Chef Selection</Text>
          <Text style={styles.countText}>{filteredMenus.length} dari {menus.length}</Text>
        </View>

        {loading && menus.length === 0 ? (
          <ActivityIndicator color={palette.primary} style={styles.loader} />
        ) : filteredMenus.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>Menu tidak ditemukan.</Text>
          </Card>
        ) : (
          <View style={styles.grid}>
            {filteredMenus.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.88}
                onPress={() => pilihEdit(item)}
                style={[styles.foodCard, index === 0 && styles.featuredCard]}
              >
                <View style={[styles.foodImageWrap, index === 0 && styles.featuredImageWrap]}>
                  {item.image_url || item.image_thumb_url ? (
                    <Image
                      source={{ uri: item.image_url || item.image_thumb_url }}
                      style={styles.foodImage}
                      contentFit="cover"
                      transition={250}
                    />
                  ) : (
                    <View style={styles.photoPlaceholder}>
                      <MaterialCommunityIcons name="image-plus" color={palette.gold} size={34} />
                    </View>
                  )}
                  {index === 0 && <Text style={styles.badge}>CHEF CHOICE</Text>}
                </View>
                <View style={styles.foodBody}>
                  <View style={styles.foodHeader}>
                    <Text style={styles.foodTitle} numberOfLines={2}>{item.nama_menu}</Text>
                    <TouchableOpacity
                      style={styles.addCircle}
                      onPress={() => (item.image_url ? pilihEdit(item) : generatePhotoForMenu(item))}
                    >
                      {photoLoadingId === item.id ? (
                        <ActivityIndicator color={palette.onPrimary} size="small" />
                      ) : (
                        <MaterialCommunityIcons
                          name={item.image_url ? "pencil" : "image-plus"}
                          color={palette.onPrimary}
                          size={20}
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.foodMeta} numberOfLines={2}>
                    {item.keterangan || item.kategori}
                  </Text>
                  <View style={styles.foodFooter}>
                    <Text style={styles.price}>Rp {item.harga.toLocaleString("id-ID")}</Text>
                    <Text style={styles.category}>{item.kategori}</Text>
                  </View>
                  {!!item.image_credit && <Text style={styles.creditSmall}>{item.image_credit}</Text>}
                  <View style={styles.cardActions}>
                    <TouchableOpacity style={styles.ghostAction} onPress={() => pilihEdit(item)}>
                      <MaterialCommunityIcons name="pencil-outline" color={palette.gold} size={16} />
                      <Text style={styles.ghostActionText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.ghostAction} onPress={() => konfirmasiHapus(item)}>
                      <MaterialCommunityIcons name="trash-can-outline" color={palette.danger} size={16} />
                      <Text style={[styles.ghostActionText, styles.dangerText]}>Hapus</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Gagal mengambil foto dari Unsplash.";
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.background,
    flex: 1,
    paddingHorizontal: 20,
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 16,
    paddingTop: 22,
  },
  brandRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  brandText: {
    color: palette.primary,
    fontFamily: "serif",
    fontSize: 24,
    fontWeight: "800",
  },
  hero: {
    borderRadius: 8,
    height: 420,
    justifyContent: "flex-end",
    marginBottom: 20,
    overflow: "hidden",
  },
  heroFallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: palette.surfaceSoft,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  heroContent: {
    padding: 20,
  },
  heroLabel: {
    color: palette.gold,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  heroTitle: {
    color: "#ffffff",
    fontFamily: "serif",
    fontSize: 34,
    fontWeight: "800",
    lineHeight: 38,
  },
  heroDescription: {
    color: palette.muted,
    fontSize: 16,
    lineHeight: 23,
    marginTop: 10,
  },
  heroFooter: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },
  heroPrice: {
    color: palette.primary,
    fontFamily: "serif",
    fontSize: 26,
    fontWeight: "800",
  },
  heroAction: {
    alignItems: "center",
    backgroundColor: palette.primary,
    borderRadius: 999,
    height: 54,
    justifyContent: "center",
    width: 54,
  },
  stickySearch: {
    gap: 12,
    marginBottom: 10,
  },
  searchWrap: {
    alignItems: "center",
    backgroundColor: palette.surfaceSoft,
    borderRadius: 999,
    flexDirection: "row",
    gap: 8,
    paddingLeft: 16,
  },
  searchInput: {
    backgroundColor: "transparent",
    borderWidth: 0,
    flex: 1,
    marginBottom: 0,
    paddingLeft: 0,
  },
  filterRow: {
    flexDirection: "row",
    gap: 10,
  },
  filterChip: {
    alignItems: "center",
    backgroundColor: palette.surfaceHigh,
    borderRadius: 999,
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  filterChipActive: {
    backgroundColor: palette.goldDark,
  },
  filterText: {
    color: palette.muted,
    fontWeight: "800",
  },
  filterTextActive: {
    color: palette.onPrimary,
  },
  formCard: {
    marginBottom: 24,
  },
  unsplashPanel: {
    marginBottom: 16,
  },
  unsplashTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  unsplashIcon: {
    alignItems: "center",
    backgroundColor: palette.primary,
    borderRadius: 999,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  unsplashCopy: {
    flex: 1,
  },
  unsplashTitle: {
    color: palette.text,
    fontSize: 17,
    fontWeight: "900",
  },
  unsplashText: {
    color: palette.muted,
    lineHeight: 20,
    marginTop: 4,
  },
  progressTrack: {
    backgroundColor: palette.surfaceSoft,
    borderRadius: 999,
    height: 8,
    marginTop: 14,
    overflow: "hidden",
  },
  progressFill: {
    backgroundColor: palette.gold,
    borderRadius: 999,
    height: 8,
  },
  syncButton: {
    marginTop: 14,
  },
  formHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  formTitle: {
    color: palette.text,
    fontFamily: "serif",
    fontSize: 24,
    fontWeight: "800",
  },
  formSubtitle: {
    color: palette.muted,
    marginTop: 4,
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: palette.primary,
    borderRadius: 999,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  previewWrap: {
    borderRadius: 8,
    marginBottom: 14,
    overflow: "hidden",
  },
  previewImage: {
    height: 170,
    width: "100%",
  },
  creditText: {
    backgroundColor: "rgba(19,19,19,0.85)",
    bottom: 0,
    color: palette.muted,
    fontSize: 11,
    left: 0,
    padding: 7,
    position: "absolute",
    right: 0,
  },
  textArea: {
    borderRadius: 8,
    height: 84,
    textAlignVertical: "top",
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
  },
  flexButton: {
    flex: 1,
  },
  sectionHeader: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  listTitle: {
    color: palette.primary,
    fontFamily: "serif",
    fontSize: 26,
    fontWeight: "800",
  },
  countText: {
    color: palette.muted,
    fontWeight: "800",
  },
  loader: {
    marginTop: 28,
  },
  emptyText: {
    color: palette.muted,
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    paddingBottom: 36,
  },
  foodCard: {
    backgroundColor: palette.surface,
    borderColor: "rgba(165,139,129,0.28)",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 280,
    overflow: "hidden",
    width: "48%",
  },
  featuredCard: {
    minHeight: 420,
    width: "100%",
  },
  foodImageWrap: {
    height: 132,
    overflow: "hidden",
  },
  featuredImageWrap: {
    height: 245,
  },
  foodImage: {
    height: "100%",
    width: "100%",
  },
  photoPlaceholder: {
    alignItems: "center",
    backgroundColor: palette.surfaceSoft,
    height: "100%",
    justifyContent: "center",
    width: "100%",
  },
  badge: {
    backgroundColor: palette.goldDark,
    borderRadius: 5,
    color: palette.onPrimary,
    fontSize: 10,
    fontWeight: "900",
    left: 12,
    letterSpacing: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    position: "absolute",
    top: 12,
  },
  foodBody: {
    flex: 1,
    padding: 13,
  },
  foodHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  foodTitle: {
    color: palette.text,
    flex: 1,
    fontFamily: "serif",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 24,
  },
  addCircle: {
    alignItems: "center",
    backgroundColor: palette.primary,
    borderRadius: 999,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  foodMeta: {
    color: palette.muted,
    lineHeight: 20,
    marginTop: 8,
  },
  foodFooter: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  price: {
    color: palette.primary,
    fontFamily: "serif",
    fontSize: 19,
    fontWeight: "800",
  },
  category: {
    color: palette.gold,
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  creditSmall: {
    color: palette.outline,
    fontSize: 10,
    marginTop: 8,
  },
  cardActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },
  ghostAction: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
  },
  ghostActionText: {
    color: palette.gold,
    fontSize: 12,
    fontWeight: "800",
  },
  dangerText: {
    color: palette.danger,
  },
});
