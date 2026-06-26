import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "../config/firebase";
import { Menu, Order, OrderItem } from "../types/restaurant";

const MENU_COLLECTION = "tbmenu";
const ORDER_COLLECTION = "tbpemesanan";

type LegacyOrderRow = {
  kode_pesan?: string;
  atasnama?: string;
  kode_menu?: string;
  nama_menu?: string;
  kategori?: string;
  harga?: number;
  jumlah?: number;
  subtotal?: number;
  total?: number;
  total_bayar?: number;
  tanggal?: string;
  jam?: string;
  created_at?: Timestamp;
};

export async function getMenus() {
  const q = query(collection(db, MENU_COLLECTION), orderBy("kode_menu", "asc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((document) => {
    const item = document.data();

    return {
      id: document.id,
      kode_menu: String(item.kode_menu || ""),
      nama_menu: String(item.nama_menu || ""),
      kategori: String(item.kategori || ""),
      harga: Number(item.harga || 0),
      keterangan: String(item.keterangan || ""),
      image_url: item.image_url ? String(item.image_url) : undefined,
      image_thumb_url: item.image_thumb_url ? String(item.image_thumb_url) : undefined,
      image_alt: item.image_alt ? String(item.image_alt) : undefined,
      image_credit: item.image_credit ? String(item.image_credit) : undefined,
      unsplash_photo_id: item.unsplash_photo_id ? String(item.unsplash_photo_id) : undefined,
    } satisfies Menu;
  });
}

export async function isKodeMenuDuplicate(kodeMenu: string, ignoredId?: string | null) {
  const q = query(
    collection(db, MENU_COLLECTION),
    where("kode_menu", "==", kodeMenu.trim().toUpperCase())
  );
  const snapshot = await getDocs(q);

  return snapshot.docs.some((document) => document.id !== ignoredId);
}

export async function saveMenu(
  data: Omit<Menu, "id">,
  editId: string | null
) {
  const payload = {
    ...data,
    kode_menu: data.kode_menu.trim().toUpperCase(),
    nama_menu: data.nama_menu.trim(),
    kategori: data.kategori.trim(),
    keterangan: data.keterangan.trim(),
  };
  const cleanPayload = Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined)
  );

  if (editId) {
    await updateDoc(doc(db, MENU_COLLECTION, editId), cleanPayload);
    return;
  }

  await addDoc(collection(db, MENU_COLLECTION), cleanPayload);
}

export async function updateMenuPhoto(
  id: string,
  photo: Pick<
    Menu,
    "image_url" | "image_thumb_url" | "image_alt" | "image_credit" | "unsplash_photo_id"
  >
) {
  await updateDoc(doc(db, MENU_COLLECTION, id), photo);
}

export async function deleteMenu(id: string) {
  await deleteDoc(doc(db, MENU_COLLECTION, id));
}

export async function getOrders() {
  const snapshot = await getDocs(collection(db, ORDER_COLLECTION));
  const normalizedOrders = new Map<string, Order>();

  snapshot.docs.forEach((document) => {
    const raw = document.data() as LegacyOrderRow & {
      items?: OrderItem[];
      status?: Order["status"];
    };

    if (Array.isArray(raw.items)) {
      const items = raw.items.map(normalizeOrderItem);
      const total = Number(raw.total || raw.total_bayar || sumItems(items));

      normalizedOrders.set(document.id, {
        id: document.id,
        kode_pesan: String(raw.kode_pesan || ""),
        atasnama: String(raw.atasnama || ""),
        items,
        total,
        status: raw.status || "selesai",
        tanggal: String(raw.tanggal || ""),
        jam: String(raw.jam || ""),
        created_at: raw.created_at || null,
      });
      return;
    }

    const kodePesan = String(raw.kode_pesan || document.id);
    const existing = normalizedOrders.get(kodePesan);
    const item = normalizeOrderItem({
      kode_menu: raw.kode_menu,
      nama_menu: raw.nama_menu,
      kategori: raw.kategori,
      harga: raw.harga,
      jumlah: raw.jumlah,
      subtotal: raw.subtotal || raw.total,
    });

    if (existing) {
      existing.items.push(item);
      existing.total = sumItems(existing.items);
      return;
    }

    normalizedOrders.set(kodePesan, {
      id: kodePesan,
      kode_pesan: kodePesan,
      atasnama: String(raw.atasnama || ""),
      items: [item],
      total: Number(raw.total_bayar || raw.total || item.subtotal),
      status: "selesai",
      tanggal: String(raw.tanggal || ""),
      jam: String(raw.jam || ""),
      created_at: raw.created_at || null,
    });
  });

  return Array.from(normalizedOrders.values()).sort(compareOrdersDesc);
}

export async function createOrder(params: {
  kode_pesan: string;
  atasnama: string;
  items: OrderItem[];
  total: number;
}) {
  const now = new Date();

  await addDoc(collection(db, ORDER_COLLECTION), {
    kode_pesan: params.kode_pesan,
    atasnama: params.atasnama.trim(),
    items: params.items,
    total: params.total,
    status: "selesai",
    tanggal: now.toLocaleDateString("id-ID"),
    jam: now.toLocaleTimeString("id-ID"),
    created_at: serverTimestamp(),
  });
}

export async function generateOrderCode() {
  const orders = await getOrders();
  const biggestNumber = orders.reduce((max, order) => {
    const number = Number(order.kode_pesan.replace(/^PE/i, ""));
    return Number.isFinite(number) ? Math.max(max, number) : max;
  }, 0);

  return `PE${String(biggestNumber + 1).padStart(3, "0")}`;
}

function normalizeOrderItem(item: Partial<OrderItem>) {
  const harga = Number(item.harga || 0);
  const jumlah = Number(item.jumlah || 0);

  return {
    kode_menu: String(item.kode_menu || ""),
    nama_menu: String(item.nama_menu || ""),
    kategori: String(item.kategori || ""),
    harga,
    jumlah,
    subtotal: Number(item.subtotal || harga * jumlah),
  } satisfies OrderItem;
}

function sumItems(items: OrderItem[]) {
  return items.reduce((total, item) => total + item.subtotal, 0);
}

function compareOrdersDesc(a: Order, b: Order) {
  const aTime = a.created_at?.toMillis?.() || parseIndonesianDate(a.tanggal, a.jam);
  const bTime = b.created_at?.toMillis?.() || parseIndonesianDate(b.tanggal, b.jam);

  if (aTime !== bTime) {
    return bTime - aTime;
  }

  return b.kode_pesan.localeCompare(a.kode_pesan);
}

export function parseIndonesianDate(tanggal: string, jam = "00.00.00") {
  const [day, month, year] = tanggal.split("/").map(Number);
  const [hour = 0, minute = 0, second = 0] = jam.split(/[.:]/).map(Number);

  if (!day || !month || !year) {
    return 0;
  }

  return new Date(year, month - 1, day, hour, minute, second).getTime();
}
