import { Timestamp } from "firebase/firestore";

export type Menu = {
  id: string;
  kode_menu: string;
  nama_menu: string;
  kategori: string;
  harga: number;
  keterangan: string;
  image_url?: string;
  image_thumb_url?: string;
  image_alt?: string;
  image_credit?: string;
  unsplash_photo_id?: string;
};

export type OrderItem = {
  kode_menu: string;
  nama_menu: string;
  kategori: string;
  harga: number;
  jumlah: number;
  subtotal: number;
};

export type Order = {
  id: string;
  kode_pesan: string;
  atasnama: string;
  items: OrderItem[];
  total: number;
  status: "selesai" | "dibatalkan";
  tanggal: string;
  jam: string;
  created_at: Timestamp | null;
};

export type ReportRange = "semua" | "hari" | "minggu" | "bulan";
