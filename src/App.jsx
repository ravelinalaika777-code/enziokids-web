import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  TrendingUp,
  ShoppingBag,
  Package,
  Megaphone,
  Tag,
  FolderKanban,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Upload,
  Sun,
  Moon,
  AlertTriangle,
  AlertCircle,
  Zap,
  Download,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  Truck,
  Clock,
  XCircle,
  Wallet,
  DollarSign,
  Receipt,
  Box,
  Trophy,
  FileSpreadsheet,
  Menu,
  X,
  MapPin,
  CreditCard,
  Gift,
  User,
  AtSign,
  Copy,
  Image as ImageIcon,
  Store,
  Info,
  SlidersHorizontal,
  Sparkles,
  RotateCcw,
  Printer,
  FileText,
  Calculator,
  Calendar,
  HardDrive,
  Folder,
  FolderOpen,
  FolderPlus,
  Monitor,
  Check,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  FileArchive,
  AppWindow,
  Save,
  FolderSync,
  Cloud,
  LogOut,
  Lock,
  RefreshCw,
  KeyRound
} from 'lucide-react';
import LoginGate from './components/LoginGate';
import ProductNameCell from './components/ProductNameCell';
import KeywordCategoryManager, { CategoryFilterBar } from './components/KeywordCategoryManager';
import GitHubSyncModal from './components/GitHubSyncModal';
import {
  getSavedSession,
  clearSession,
  getStoredAuthConfig,
  saveAuthConfig,
  hashCredentials,
  verifyLogin
} from './lib/auth';
import {
  DEFAULT_KEYWORD_CATEGORIES,
  categorizeProduct,
  getCategoryStyle
} from './lib/categories';
import {
  getGitHubSyncConfig,
  saveGitHubSyncConfig,
  consumeShareAutoConnectFromHash,
  checkRemoteDbSha,
  pullDbFromGitHub,
  pushDbToGitHub
} from './lib/githubSync';
import { extractMasterFromSheets } from './lib/excelMasterImport';
import { hydrateMasterPricesFromOrders } from './lib/masterPriceSync';
import {
  getFirebaseSyncConfig,
  saveFirebaseSyncConfig,
  clearFirebaseSyncConfig,
  consumeFirebaseShareFromHash,
  checkFirebaseRemoteMeta,
  pullDbFromFirebase,
  pushDbToFirebase,
  subscribeFirebaseMeta
} from './lib/firebaseSync';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';

// =========================================================
// 1. PERSISTENT STORAGE & SEED DATABASE
// =========================================================
const STORAGE_KEY = 'rexora_v6_3_3_react_db';
const LOCAL_DB_HANDLE_KEY = 'rexora_local_db_file_v1';

const openLocalDbHandleDb = () =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB tidak tersedia'));
    const req = indexedDB.open('EnzioKidsLocalFileStore', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('handles');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const saveFileHandleToIdb = async (handle) => {
  try {
    const idb = await openLocalDbHandleDb();
    const tx = idb.transaction('handles', 'readwrite');
    tx.objectStore('handles').put(handle, LOCAL_DB_HANDLE_KEY);
  } catch (_) {}
};

const loadFileHandleFromIdb = async () => {
  try {
    const idb = await openLocalDbHandleDb();
    return await new Promise((resolve) => {
      const tx = idb.transaction('handles', 'readonly');
      const req = tx.objectStore('handles').get(LOCAL_DB_HANDLE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (_) {
    return null;
  }
};

const clearFileHandleFromIdb = async () => {
  try {
    const idb = await openLocalDbHandleDb();
    const tx = idb.transaction('handles', 'readwrite');
    tx.objectStore('handles').delete(LOCAL_DB_HANDLE_KEY);
  } catch (_) {}
};

const writeJsonToFileHandle = async (handle, payloadObj) => {
  if (!handle || typeof handle.createWritable !== 'function') return false;
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(payloadObj, null, 2));
  await writable.close();
  return true;
};

const createSeedDb = () => ({
  app: 'EnzioKids Admin',
  version: '6.3.3',
  updatedAt: '2026-12-12T17:53:00+07:00',
  activeChannel: 'shopee_enzio',
  brand: {
    name: 'EnzioKids',
    subtitle: 'v6.4 Web Cloud • Enzio Kids',
    logoUrl: './icon.png'
  },
  keywordCategories: DEFAULT_KEYWORD_CATEGORIES,
  ui: {
    sparkleCursor: true
  },
  pdfConfig: {
    headerTitle: 'ENZIO KIDS OFFICIAL',
    headerSubtitle: 'Laporan Operasional & Keuangan Multi-Channel',
    headerAddress: 'Bandung, Jawa Barat • WA: 0812-3456-7890 • IG: @enziokids.official',
    ordersReportTitle: 'DAFTAR PESANAN & PACKING LIST',
    recapReportTitle: 'LAPORAN REKAPITULASI SALES CHANNEL',
    footerNote: 'Dokumen ini digenerate otomatis oleh EnzioKids Admin Studio.',
    showLogo: true
  },
  channels: {
    shopee_enzio: {
      id: 'shopee_enzio',
      name: 'Shopee Enzio Kids',
      short: 'Shopee Enzio',
      platform: 'Shopee',
      color: '#EE4D2D',
      logoUrl: '',
      adminPct: 26.0,
      programPct: 0.0,
      packingFee: 1250,
      packingMode: 'per_qty',
      customFees: [
        { id: 'cf_1', name: 'Biaya Proses Pesanan', type: 'flat_order', value: 1250 }
      ]
    },
    shopee_kiwari: {
      id: 'shopee_kiwari',
      name: 'Shopee Kiwari',
      short: 'Shopee Kiwari',
      platform: 'Shopee',
      color: '#F97316',
      logoUrl: '',
      adminPct: 30.5,
      programPct: 0.0,
      packingFee: 1250,
      packingMode: 'per_qty',
      customFees: []
    },
    shopee_meijia: {
      id: 'shopee_meijia',
      name: 'Shopee Meijia',
      short: 'Shopee Meijia',
      platform: 'Shopee',
      color: '#EC4899',
      logoUrl: '',
      adminPct: 31.5,
      programPct: 0.0,
      packingFee: 1250,
      packingMode: 'per_qty',
      customFees: []
    },
    tiktok_enzio: {
      id: 'tiktok_enzio',
      name: 'TikTok Enzio Kids',
      short: 'TikTok Enzio',
      platform: 'TikTok',
      color: '#111827',
      logoUrl: '',
      adminPct: 27.0,
      programPct: 0.0,
      packingFee: 1250,
      packingMode: 'per_qty',
      customFees: [
        { id: 'cf_tt_1', name: 'Komisi Afiliasi Live', type: 'pct', value: 2.0 }
      ]
    }
  },
  hppByChannel: {
    shopee_enzio: {
      'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas|||Hitam,M': {
        prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
        vari: 'Hitam,M',
        hpp: 44629
      },
      'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas|||Biru,L': {
        prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
        vari: 'Biru,L',
        hpp: 44629
      },
      'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas|||Pink,M': {
        prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
        vari: 'Pink,M',
        hpp: 44629
      },
      'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun|||GREEN,L': {
        prod: 'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun',
        vari: 'GREEN,L',
        hpp: 42012
      },
      'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun|||RED,M': {
        prod: 'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun',
        vari: 'RED,M',
        hpp: 41225
      },
      'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun|||CREAM,S': {
        prod: 'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun',
        vari: 'CREAM,S',
        hpp: 39541
      },
      'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas|||Hitam,L': {
        prod: 'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas',
        vari: 'Hitam,L',
        hpp: 32795
      },
      'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas|||Putih,M': {
        prod: 'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas',
        vari: 'Putih,M',
        hpp: 32795
      },
      'Enzio Kids Setelan Kemeja Anak Denim Look JERAPAH 1-4 Tahun|||JERAPAH,M': {
        prod: 'Enzio Kids Setelan Kemeja Anak Denim Look JERAPAH 1-4 Tahun',
        vari: 'JERAPAH,M',
        hpp: 34383
      },
      'Setelan Baju Anak Perempuan CORA SET 1-4 Tahun Korean Style|||CORA,L': {
        prod: 'Setelan Baju Anak Perempuan CORA SET 1-4 Tahun Korean Style',
        vari: 'CORA,L',
        hpp: 25312
      },
      'Setelan Baju Anak Perempuan BROWNIES SET (1-4 THN)|||Cokelat,L': {
        prod: 'Setelan Baju Anak Perempuan BROWNIES SET (1-4 THN)',
        vari: 'Cokelat,L',
        hpp: 23495
      },
      'Setelan Baju Anak Laki Laki SONGZI 1-5 Tahun/Baju Anak Berkualitas|||Hijau,L': {
        prod: 'Setelan Baju Anak Laki Laki SONGZI 1-5 Tahun/Baju Anak Berkualitas',
        vari: 'Hijau,L',
        hpp: 30679
      },
      'Setelan Baju Anak Laki Laki SONGZI 1-5 Tahun/Baju Anak Berkualitas|||Hitam,M': {
        prod: 'Setelan Baju Anak Laki Laki SONGZI 1-5 Tahun/Baju Anak Berkualitas',
        vari: 'Hitam,M',
        hpp: 0
      },
      'Setelan Anak Perempuan SAMOA 1-4 Tahun|||Hitam,M': {
        prod: 'Setelan Anak Perempuan SAMOA 1-4 Tahun',
        vari: 'Hitam,M',
        hpp: 0
      },
      'Enzio Kids Setelan Kemeja Anak Oversized HINOKE 1-5 Tahun Baju Anak Berkualitas|||Hitam,L': {
        prod: 'Enzio Kids Setelan Kemeja Anak Oversized HINOKE 1-5 Tahun Baju Anak Berkualitas',
        vari: 'Hitam,L',
        hpp: 34833
      }
    },
    shopee_kiwari: {
      'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas|||Hitam,M': {
        prod: 'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas',
        vari: 'Hitam,M',
        hpp: 32795
      }
    },
    shopee_meijia: {},
    tiktok_enzio: {
      'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas|||Hitam,L': {
        prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
        vari: 'Hitam,L',
        hpp: 44629
      },
      'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun|||RED,M': {
        prod: 'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun',
        vari: 'RED,M',
        hpp: 41225
      }
    }
  },
  filesByChannel: {
    shopee_enzio: [
      {
        id: 'f_demo_20261202',
        reportDate: '2026-12-02',
        label: 'Rekap Harian 2 Des',
        uploadedAt: '2026-12-02T19:00:00+07:00',
        orders: [
          {
            orderId: '261202RHQ05XV2',
            status: 'Selesai',
            province: 'Jawa Barat',
            city: 'Kota Bandung',
            courier: 'SPX Standard',
            payMethod: 'SPayLater',
            prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
            vari: 'Hitam,M',
            qty: 2,
            unitPrice: 92000,
            rev: 184000
          },
          {
            orderId: '261202RHWD61C5',
            status: 'Sedang Dikirim',
            province: 'DKI Jakarta',
            city: 'Jakarta Selatan',
            courier: 'SPX Hemat',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun',
            vari: 'GREEN,L',
            qty: 3,
            unitPrice: 85000,
            rev: 255000
          },
          {
            orderId: '261202RPYSS9FW',
            status: 'Perlu Dikirim',
            province: 'Jawa Timur',
            city: 'Kota Surabaya',
            courier: 'J&T Express',
            payMethod: 'Transfer Bank',
            prod: 'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas',
            vari: 'Hitam,L',
            qty: 2,
            unitPrice: 74000,
            rev: 148000
          },
          {
            orderId: '261202S3YW03J9',
            status: 'Perlu Dikirim',
            province: 'Banten',
            city: 'Kota Tangerang',
            courier: 'SPX Standard',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Enzio Kids Setelan Kemeja Anak Denim Look JERAPAH 1-4 Tahun',
            vari: 'JERAPAH,M',
            qty: 2,
            unitPrice: 76500,
            rev: 153000
          },
          {
            orderId: '261202SNQKFYRM',
            status: 'Perlu Dikirim',
            province: 'Jawa Tengah',
            city: 'Kota Semarang',
            courier: 'J&T Express',
            payMethod: 'ShopeePay',
            prod: 'Setelan Baju Anak Laki Laki SONGZI 1-5 Tahun/Baju Anak Berkualitas',
            vari: 'Hitam,M',
            qty: 1,
            unitPrice: 69000,
            rev: 69000
          },
          {
            orderId: '261202TP94HFTD',
            status: 'Selesai',
            province: 'Jawa Barat',
            city: 'Kota Bekasi',
            courier: 'SPX Standard',
            payMethod: 'SPayLater',
            prod: 'Setelan Anak Perempuan SAMOA 1-4 Tahun',
            vari: 'Hitam,M',
            qty: 1,
            unitPrice: 64000,
            rev: 64000
          },
          {
            orderId: '261202S2WEFJKR',
            status: 'Selesai',
            province: 'Sumatera Utara',
            city: 'Kota Medan',
            courier: 'SiCepat REG',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Setelan Baju Anak Perempuan CORA SET 1-4 Tahun Korean Style',
            vari: 'CORA,L',
            qty: 3,
            unitPrice: 62000,
            rev: 186000
          },
          {
            orderId: '261202MKS8812A',
            status: 'Selesai',
            province: 'Sulawesi Selatan',
            city: 'Kota Makassar',
            courier: 'JNE Reguler',
            payMethod: 'Transfer Bank',
            prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
            vari: 'Biru,L',
            qty: 2,
            unitPrice: 92000,
            rev: 184000
          },
          {
            orderId: '261202BKS9921B',
            status: 'Perlu Dikirim',
            province: 'Jawa Barat',
            city: 'Kota Bekasi',
            courier: 'AnterAja',
            payMethod: 'ShopeePay',
            prod: 'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas',
            vari: 'Putih,M',
            qty: 3,
            unitPrice: 74000,
            rev: 222000
          },
          {
            orderId: '261202JKT7712C',
            status: 'Selesai',
            province: 'DKI Jakarta',
            city: 'Jakarta Selatan',
            courier: 'JNE Reguler',
            payMethod: 'SPayLater',
            prod: 'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun',
            vari: 'CREAM,S',
            qty: 2,
            unitPrice: 85000,
            rev: 170000
          },
          {
            orderId: '261202SBY4410D',
            status: 'Selesai',
            province: 'Jawa Timur',
            city: 'Kota Surabaya',
            courier: 'J&T Express',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Setelan Baju Anak Laki Laki SONGZI 1-5 Tahun/Baju Anak Berkualitas',
            vari: 'Hijau,L',
            qty: 2,
            unitPrice: 69000,
            rev: 138000
          },
          {
            orderId: '261202FLASH99X',
            status: 'Selesai',
            province: 'DKI Jakarta',
            city: 'Jakarta Barat',
            courier: 'SPX Hemat',
            payMethod: 'ShopeePay',
            prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
            vari: 'Pink,M',
            qty: 1,
            unitPrice: 58000,
            rev: 58000
          },
          {
            orderId: '261202CANCEL01',
            status: 'Dibatalkan',
            cancelReason: 'Pembeli ingin mengubah alamat pengiriman',
            province: 'Jawa Barat',
            city: 'Kab. Bogor',
            courier: 'SPX Standard',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Setelan Baju Anak Perempuan BROWNIES SET (1-4 THN)',
            vari: 'Cokelat,L',
            qty: 1,
            unitPrice: 59000,
            rev: 59000
          },
          {
            orderId: '261202CANCEL02',
            status: 'Dibatalkan',
            cancelReason: 'Pembeli ingin mengubah variasi/ukuran',
            province: 'Jawa Timur',
            city: 'Kota Surabaya',
            courier: 'J&T Express',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Dress Anak Perempuan POLKADOT 1-5 Tahun Baju Berkualitas',
            vari: 'Hitam,L',
            qty: 1,
            unitPrice: 74000,
            rev: 74000
          }
        ]
      },
      {
        id: 'f_demo_20261201',
        reportDate: '2026-12-01',
        label: 'Rekap Harian 1 Des',
        uploadedAt: '2026-12-01T20:15:00+07:00',
        orders: [
          {
            orderId: '261201AA10293B',
            status: 'Selesai',
            province: 'Jawa Barat',
            city: 'Kota Bandung',
            courier: 'SPX Standard',
            payMethod: 'ShopeePay',
            prod: 'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun',
            vari: 'RED,M',
            qty: 4,
            unitPrice: 86000,
            rev: 344000
          },
          {
            orderId: '261201BB44102C',
            status: 'Selesai',
            province: 'DKI Jakarta',
            city: 'Jakarta Timur',
            courier: 'J&T Express',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Enzio Kids Setelan Kemeja Anak Oversized HINOKE 1-5 Tahun Baju Anak Berkualitas',
            vari: 'Hitam,L',
            qty: 2,
            unitPrice: 79000,
            rev: 158000
          },
          {
            orderId: '261201CC98211D',
            status: 'Selesai',
            province: 'Jawa Timur',
            city: 'Kota Malang',
            courier: 'SPX Hemat',
            payMethod: 'Transfer Bank',
            prod: 'Setelan Baju Anak Perempuan BROWNIES SET (1-4 THN)',
            vari: 'Cokelat,L',
            qty: 3,
            unitPrice: 59500,
            rev: 178500
          },
          {
            orderId: '261201DD77231E',
            status: 'Selesai',
            province: 'DI Yogyakarta',
            city: 'Kab. Sleman',
            courier: 'SPX Standard',
            payMethod: 'SPayLater',
            prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
            vari: 'Biru,L',
            qty: 2,
            unitPrice: 92000,
            rev: 184000
          },
          {
            orderId: '261201EE55120F',
            status: 'Selesai',
            province: 'Jawa Tengah',
            city: 'Kota Semarang',
            courier: 'SiCepat REG',
            payMethod: 'ShopeePay',
            prod: 'Enzio Kids Setelan Kemeja Anak Denim Look JERAPAH 1-4 Tahun',
            vari: 'JERAPAH,M',
            qty: 2,
            unitPrice: 76500,
            rev: 153000
          },
          {
            orderId: '261201FF33918G',
            status: 'Selesai',
            province: 'Banten',
            city: 'Kota Tangerang',
            courier: 'AnterAja',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Setelan Baju Anak Perempuan CORA SET 1-4 Tahun Korean Style',
            vari: 'CORA,L',
            qty: 2,
            unitPrice: 62000,
            rev: 124000
          }
        ]
      }
    ],
    shopee_kiwari: [],
    shopee_meijia: [],
    tiktok_enzio: [
      {
        id: 'f_tt_20261202',
        reportDate: '2026-12-02',
        label: 'TikTok Live 2 Des',
        uploadedAt: '2026-12-02T21:00:00+07:00',
        orders: [
          {
            orderId: 'TT26120288192',
            status: 'Selesai',
            province: 'DKI Jakarta',
            city: 'Jakarta Utara',
            courier: 'J&T Express',
            payMethod: 'COD (Bayar di Tempat)',
            prod: 'Setelan Baju ROMPI JAS Anak Laki Laki 1-5 Tahun Baju Anak Berkualitas',
            vari: 'Hitam,L',
            qty: 3,
            unitPrice: 94000,
            rev: 282000
          },
          {
            orderId: 'TT26120288199',
            status: 'Perlu Dikirim',
            province: 'Jawa Barat',
            city: 'Kota Depok',
            courier: 'Ninja Xpress',
            payMethod: 'GoPay',
            prod: 'Setelan Kemeja Natal Anak Laki Laki NOEL Motif Santa 1-4 Tahun',
            vari: 'RED,M',
            qty: 2,
            unitPrice: 88000,
            rev: 176000
          }
        ]
      }
    ]
  },
  adsByChannel: {
    shopee_enzio: [
      {
        id: 'ad_demo_1',
        category: 'ads',
        date: '2026-12-02',
        fileId: 'f_demo_20261202',
        campaign: 'Shopee GMV Max — Rompi & Noel',
        amount: 95000
      },
      {
        id: 'vch_demo_1',
        category: 'voucher',
        date: '2026-12-02',
        fileId: 'f_demo_20261202',
        campaign: 'Voucher Toko Min. Belanja 100RB',
        amount: 32000
      },
      {
        id: 'ad_demo_2',
        category: 'ads',
        date: '2026-12-01',
        fileId: 'f_demo_20261201',
        campaign: 'Shopee Product Search Ads',
        amount: 65000
      },
      {
        id: 'ga_demo_1',
        category: 'giveaway',
        date: '2026-12-02',
        fileId: '__general__',
        campaign: 'Giveaway 12.12 Followers IG',
        recipientName: 'Nadia Putri',
        igHandle: '@nadiaputri.mom',
        voucherCode: 'ENZIO-GA12A',
        claimStatus: 'claimed',
        amount: 50000
      },
      {
        id: 'ga_demo_2',
        category: 'giveaway',
        date: '2026-12-02',
        fileId: '__general__',
        campaign: 'Voucher Review Terbaik IG Story',
        recipientName: 'Bunda Raka',
        igHandle: '@bundaraka_id',
        voucherCode: 'ENZIO-REV99',
        claimStatus: 'pending',
        amount: 25000
      }
    ],
    shopee_kiwari: [],
    shopee_meijia: [],
    tiktok_enzio: [
      {
        id: 'ad_tt_1',
        category: 'ads',
        date: '2026-12-02',
        fileId: 'f_tt_20261202',
        campaign: 'TikTok LIVE GMV Max',
        amount: 45000
      }
    ]
  },
  recapSelectedFiles: {
    shopee_enzio: null,
    shopee_kiwari: null,
    shopee_meijia: null,
    tiktok_enzio: null
  }
});

// =========================================================
// 2. UTILITY & FINANCIAL CALCULATION ENGINE
// =========================================================
const rp = (n) => Math.round(Number(n) || 0).toLocaleString('id-ID');

const formatRpSigned = (n) => {
  const num = Math.round(Number(n) || 0);
  return `${num < 0 ? '-Rp ' : 'Rp '}${Math.abs(num).toLocaleString('id-ID')}`;
};

const formatShortRp = (n) => {
  const val = Number(n) || 0;
  const abs = Math.abs(val);
  if (abs >= 1000000) return `${(val / 1000000).toFixed(1).replace('.', ',')} jt`;
  if (abs >= 1000) return `${Math.round(val / 1000)} rb`;
  return String(Math.round(val));
};

const normText = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const classifyShippingStatus = (statusStr) => {
  const s = String(statusStr || '').toLowerCase();
  if (s.includes('batal') || s.includes('cancel') || s.includes('belum bayar') || s.includes('unpaid')) {
    return 'cancelled';
  }
  if (
    s.includes('perlu dikirim') ||
    s.includes('to ship') ||
    s.includes('sedang dikemas') ||
    s.includes('menunggu pengiriman') ||
    s.includes('awaiting shipment') ||
    s.includes('awaiting collection')
  ) {
    return 'need_ship';
  }
  return 'shipped';
};

const getPeriodKey = (dateStr, periodMode) => {
  const s = String(dateStr || '').trim();
  if (!s) return 'Tanpa Tanggal';
  if (periodMode === 'yearly') return s.slice(0, 4) || s;
  if (periodMode === 'monthly') return s.slice(0, 7) || s;
  return s;
};

const parseShopeeMoney = (v) => {
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || v === 0) return 0;
    const abs = Math.abs(v);
    if (abs < 2000 && !Number.isInteger(v)) return Math.round(v * 1000);
    if (abs < 20000 && String(v).includes('.')) return Math.round(v * 1000);
    return Math.round(v);
  }
  let s = String(v || '').trim().replace(/Rp/gi, '').replace(/\s+/g, '');
  if (!s) return 0;
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return parseInt(s.replace(/\./g, ''), 10) || 0;
  if (/^\d+\.\d{1,3}$/.test(s)) {
    const num = parseFloat(s) || 0;
    return Math.abs(num) < 20000 ? Math.round(num * 1000) : Math.round(num);
  }
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d+(,\d{1,2})$/.test(s)) s = s.replace(',', '.');
  else s = s.replace(/[^0-9.-]/g, '');
  return Math.round(parseFloat(s) || 0);
};

const parseNum = (v) => {
  if (typeof v === 'number') return v;
  let s = String(v || '').trim().replace(/Rp/gi, '').replace(/\s+/g, '');
  if (!s) return 0;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d+(,\d{1,2})$/.test(s)) s = s.replace(',', '.');
  else s = s.replace(/[^0-9.-]/g, '');
  return parseFloat(s) || 0;
};

const parseCsvText = (text) => {
  const firstLine = text.split(/\r?\n/)[0] || '';
  const delim = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && next === '\n') i++;
        row.push(cell.trim());
        cell = '';
        if (row.some((x) => x !== '')) rows.push(row);
        row = [];
      } else {
        cell += ch;
      }
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell.trim());
    if (row.some((x) => x !== '')) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] || '';
    });
    return obj;
  });
};

const lookupChannelHpp = (db, channelId, prod, vari, rowHint = null) => {
  if (rowHint && rowHint.seqHpp !== undefined && rowHint.seqHpp !== null && !rowHint.manualOverride) {
    return Number(rowHint.seqHpp) || 0;
  }
  const map = (db.hppByChannel && db.hppByChannel[channelId]) || {};
  const key = `${prod}|||${vari}`;
  if (map[key] && Number(map[key].hpp) > 0) return Number(map[key].hpp);

  const np = normText(prod);
  const nv = normText(vari);
  for (const obj of Object.values(map)) {
    if (normText(obj.prod) === np && normText(obj.vari) === nv && Number(obj.hpp) > 0) {
      return Number(obj.hpp);
    }
  }
  return 0;
};

const lookupChannelStorePrice = (db, channelId, prod, vari) => {
  const map = (db.hppByChannel && db.hppByChannel[channelId]) || {};
  const key = `${prod}|||${vari}`;
  if (map[key] && Number(map[key].storePrice) > 0) return Number(map[key].storePrice);

  const np = normText(prod);
  const nv = normText(vari);
  for (const obj of Object.values(map)) {
    if (normText(obj.prod) === np && normText(obj.vari) === nv && Number(obj.storePrice) > 0) {
      return Number(obj.storePrice);
    }
  }
  return 0;
};

const getChannelMarketingItems = (db, channelId, fileFilterId = '__all__', usedFiles = [], dateRange = null) => {
  const allItems = (db.adsByChannel && db.adsByChannel[channelId]) || [];
  const inRange = (d) => {
    if (!dateRange || (!dateRange.from && !dateRange.to)) return true;
    const ds = String(d || '').slice(0, 10);
    if (!ds) return true;
    if (dateRange.from && ds < dateRange.from) return false;
    if (dateRange.to && ds > dateRange.to) return false;
    return true;
  };
  if (fileFilterId === '__all__') {
    return allItems.filter((item) => inRange(item.date));
  }
  const targetFile = usedFiles[0];
  return allItems.filter((item) => {
    if (!inRange(item.date)) return false;
    if (item.fileId === fileFilterId) return true;
    if ((!item.fileId || item.fileId === '__general__') && targetFile && item.date === targetFile.reportDate) {
      return true;
    }
    return false;
  });
};

const computeChannel = (db, channelId, fileFilterId = '__all__', dateRange = null) => {
  const ch = db.channels[channelId] || Object.values(db.channels)[0];
  const files = (db.filesByChannel && db.filesByChannel[channelId]) || [];
  const byFile = fileFilterId === '__all__' ? files : files.filter((f) => f.id === fileFilterId);
  const usedFiles =
    dateRange && (dateRange.from || dateRange.to)
      ? byFile.filter((f) => {
          const d = String(f.reportDate || '').slice(0, 10);
          if (!d) return true;
          if (dateRange.from && d < dateRange.from) return false;
          if (dateRange.to && d > dateRange.to) return false;
          return true;
        })
      : byFile;
  const customFees = Array.isArray(ch.customFees) ? ch.customFees : [];
  const extraPct = customFees.filter((f) => f.type === 'pct').reduce((s, f) => s + (Number(f.value) || 0), 0);
  const extraFlatOrder = customFees.filter((f) => f.type === 'flat_order').reduce((s, f) => s + (Number(f.value) || 0), 0);
  const extraFlatQty = customFees.filter((f) => f.type === 'flat_qty').reduce((s, f) => s + (Number(f.value) || 0), 0);
  const totalPct = (Number(ch.adminPct) || 0) + (Number(ch.programPct) || 0) + extraPct;
  const packFee = Number(ch.packingFee) || 0;
  const packingMode = ch.packingMode || 'per_qty';
  const useFixedStorePrice = ch.useFixedStorePrice !== false;

  let qtyTotal = 0;
  let rev = 0;
  let admin = 0;
  let pack = 0;
  let hpp = 0;
  let grossProductProfit = 0;
  let zeroCount = 0;
  let negMarginCount = 0;
  let negMarginLoss = 0;
  let needShipPcs = 0;
  let shippedPcs = 0;
  let codPcs = 0;
  let nonCodPcs = 0;

  const rows = [];
  const cancels = [];
  const seenOrders = new Set();
  const seenNeedShipOrders = new Set();
  const seenShippedOrders = new Set();

  usedFiles.forEach((f) => {
    (f.orders || []).forEach((o, idx) => {
      const shipCat = classifyShippingStatus(o.status || 'aktif');
      if (shipCat === 'cancelled') {
        cancels.push({ ...o, reportDate: f.reportDate });
        return;
      }
      const qty = Math.max(1, Number(o.qty) || 1);
      const excelRev = Number(o.rev) || 0;
      const excelUnitPrice = Number(o.unitPrice) > 0 ? Number(o.unitPrice) : Math.round(excelRev / qty);
      const fixedUnitPrice = lookupChannelStorePrice(db, channelId, o.prod, o.vari);
      const usingFixedPrice = useFixedStorePrice && fixedUnitPrice > 0;
      const unitPrice = usingFixedPrice ? fixedUnitPrice : excelUnitPrice;
      const r = usingFixedPrice ? fixedUnitPrice * qty : excelRev;

      const cleanOid = String(o.orderId || '').trim();
      const orderKey = cleanOid && cleanOid !== '-' ? `oid::${cleanOid}` : `${f.id}::row_${idx}`;
      const isFirstItemInOrder = !seenOrders.has(orderKey);
      if (isFirstItemInOrder) seenOrders.add(orderKey);

      if (shipCat === 'need_ship') {
        seenNeedShipOrders.add(orderKey);
        needShipPcs += qty;
      } else {
        seenShippedOrders.add(orderKey);
        shippedPcs += qty;
      }

      const pmLow = String(o.payMethod || '').toLowerCase();
      if (pmLow.includes('cod') || pmLow.includes('bayar di tempat')) codPcs += qty;
      else nonCodPcs += qty;

      const adm =
        Math.round(r * (totalPct / 100)) +
        (isFirstItemInOrder ? extraFlatOrder : 0) +
        extraFlatQty * qty;
      const pk = packingMode === 'per_order' ? (isFirstItemInOrder ? packFee : 0) : packFee * qty;
      const unitHpp = lookupChannelHpp(db, channelId, o.prod, o.vari, o);
      const totalHpp = unitHpp * qty;
      const m = r - adm - pk - totalHpp;

      if (unitHpp === 0) zeroCount++;
      if (m < 0) {
        negMarginCount++;
        negMarginLoss += m;
      }

      qtyTotal += qty;
      rev += r;
      admin += adm;
      pack += pk;
      hpp += totalHpp;
      grossProductProfit += m;

      rows.push({
        ...o,
        shipCat,
        fileId: f.id,
        reportDate: f.reportDate,
        qty,
        excelRev,
        fixedUnitPrice,
        usingFixedPrice,
        unitPrice,
        rev: r,
        admin: adm,
        pack: pk,
        unitHpp,
        totalHpp,
        profit: m
      });
    });
  });

  const matchedMkt = getChannelMarketingItems(db, channelId, fileFilterId, usedFiles, dateRange);
  let adsOnlyTotal = 0;
  let voucherOnlyTotal = 0;
  let giveawayOnlyTotal = 0;
  matchedMkt.forEach((m) => {
    const amt = Number(m.amount) || 0;
    const cat = m.category || 'ads';
    if (cat === 'voucher') voucherOnlyTotal += amt;
    else if (cat === 'giveaway') giveawayOnlyTotal += amt;
    else adsOnlyTotal += amt;
  });

  const adsTotal = adsOnlyTotal + voucherOnlyTotal + giveawayOnlyTotal;
  const profit = grossProductProfit - adsTotal;
  const roas = adsTotal > 0 ? rev / adsTotal : 0;
  const acos = rev > 0 ? (adsTotal / rev) * 100 : 0;
  const uniqueOrderCount = seenOrders.size;
  const needShipOrders = seenNeedShipOrders.size;
  const shippedOrders = seenShippedOrders.size;
  const totalRawRows = rows.length + cancels.length;
  const cancelRate = totalRawRows > 0 ? (cancels.length / totalRawRows) * 100 : 0;
  const netPayout = rev - admin - pack - voucherOnlyTotal;
  const marginPct = rev > 0 ? (profit / rev) * 100 : 0;

  return {
    ch,
    files,
    rows,
    uniqueOrderCount,
    needShipOrders,
    needShipPcs,
    shippedOrders,
    shippedPcs,
    codPcs,
    nonCodPcs,
    cancels,
    cancelRate,
    qtyTotal,
    rev,
    admin,
    pack,
    packingMode,
    netPayout,
    hpp,
    grossProductProfit,
    adsOnlyTotal,
    voucherOnlyTotal,
    giveawayOnlyTotal,
    adsTotal,
    matchedMkt,
    roas,
    acos,
    profit,
    marginPct,
    zeroCount,
    negMarginCount,
    negMarginLoss,
    totalPct
  };
};

const aggregateProducts = (rows) => {
  const map = {};
  rows.forEach((r) => {
    const key = `${r.prod}|||${r.vari}`;
    if (!map[key]) {
      map[key] = {
        prod: r.prod,
        vari: r.vari,
        qty: 0,
        rev: 0,
        admin: 0,
        pack: 0,
        unitHpp: r.unitHpp,
        totalHpp: 0,
        profit: 0
      };
    }
    map[key].qty += r.qty;
    map[key].rev += r.rev;
    map[key].admin += r.admin;
    map[key].pack += r.pack;
    map[key].totalHpp += r.totalHpp;
    map[key].profit += r.profit;
  });
  return Object.values(map)
    .map((x) => ({
      ...x,
      avgPrice: x.qty > 0 ? Math.round(x.rev / x.qty) : 0,
      marginPct: x.rev > 0 ? (x.profit / x.rev) * 100 : 0
    }))
    .sort((a, b) => b.qty - a.qty || b.rev - a.rev);
};

const computeSelectedFilesForChannel = (db, channelId) => {
  const ch = db.channels[channelId];
  const files = (db.filesByChannel && db.filesByChannel[channelId]) || [];
  const allMkt = (db.adsByChannel && db.adsByChannel[channelId]) || [];
  const selArr = db.recapSelectedFiles && db.recapSelectedFiles[channelId];
  const usedFiles = Array.isArray(selArr) ? files.filter((f) => selArr.includes(f.id)) : files;

  const customFees = Array.isArray(ch.customFees) ? ch.customFees : [];
  const extraPct = customFees.filter((f) => f.type === 'pct').reduce((s, f) => s + (Number(f.value) || 0), 0);
  const extraFlatOrder = customFees.filter((f) => f.type === 'flat_order').reduce((s, f) => s + (Number(f.value) || 0), 0);
  const extraFlatQty = customFees.filter((f) => f.type === 'flat_qty').reduce((s, f) => s + (Number(f.value) || 0), 0);
  const totalPct = (Number(ch.adminPct) || 0) + (Number(ch.programPct) || 0) + extraPct;
  const packFee = Number(ch.packingFee) || 0;
  const packingMode = ch.packingMode || 'per_qty';
  const useFixedStorePrice = ch.useFixedStorePrice !== false;

  let qtyTotal = 0;
  let rev = 0;
  let admin = 0;
  let pack = 0;
  let hpp = 0;
  let grossProfit = 0;
  let adsOnly = 0;
  let voucherOnly = 0;
  let zeroCount = 0;
  const seenOrders = new Set();
  const perFileStats = [];
  const usedMktIds = new Set();

  usedFiles.forEach((f) => {
    let fQty = 0;
    let fRev = 0;
    let fAdm = 0;
    let fPack = 0;
    let fHpp = 0;
    let fGrossProfit = 0;
    const fOrders = new Set();

    (f.orders || []).forEach((o, idx) => {
      if (classifyShippingStatus(o.status || 'aktif') === 'cancelled') return;
      const qty = Math.max(1, Number(o.qty) || 1);
      const excelRev = Number(o.rev) || 0;
      const fixedUnitPrice = lookupChannelStorePrice(db, channelId, o.prod, o.vari);
      const r = useFixedStorePrice && fixedUnitPrice > 0 ? fixedUnitPrice * qty : excelRev;
      const cleanOid = String(o.orderId || '').trim();
      const orderKey = cleanOid && cleanOid !== '-' ? `oid::${cleanOid}` : `${f.id}::row_${idx}`;
      const isFirst = !seenOrders.has(orderKey);
      if (isFirst) seenOrders.add(orderKey);
      if (!fOrders.has(orderKey)) fOrders.add(orderKey);

      const adm =
        Math.round(r * (totalPct / 100)) +
        (isFirst ? extraFlatOrder : 0) +
        extraFlatQty * qty;
      const pk = packingMode === 'per_order' ? (isFirst ? packFee : 0) : packFee * qty;
      const unitHpp = lookupChannelHpp(db, channelId, o.prod, o.vari, o);
      const totalHpp = unitHpp * qty;
      const m = r - adm - pk - totalHpp;
      if (unitHpp === 0) zeroCount++;

      qtyTotal += qty;
      rev += r;
      admin += adm;
      pack += pk;
      hpp += totalHpp;
      grossProfit += m;

      fQty += qty;
      fRev += r;
      fAdm += adm;
      fPack += pk;
      fHpp += totalHpp;
      fGrossProfit += m;
    });

    let fAds = 0;
    let fVoucher = 0;
    allMkt.forEach((item) => {
      if (usedMktIds.has(item.id)) return;
      if (item.fileId === f.id || ((!item.fileId || item.fileId === '__general__') && item.date === f.reportDate)) {
        const amt = Number(item.amount) || 0;
        const cat = item.category || 'ads';
        if (cat === 'voucher' || cat === 'giveaway') fVoucher += amt;
        else fAds += amt;
        usedMktIds.add(item.id);
      }
    });

    adsOnly += fAds;
    voucherOnly += fVoucher;
    const fMktTotal = fAds + fVoucher;
    perFileStats.push({
      id: f.id,
      reportDate: f.reportDate || '-',
      label: f.label || 'Laporan',
      orders: fOrders.size,
      qty: fQty,
      rev: fRev,
      admin: fAdm,
      pack: fPack,
      adsOnly: fAds,
      voucherOnly: fVoucher,
      ads: fMktTotal,
      payout: fRev - fAdm - fPack - fVoucher,
      hpp: fHpp,
      profit: fGrossProfit - fMktTotal
    });
  });

  if (!Array.isArray(selArr)) {
    allMkt.forEach((item) => {
      if (!usedMktIds.has(item.id)) {
        const amt = Number(item.amount) || 0;
        const cat = item.category || 'ads';
        if (cat === 'voucher' || cat === 'giveaway') voucherOnly += amt;
        else adsOnly += amt;
        usedMktIds.add(item.id);
      }
    });
  }

  const adsTotal = adsOnly + voucherOnly;
  const profit = grossProfit - adsTotal;

  return {
    ch,
    allFilesCount: files.length,
    selectedFilesCount: usedFiles.length,
    uniqueOrderCount: seenOrders.size,
    qtyTotal,
    rev,
    admin,
    pack,
    adsOnly,
    voucherOnly,
    ads: adsTotal,
    payout: rev - admin - pack - voucherOnly,
    hpp,
    profit,
    zeroCount,
    totalPct,
    perFileStats
  };
};

// =========================================================
// 2B. PURE-JS ZIP GENERATOR & DESKTOP APP PACKAGE BUILDER
// =========================================================
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

const calcCrc32 = (bytes) => {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const createZipBlob = (files) => {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach(({ path, content }) => {
    const nameBytes = encoder.encode(path);
    const dataBytes = content instanceof Uint8Array ? content : encoder.encode(String(content));
    const crc = calcCrc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const isExecutable = path.endsWith('.command') || path.endsWith('.sh');
    const unixMode = isExecutable ? 0o100755 : 0o100644;

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 0x0314, true); // Unix (3) + ZIP 2.0 (20) agar macOS membaca izin file
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, (unixMode << 16) >>> 0, true); // Set permission rwxr-xr-x untuk .command
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  });

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
};

const buildDesktopPackageFiles = (dbSnapshot, customTargetPath) => {
  const winDir = customTargetPath && customTargetPath.includes('\\')
    ? customTargetPath
    : 'C:\\Program Files\\EnzioKids Admin Studio';
  const macDir = customTargetPath && customTargetPath.startsWith('/')
    ? customTargetPath
    : '/Applications/EnzioKids Admin.app';

  const packageJson = JSON.stringify(
    {
      name: 'rexora-ledger-studio',
      productName: 'EnzioKids Admin',
      version: '6.3.3',
      description: 'EnzioKids Admin — Native Desktop Profit, Ads & Logistics Studio (Enzio Kids)',
      main: 'electron/main.js',
      scripts: {
        start: 'electron .',
        'build:win': 'electron-builder --win nsis',
        'build:mac': 'electron-builder --mac dmg'
      },
      devDependencies: {
        electron: '^33.2.0',
        'electron-builder': '^25.1.8'
      },
      build: {
        appId: 'com.enziokids.rexoraledger',
        productName: 'EnzioKids Admin',
        directories: { output: 'dist_installer' },
        files: ['electron/**/*', 'app/**/*', 'assets/**/*'],
        win: {
          target: [{ target: 'nsis', arch: ['x64'] }],
          icon: 'assets/icon.png'
        },
        nsis: {
          oneClick: false,
          allowToChangeInstallationDirectory: true,
          createDesktopShortcut: true,
          createStartMenuShortcut: true,
          shortcutName: 'EnzioKids Admin'
        },
        mac: {
          target: ['dmg', 'zip'],
          category: 'public.app-category.business',
          icon: 'assets/icon.png'
        }
      }
    },
    null,
    2
  );

  const electronMainJs = `const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(app.getPath('userData'), 'rexora_ledger_db.json');
let mainWindow = null;
let splashWindow = null;

function createSplashAndMain() {
  // 1. Frameless Splash Screen (Figma / Adobe style)
  splashWindow = new BrowserWindow({
    width: 440,
    height: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    webPreferences: { contextIsolation: true }
  });
  splashWindow.loadFile(path.join(__dirname, '../app/splash.html'));

  // 2. Native Standalone Desktop Window (No browser address bar)
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 880,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    title: 'EnzioKids Admin',
    backgroundColor: '#070B14',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '../app/index.html'));

  mainWindow.once('ready-to-show', () => {
    setTimeout(() => {
      if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
      mainWindow.show();
      mainWindow.focus();
    }, 1100);
  });
}

ipcMain.handle('rexora:load-db', () => {
  try {
    if (fs.existsSync(DB_PATH)) return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  } catch (_) {}
  return null;
});

ipcMain.handle('rexora:save-db', (_, data) => {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return { ok: true, path: DB_PATH };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

app.whenReady().then(createSplashAndMain);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
`;

  const electronPreloadJs = `const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rexoraNative', {
  platform: process.platform,
  loadDb: () => ipcRenderer.invoke('rexora:load-db'),
  saveDb: (data) => ipcRenderer.invoke('rexora:save-db', data)
});
`;

  const splashHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <style>
    body { margin: 0; height: 100vh; display: flex; align-items: center; justify-content: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: transparent; user-select: none; }
    .card { width: 400px; padding: 34px 28px; border-radius: 26px; background: linear-gradient(135deg, #0b1222 0%, #111b36 100%); border: 1px solid rgba(255,255,255,0.14); color: #fff; text-align: center; box-shadow: 0 28px 60px rgba(0,0,0,0.6); }
    .logo { width: 68px; height: 68px; margin: 0 auto 14px; border-radius: 20px; background: linear-gradient(135deg, #0ea5e9, #6366f1); display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 900; box-shadow: 0 12px 30px rgba(14,165,233,0.45); }
    h1 { margin: 0; font-size: 20px; letter-spacing: -0.02em; }
    p { margin: 6px 0 18px; font-size: 12px; color: #94a3b8; }
    .bar { height: 5px; border-radius: 99px; background: rgba(255,255,255,0.12); overflow: hidden; }
    .fill { height: 100%; width: 70%; border-radius: 99px; background: linear-gradient(90deg, #38bdf8, #34d399); animation: load 1.1s ease-in-out infinite; }
    @keyframes load { 0% { transform: translateX(-100%); } 100% { transform: translateX(150%); } }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">RX</div>
    <h1>EnzioKids Admin Studio</h1>
    <p>Memuat Workspace Multi-Channel &amp; Database Lokal...</p>
    <div class="bar"><div class="fill"></div></div>
  </div>
</body>
</html>`;

  const appIndexHtml = `<!DOCTYPE html>
<html lang="id" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>EnzioKids Admin — Native Desktop App</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace']
          }
        }
      }
    };
  </script>
  <script src="https://unpkg.com/react@18/umd/react.production.min.js" crossorigin></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js" crossorigin></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js" crossorigin></script>
  <script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js" crossorigin></script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #070B14; color: #e2e8f0; }
    .drag-region { -webkit-app-region: drag; }
    .no-drag { -webkit-app-region: no-drag; }
  </style>
</head>
<body>
  <div class="drag-region flex h-9 w-full items-center justify-between border-b border-white/10 bg-slate-950/90 px-4 text-[11px] font-bold text-slate-200 select-none">
    <span>EnzioKids Admin — Full React Standalone Desktop App</span>
    <span id="rx-storage-mode" class="no-drag rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] text-emerald-400">Loading Snapshot...</span>
  </div>
  <div id="root"></div>

  <script type="text/babel">
    const { useState, useEffect, useMemo, useRef } = React;

    const rp = (n) => Math.round(Number(n) || 0).toLocaleString('id-ID');
    const fmtSigned = (n) => {
      const v = Math.round(Number(n) || 0);
      return (v < 0 ? '-Rp ' : 'Rp ') + Math.abs(v).toLocaleString('id-ID');
    };
    const normText = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const classifyShip = (st) => {
      const s = String(st || '').toLowerCase();
      if (s.includes('batal') || s.includes('cancel') || s.includes('belum bayar') || s.includes('unpaid')) return 'cancelled';
      if (s.includes('perlu dikirim') || s.includes('to ship') || s.includes('sedang dikemas') || s.includes('menunggu pengiriman') || s.includes('awaiting')) return 'need_ship';
      return 'shipped';
    };

    function DesktopReactDashboard({ initialDb }) {
      const [db, setDb] = useState(initialDb);
      const [activeChannel, setActiveChannel] = useState(initialDb.activeChannel || Object.keys(initialDb.channels || {})[0] || 'shopee_enzio');
      const [activePage, setActivePage] = useState('overview');
      const [darkMode, setDarkMode] = useState(true);
      const [orderSearch, setOrderSearch] = useState('');
      const [shipFilter, setShipFilter] = useState('all');
      const fileRef = useRef(null);

      useEffect(() => {
        document.documentElement.classList.toggle('dark', darkMode);
      }, [darkMode]);

      useEffect(() => {
        try { localStorage.setItem('rexora_desktop_react_db', JSON.stringify(db)); } catch (_) {}
        if (window.enziokidsNative && typeof window.enziokidsNative.saveDb === 'function') {
          window.enziokidsNative.saveDb(db);
          const badge = document.getElementById('rx-storage-mode');
          if (badge) badge.textContent = 'Native Electron DB Synced';
        } else {
          const badge = document.getElementById('rx-storage-mode');
          if (badge) badge.textContent = 'Standalone Window + seed_db.json';
        }
      }, [db]);

      const channels = db.channels || {};
      const ch = channels[activeChannel] || Object.values(channels)[0] || { id: 'default', name: 'Channel', short: 'Channel', adminPct: 26, programPct: 0, packingFee: 1250, packingMode: 'per_qty', color: '#3b82f6' };
      const files = (db.filesByChannel && db.filesByChannel[ch.id]) || [];
      const hppMap = (db.hppByChannel && db.hppByChannel[ch.id]) || {};
      const adsList = (db.adsByChannel && db.adsByChannel[ch.id]) || [];

      const stats = useMemo(() => {
        const totalPct = (Number(ch.adminPct) || 0) + (Number(ch.programPct) || 0);
        const packFee = Number(ch.packingFee) || 0;
        let rev = 0, qtyTotal = 0, admin = 0, pack = 0, hpp = 0, gross = 0, zeroCount = 0;
        const rows = [];
        const seenOrd = new Set();

        files.forEach((f) => {
          (f.orders || []).forEach((o, idx) => {
            if (classifyShip(o.status) === 'cancelled') return;
            const qty = Math.max(1, Number(o.qty) || 1);
            const r = Number(o.rev) || 0;
            const oid = String(o.orderId || '').trim();
            const oKey = oid && oid !== '-' ? 'oid::' + oid : f.id + '::' + idx;
            const isFirst = !seenOrd.has(oKey);
            if (isFirst) seenOrd.add(oKey);
            const adm = Math.round(r * (totalPct / 100));
            const pk = (ch.packingMode || 'per_qty') === 'per_order' ? (isFirst ? packFee : 0) : packFee * qty;
            const k = (o.prod || '') + '|||' + (o.vari || '-');
            let uHpp = Number(hppMap[k] && hppMap[k].hpp) || 0;
            if (!uHpp) {
              const sib = Object.values(hppMap).find((x) => normText(x.prod) === normText(o.prod) && normText(x.vari) === normText(o.vari) && Number(x.hpp) > 0);
              if (sib) uHpp = Number(sib.hpp) || 0;
            }
            if (!uHpp) zeroCount++;
            const tHpp = uHpp * qty;
            const m = r - adm - pk - tHpp;
            rev += r; qtyTotal += qty; admin += adm; pack += pk; hpp += tHpp; gross += m;
            rows.push({ ...o, reportDate: f.reportDate, shipCat: classifyShip(o.status), qty, rev: r, admin: adm, pack: pk, unitHpp: uHpp, totalHpp: tHpp, profit: m });
          });
        });

        const adsTotal = adsList.reduce((s, a) => s + (Number(a.amount) || 0), 0);
        const profit = gross - adsTotal;
        return { rows, rev, qtyTotal, orders: seenOrd.size, admin, pack, hpp, adsTotal, profit, zeroCount, marginPct: rev > 0 ? (profit / rev) * 100 : 0 };
      }, [ch, files, hppMap, adsList]);

      const handleImportFile = async (file) => {
        if (!file || !window.XLSX) return;
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
        const raw = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        const orders = raw.map((row) => {
          const qty = Math.max(1, Number(row['Jumlah'] || row['Qty'] || row['Quantity'] || 1) || 1);
          const rev = Number(String(row['Subtotal Pesanan'] || row['Total Harga Produk'] || row['Pendapatan'] || '0').replace(/[^0-9.-]/g, '')) || 0;
          return {
            orderId: String(row['No. Pesanan'] || row['Order ID'] || '-').trim() || '-',
            status: String(row['Status Pesanan'] || row['Order Status'] || 'Selesai').trim(),
            prod: String(row['Nama Produk'] || row['Product Name'] || '').trim(),
            vari: String(row['Nama Variasi'] || row['Variation'] || '-').trim() || '-',
            qty,
            rev
          };
        }).filter((x) => x.prod || x.orderId !== '-');
        const fid = 'f_' + Date.now();
        setDb((prev) => ({
          ...prev,
          filesByChannel: {
            ...(prev.filesByChannel || {}),
            [ch.id]: [{ id: fid, reportDate: new Date().toISOString().slice(0, 10), label: file.name, orders }, ...((prev.filesByChannel && prev.filesByChannel[ch.id]) || [])]
          }
        }));
      };

      const filteredOrders = stats.rows.filter((r) => {
        if (shipFilter !== 'all' && r.shipCat !== shipFilter) return false;
        if (orderSearch && !(r.orderId + ' ' + r.prod + ' ' + r.vari).toLowerCase().includes(orderSearch.toLowerCase())) return false;
        return true;
      });

      return (
        <div className="flex min-h-[calc(100vh-2.25rem)] bg-slate-100 text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
          <aside className="w-60 shrink-0 border-r border-slate-200 bg-white/80 p-4 dark:border-white/10 dark:bg-slate-950/70">
            <div className="mb-4 text-sm font-extrabold">{(db.brand && db.brand.name) || 'EnzioKids'} Studio</div>
            <div className="space-y-1 text-xs">
              {[
                { id: 'overview', lbl: 'Overview' },
                { id: 'orders', lbl: 'Orders (' + stats.orders + ')' },
                { id: 'hpp', lbl: 'Data Modal HPP (' + Object.keys(hppMap).length + ')' },
                { id: 'ads', lbl: 'Iklan & Voucher (' + adsList.length + ')' }
              ].map((m) => (
                <button key={m.id} onClick={() => setActivePage(m.id)} className={'block w-full rounded-xl px-3 py-2 text-left font-semibold ' + (activePage === m.id ? 'bg-sky-500/15 text-sky-500 font-bold' : 'opacity-75 hover:opacity-100')}>
                  {m.lbl}
                </button>
              ))}
            </div>
            <div className="mt-5 mb-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60">Sales Channels</div>
            <div className="space-y-1 text-xs">
              {Object.values(channels).map((c) => (
                <button key={c.id} onClick={() => setActiveChannel(c.id)} className={'flex w-full items-center justify-between rounded-xl px-3 py-2 font-semibold ' + (c.id === ch.id ? 'bg-sky-600 text-white' : 'opacity-75 hover:opacity-100')}>
                  <span className="truncate">{c.short || c.name}</span>
                  <span className="font-mono text-[10px]">{c.adminPct}%</span>
                </button>
              ))}
            </div>
          </aside>

          <main className="flex-1 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-extrabold">{ch.name}</h1>
                <p className="text-xs opacity-70">Full React App • Data tersinkronisasi dari seed_db.json</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setDarkMode(!darkMode)} className="rounded-xl border border-slate-500/20 px-3 py-1.5 text-xs font-bold">{darkMode ? 'Light' : 'Dark'}</button>
                <button onClick={() => fileRef.current && fileRef.current.click()} className="rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-bold text-white">+ Upload Excel / CSV</button>
                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { if (e.target.files[0]) handleImportFile(e.target.files[0]); e.target.value = ''; }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-500/15 bg-white/70 p-4 dark:bg-slate-900/60"><div className="text-xs opacity-70">Omzet Kotor</div><div className="mt-1 font-mono text-lg font-extrabold">Rp {rp(stats.rev)}</div></div>
              <div className="rounded-2xl border border-slate-500/15 bg-white/70 p-4 dark:bg-slate-900/60"><div className="text-xs opacity-70">Total HPP</div><div className="mt-1 font-mono text-lg font-extrabold">Rp {rp(stats.hpp)}</div></div>
              <div className="rounded-2xl border border-slate-500/15 bg-white/70 p-4 dark:bg-slate-900/60"><div className="text-xs opacity-70">Iklan & Voucher</div><div className="mt-1 font-mono text-lg font-extrabold">Rp {rp(stats.adsTotal)}</div></div>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4"><div className="text-xs text-emerald-500 font-bold">Net Profit ({stats.marginPct.toFixed(1)}%)</div><div className="mt-1 font-mono text-lg font-extrabold text-emerald-500">{fmtSigned(stats.profit)}</div></div>
            </div>

            {activePage === 'hpp' ? (
              <div className="rounded-2xl border border-slate-500/15 bg-white/70 p-4 dark:bg-slate-900/60">
                <h2 className="text-sm font-extrabold mb-3">Data Modal HPP ({Object.keys(hppMap).length} SKU)</h2>
                <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-slate-500/20"><th className="p-2">No</th><th className="p-2">Produk</th><th className="p-2">Variasi</th><th className="p-2 text-right">HPP (Rp)</th></tr></thead><tbody>{Object.entries(hppMap).map(([k, v], i) => (<tr key={k} className="border-b border-slate-500/10"><td className="p-2 font-mono">{i + 1}</td><td className="p-2 font-semibold">{v.prod}</td><td className="p-2 opacity-75">{v.vari}</td><td className="p-2 text-right font-mono">Rp {rp(v.hpp)}</td></tr>))}</tbody></table></div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-500/15 bg-white/70 p-4 dark:bg-slate-900/60">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5 text-xs">
                    {['all', 'need_ship', 'shipped'].map((sf) => (
                      <button key={sf} onClick={() => setShipFilter(sf)} className={'rounded-lg px-2.5 py-1 font-bold ' + (shipFilter === sf ? 'bg-sky-600 text-white' : 'border border-slate-500/20')}>{sf === 'all' ? 'Semua' : sf === 'need_ship' ? 'Perlu Dikirim' : 'Sudah Dikirim'}</button>
                    ))}
                  </div>
                  <input value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} placeholder="Cari order / produk..." className="rounded-xl border border-slate-500/20 bg-transparent px-3 py-1 text-xs" />
                </div>
                <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-slate-500/20"><th className="p-2">Order ID</th><th className="p-2">Status</th><th className="p-2">Produk</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Total</th><th className="p-2 text-right">Margin</th></tr></thead><tbody>{filteredOrders.map((r, i) => (<tr key={i} className="border-b border-slate-500/10"><td className="p-2 font-mono">{r.orderId}</td><td className="p-2 font-semibold">{r.status}</td><td className="p-2">{r.prod} ({r.vari})</td><td className="p-2 text-right font-mono">{r.qty}</td><td className="p-2 text-right font-mono">Rp {rp(r.rev)}</td><td className={'p-2 text-right font-mono font-bold ' + (r.profit < 0 ? 'text-rose-500' : 'text-emerald-500')}>{fmtSigned(r.profit)}</td></tr>))}</tbody></table></div>
              </div>
            )}
          </main>
        </div>
      );
    }

    (async function boot() {
      let dbData = null;
      if (window.enziokidsNative && typeof window.enziokidsNative.loadDb === 'function') {
        dbData = await window.enziokidsNative.loadDb();
      }
      if (!dbData) {
        try { dbData = JSON.parse(localStorage.getItem('rexora_desktop_react_db') || 'null'); } catch (_) {}
      }
      if (!dbData) {
        try { dbData = await fetch('./seed_db.json').then((r) => r.json()); } catch (_) { dbData = { channels: {} }; }
      }
      ReactDOM.createRoot(document.getElementById('root')).render(<DesktopReactDashboard initialDb={dbData} />);
    })();
  </script>
</body>
</html>`;

  const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0ea5e9"/>
      <stop offset="55%" stop-color="#2563eb"/>
      <stop offset="100%" stop-color="#4f46e5"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="60" fill="url(#g)"/>
  <text x="128" y="152" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="96" font-weight="900">RX</text>
</svg>`;

  const installWindowsBat = `@echo off
setlocal enabledelayedexpansion
title Installer - EnzioKids Admin Desktop App
echo ===============================================================
echo   REXORA LEDGER v6.3 STUDIO - WINDOWS APP INSTALLER
echo   Mode: Standalone Desktop Window (Seperti Figma / Adobe)
echo ===============================================================
echo.
set "DEFAULT_DIR=${winDir}"
set /p "TARGET_DIR=Lokasi Instalasi [%DEFAULT_DIR%]: "
if "%TARGET_DIR%"=="" set "TARGET_DIR=%DEFAULT_DIR%"

echo.
echo [1/3] Membuat folder instalasi di "%TARGET_DIR%"...
if not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%"
xcopy "%~dp0*" "%TARGET_DIR%\\" /E /I /Y >nul

echo [2/3] Membuat Launcher Standalone Desktop Window...
(
  echo @echo off
  echo cd /d "%TARGET_DIR%"
  echo where npm ^>nul 2^>nul
  echo if %%errorlevel%%==0 ^(
  echo   if exist "node_modules\\electron" ^(
  echo     start "" /b npm start
  echo     exit /b
  echo   ^)
  echo ^)
  echo set "APP_URL=file:///%TARGET_DIR:\\=/%/app/index.html"
  echo if exist "%%ProgramFiles%%\\Google\\Chrome\\Application\\chrome.exe" ^(
  echo   start "" "%%ProgramFiles%%\\Google\\Chrome\\Application\\chrome.exe" --app="%%APP_URL%%" --window-size=1400,880
  echo ^) else if exist "%%ProgramFiles(x86)%%\\Microsoft\\Edge\\Application\\msedge.exe" ^(
  echo   start "" "%%ProgramFiles(x86)%%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%%APP_URL%%" --window-size=1400,880
  echo ^) else ^(
  echo   start "" "%%APP_URL%%"
  echo ^)
) > "%TARGET_DIR%\\Launch_EnzioKids.bat"

echo [3/3] Membuat App Icon Shortcut di Desktop...
powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\\EnzioKids Admin.lnk'); $sc.TargetPath = '%TARGET_DIR%\\Launch_EnzioKids.bat'; $sc.WorkingDirectory = '%TARGET_DIR%'; $sc.WindowStyle = 7; $sc.Description = 'EnzioKids Admin Desktop Studio'; $sc.Save()"

echo.
echo ===============================================================
echo   INSTALASI SELESAI!
echo   App Icon "EnzioKids Admin" sudah muncul di Desktop Anda.
echo   Klik ikon tersebut untuk membuka jendela aplikasi mandiri.
echo ===============================================================
pause
`;

  const installMacCommand = `#!/bin/bash
# ===============================================================
# REXORA LEDGER v6.3 STUDIO — macOS APP INSTALLER (.app Bundle)
# ===============================================================
SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
DEFAULT_APP="${macDir}"

echo "==============================================================="
echo "  REXORA LEDGER v6.3 STUDIO — macOS INSTALLER"
echo "  Membuat Aplikasi Native (.app) di Applications / Custom Path"
echo "==============================================================="
read -p "Lokasi Instalasi [${macDir}]: " USER_APP
APP_BUNDLE="\${USER_APP:-$DEFAULT_APP}"

mkdir -p "$APP_BUNDLE/Contents/MacOS"
mkdir -p "$APP_BUNDLE/Contents/Resources/project"
cp -R "$SRC_DIR"/* "$APP_BUNDLE/Contents/Resources/project/" 2>/dev/null || true

cat << 'EOF' > "$APP_BUNDLE/Contents/Info.plist"
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>EnzioKids Admin</string>
  <key>CFBundleDisplayName</key><string>EnzioKids Admin</string>
  <key>CFBundleIdentifier</key><string>com.enziokids.rexoraledger</string>
  <key>CFBundleVersion</key><string>6.3.3</string>
  <key>CFBundleExecutable</key><string>EnzioKidsLauncher</string>
  <key>CFBundlePackageType</key><string>APPL</string>
</dict>
</plist>
EOF

cat << 'EOF' > "$APP_BUNDLE/Contents/MacOS/EnzioKidsLauncher"
#!/bin/bash
PROJ_DIR="$(dirname "$0")/../Resources/project"
if [ -d "$PROJ_DIR/node_modules/electron" ]; then
  cd "$PROJ_DIR" && npm start &
  exit 0
fi
APP_URL="file://$PROJ_DIR/app/index.html"
if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="$APP_URL" --window-size=1400,880
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -na "Microsoft Edge" --args --app="$APP_URL" --window-size=1400,880
else
  open "$APP_URL"
fi
EOF

chmod +x "$APP_BUNDLE/Contents/MacOS/EnzioKidsLauncher"
echo ""
echo "INSTALASI SELESAI! Aplikasi terpasang di: $APP_BUNDLE"
echo "App Icon sekarang muncul di Applications / Launchpad."
open "$(dirname "$APP_BUNDLE")"
`;

  const buildWinExeBat = `@echo off
cd /d "%~dp0"
echo Membangun Installer Resmi Windows (.exe NSIS) dengan Electron Builder...
call npm install
call npm run build:win
echo.
echo File installer .exe tersedia di folder dist_installer\\
explorer dist_installer
pause
`;

  const buildMacDmgCmd = `#!/bin/bash
cd "$(dirname "$0")" || exit 1
echo "Membangun Installer Resmi macOS (.dmg) dengan Electron Builder..."
npm install
npm run build:mac
echo "File installer .dmg tersedia di folder dist_installer/"
open dist_installer
`;

  const readmeTxt = `REXORA LEDGER v6.3 STUDIO — PANDUAN INSTALASI DESKTOP APP
============================================================

Paket folder ini dirancang agar EnzioKids Admin berjalan sebagai
APLIKASI DESKTOP MANDIRI (seperti membuka Figma atau Adobe —
tanpa tab browser dan tanpa address bar) serta memunculkan
App Icon di Windows maupun macOS.

--- AUTO DATABASE SAVE LOKAL ---
• Di dalam aplikasi dashboard, klik tombol "Hubungkan File DB Lokal"
  (di Topbar / Settings) untuk memilih file JSON di folder lokal Anda.
  Setiap ada perubahan (HPP, Orders, Iklan/Voucher, Settings, Channel),
  database akan otomatis tersimpan langsung ke file lokal tersebut!
• Folder paket .ZIP ini juga menyertakan struktur folder database/
  dan database/hpp_per_channel/ siap pakai.

--- CARA 1: INSTALASI INSTAN (TANPA NODE.JS) ---
• WINDOWS:
  Klik 2x file "INSTALL_WINDOWS.bat".
  Anda bisa memilih folder instalasi custom (default: ${winDir}).
  Otomatis membuat App Icon "EnzioKids Admin" di Desktop.

• macOS:
  Klik 2x file "INSTALL_MAC.command".
  Otomatis membuat aplikasi native "EnzioKids Admin.app" di
  /Applications (atau folder custom pilihan Anda).

--- CARA 2: BUILD INSTALLER RESMI (.EXE / .DMG VIA ELECTRON) ---
Jika ingin menghasilkan file installer resmi "EnzioKids Admin Setup.exe"
(Windows) atau "EnzioKids Admin.dmg" (macOS) berbasis Electron:
1. Pastikan Node.js (https://nodejs.org) sudah terpasang.
2. Windows: Klik 2x "BUILD_INSTALLER_EXE_DMG.bat"
   macOS  : Klik 2x "BUILD_INSTALLER_MAC.command"
3. File installer siap distribusi akan muncul di folder "dist_installer/".
`;

  const hppSubFiles = Object.entries(dbSnapshot.hppByChannel || {}).map(([cid, hppMap]) => {
    const safeCid = String(cid).replace(/[^a-zA-Z0-9_-]/g, '_');
    return {
      path: `EnzioKids-Ledger-Desktop/database/hpp_per_channel/hpp_${safeCid}.json`,
      content: JSON.stringify(hppMap, null, 2)
    };
  });

  return [
    { path: 'EnzioKids-Ledger-Desktop/package.json', content: packageJson },
    { path: 'EnzioKids-Ledger-Desktop/electron/main.js', content: electronMainJs },
    { path: 'EnzioKids-Ledger-Desktop/electron/preload.js', content: electronPreloadJs },
    { path: 'EnzioKids-Ledger-Desktop/app/index.html', content: appIndexHtml },
    { path: 'EnzioKids-Ledger-Desktop/app/splash.html', content: splashHtml },
    { path: 'EnzioKids-Ledger-Desktop/app/seed_db.json', content: JSON.stringify(dbSnapshot, null, 2) },
    { path: 'EnzioKids-Ledger-Desktop/database/rexora_local_db.json', content: JSON.stringify(dbSnapshot, null, 2) },
    ...hppSubFiles,
    { path: 'EnzioKids-Ledger-Desktop/assets/icon.svg', content: iconSvg },
    { path: 'EnzioKids-Ledger-Desktop/INSTALL_WINDOWS.bat', content: installWindowsBat },
    { path: 'EnzioKids-Ledger-Desktop/INSTALL_MAC.command', content: installMacCommand },
    { path: 'EnzioKids-Ledger-Desktop/BUILD_INSTALLER_EXE_DMG.bat', content: buildWinExeBat },
    { path: 'EnzioKids-Ledger-Desktop/BUILD_INSTALLER_MAC.command', content: buildMacDmgCmd },
    { path: 'EnzioKids-Ledger-Desktop/README_CARA_INSTALL.txt', content: readmeTxt }
  ];
};

// =========================================================
// 3. CUSTOM CHART TOOLTIPS
// =========================================================
const CustomChartTooltip = ({ active, payload, label, darkMode }) => {
  if (!active || !payload || !payload.length) return null;
  const title = payload[0]?.payload?.fullLabel || label || payload[0]?.name;
  return (
    <div
      className={`max-w-[280px] rounded-xl border px-3 py-2.5 text-xs ${
        darkMode
          ? 'border-slate-700/80 bg-slate-900/95 text-slate-100 shadow-xl backdrop-blur-md'
          : 'border-slate-300 bg-white text-slate-900 shadow-lg'
      }`}
    >
      {title && <div className="mb-1.5 font-bold leading-snug">{title}</div>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 opacity-80">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color || entry.payload?.color || '#3B82F6' }} />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-bold tabular-nums">{formatRpSigned(entry.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const RichAnalyticsTooltip = ({ active, payload, darkMode }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload || {};
  return (
    <div
      className={`rounded-xl border px-3 py-2.5 text-xs ${
        darkMode
          ? 'border-slate-700/80 bg-slate-900/95 text-slate-100 shadow-xl backdrop-blur-md'
          : 'border-slate-300 bg-white text-slate-900 shadow-lg'
      }`}
    >
      <div className="mb-1.5 font-bold">{item.label || item.name}</div>
      <div className="space-y-0.5 font-mono text-[11px] tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="opacity-75">Volume:</span>
          <span className="font-bold">{rp(item.qty)} pcs</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="opacity-75">Omzet:</span>
          <span className="font-bold text-emerald-500">Rp {rp(item.rev)}</span>
        </div>
        {item.sharePct !== undefined && (
          <div className="flex justify-between gap-4">
            <span className="opacity-75">Share:</span>
            <span className="font-bold text-blue-500">{Number(item.sharePct).toFixed(1)}%</span>
          </div>
        )}
      </div>
    </div>
  );
};

// =========================================================
// 3B. PINK SPARKLE CURSOR OVERLAY (60FPS CANVAS)
// =========================================================
const PinkSparkleCursor = ({ enabled }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = null;
    let particles = [];
    let lastSpawn = 0;
    const colors = ['#FF4FA3', '#F472B6', '#FB7185', '#FBCFE8', '#EC4899', '#FFFFFF'];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const spawn = (x, y, count = 2, burst = false) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = burst ? 1.2 + Math.random() * 2.8 : 0.3 + Math.random() * 1.1;
        particles.push({
          x: x + (Math.random() - 0.5) * (burst ? 6 : 10),
          y: y + (Math.random() - 0.5) * (burst ? 6 : 10),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + (burst ? -0.3 : 0.35),
          size: burst ? 4.5 + Math.random() * 5 : 3 + Math.random() * 4.5,
          life: 1,
          decay: burst ? 0.024 + Math.random() * 0.015 : 0.028 + Math.random() * 0.02,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.14,
          isStar: Math.random() > 0.3
        });
      }
      if (particles.length > 140) particles = particles.slice(-140);
    };

    const onMove = (e) => {
      const now = performance.now();
      if (now - lastSpawn > 16) {
        spawn(e.clientX, e.clientY, 2, false);
        lastSpawn = now;
      }
    };

    const onClick = (e) => {
      spawn(e.clientX, e.clientY, 12, true);
    };

    const drawStar = (cx, cy, r, rot, color, alpha) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.shadowColor = '#EC4899';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const innerA = a + Math.PI / 4;
        const ox = Math.cos(a) * r;
        const oy = Math.sin(a) * r;
        const ix = Math.cos(innerA) * (r * 0.28);
        const iy = Math.sin(innerA) * (r * 0.28);
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.life -= p.decay;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        const alpha = Math.max(0, p.life);
        if (p.isStar) {
          drawStar(p.x, p.y, p.size * (0.45 + 0.55 * p.life), p.rotation, p.color, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillStyle = p.color;
          ctx.shadowColor = '#F472B6';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1, p.size * 0.35 * p.life), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onClick, { passive: true });
    animId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onClick);
      if (animId) cancelAnimationFrame(animId);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[9999] h-full w-full" />;
};

// =========================================================
// 4. MAIN APPLICATION COMPONENT
// =========================================================
export default function App() {
  const [db, setDb] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.channels && parsed.hppByChannel && parsed.filesByChannel) {
          return hydrateMasterPricesFromOrders(parsed).db;
        }
      }
    } catch (_) {}
    return hydrateMasterPricesFromOrders(createSeedDb()).db;
  });

  // UI Navigation & Theme State
  const [activeChannel, setActiveChannel] = useState(() => db.activeChannel || 'shopee_enzio');
  const [activePage, setActivePage] = useState('overview');
  const [selectedFileId, setSelectedFileId] = useState('__all__');
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.body.className = darkMode
      ? 'bg-[#070B14] text-slate-100 antialiased'
      : 'bg-[#F4F6F9] text-slate-900 antialiased';
  }, [darkMode]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState(() =>
    new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  );

  // Table Filters & Search
  const [orderSearch, setOrderSearch] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const [hppSearch, setHppSearch] = useState('');
  const [filterOrderZero, setFilterOrderZero] = useState(false);
  const [filterOrderNeg, setFilterOrderNeg] = useState(false);
  const [filterHppZero, setFilterHppZero] = useState(false);
  const [filterPriceZero, setFilterPriceZero] = useState(false);
  const [filterShipStatus, setFilterShipStatus] = useState('all');

  // Add HPP & Harga Jual Inline Form
  const [showAddHpp, setShowAddHpp] = useState(false);
  const [newHpp, setNewHpp] = useState({ prod: '', vari: '', storePrice: '', hpp: '' });

  // Ads, Voucher & Giveaway Form State
  const todayIso = new Date().toISOString().slice(0, 10);
  const [adForm, setAdForm] = useState({
    category: 'ads',
    date: todayIso,
    fileId: '__general__',
    campaign: '',
    amount: '',
    recipientName: '',
    igHandle: '',
    voucherCode: '',
    claimStatus: 'pending'
  });
  const [adCategoryFilter, setAdCategoryFilter] = useState('all');
  const [selectedGiveawayCard, setSelectedGiveawayCard] = useState(null);

  // Top 8 Product Detail Modal State
  const [selectedProductModal, setSelectedProductModal] = useState(null);
  const [statusInfoPopup, setStatusInfoPopup] = useState(null);

  // Store Comparison Filter State
  const [compareChannelId, setCompareChannelId] = useState('__all__');

  // Custom Fee Draft per Channel (in Settings)
  const [customFeeDrafts, setCustomFeeDrafts] = useState({});

  // Brand Logo Error fallback
  const [logoImgError, setLogoImgError] = useState(false);

  // PDF Preview Modal State
  const [pdfPreview, setPdfPreview] = useState(null);

  // Add New Sales Channel Form State (in Settings)
  const [newChannelForm, setNewChannelForm] = useState({
    name: '',
    short: '',
    platform: 'Shopee',
    color: '#EE4D2D',
    adminPct: '26',
    packingFee: '1250'
  });

  // Upload Metadata State
  const [uploadDate, setUploadDate] = useState(todayIso);
  const [uploadLabel, setUploadLabel] = useState('');

  // Period Modes
  const [analysisPeriod, setAnalysisPeriod] = useState('all');
  const [recapPeriod, setRecapPeriod] = useState('all');
  const [regionChartMetric, setRegionChartMetric] = useState('qty');

  // Date Range Filter State
  const [dateRange, setDateRange] = useState({ from: '', to: '' });

  // Pricing Calculator & Margin Simulator State
  const [pricingSim, setPricingSim] = useState({
    mode: 'target',
    hpp: 35000,
    targetType: 'rp',
    targetValue: 15000,
    sellingPrice: 85000,
    voucherRp: 2000,
    acosPct: 5,
    qtyPerOrder: 1
  });

  // Excel SheetJS Loading State
  const [excelLoading, setExcelLoading] = useState(false);

  // Web Auth, Keyword Category Filter & GitHub Cloud Auto-Sync State
  const [authSession, setAuthSession] = useState(() => getSavedSession());
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [ghSyncConfig, setGhSyncConfig] = useState(() => consumeShareAutoConnectFromHash() || getGitHubSyncConfig());
  const [ghSyncOpen, setGhSyncOpen] = useState(false);
  const [ghSyncState, setGhSyncState] = useState({ status: 'idle', message: '', lastSyncedAt: null });
  const ghSyncShaRef = useRef(null);
  const ghCommitShaRef = useRef(null);
  const ghPullDoneRef = useRef(false);
  const ghSkipNextPushRef = useRef(false);
  const [fbSyncConfig, setFbSyncConfig] = useState(() => consumeFirebaseShareFromHash() || getFirebaseSyncConfig());
  const [fbSyncState, setFbSyncState] = useState({ status: 'idle', message: '', lastSyncedAt: null });
  const fbRevRef = useRef(null);
  const fbPullDoneRef = useRef(false);
  const fbSkipNextPushRef = useRef(false);
  const [authForm, setAuthForm] = useState(() => ({
    username: getStoredAuthConfig().username || 'admin',
    currentPassword: '',
    newPassword: ''
  }));

  // App Icon Desktop Launcher & Installer Wizard State (open directly to dashboard on web)
  const [appViewMode, setAppViewMode] = useState('dashboard'); // 'desktop' | 'dashboard'
  const [launchingSplash, setLaunchingSplash] = useState(false);
  const [splashProgress, setSplashProgress] = useState(0);
  const [installerOpen, setInstallerOpen] = useState(false);
  const [installStep, setInstallStep] = useState(1); // 1: Welcome, 2: License, 3: Custom Path, 4: Installing, 5: Done
  const [installOs, setInstallOs] = useState('windows'); // 'windows' | 'macos'
  const [installPath, setInstallPath] = useState('C:\\Program Files\\EnzioKids Admin Studio');
  const [installOptions, setInstallOptions] = useState({
    desktopShortcut: true,
    startMenu: true,
    portableDb: true,
    launchAfter: true,
    agreeLicense: true
  });
  const [installProgress, setInstallProgress] = useState(0);
  const [installLogs, setInstallLogs] = useState([]);
  const [isInstalled, setIsInstalled] = useState(() => {
    try {
      return Boolean(localStorage.getItem('rexora_installed_path'));
    } catch (_) {
      return false;
    }
  });
  const [installedPathSaved, setInstalledPathSaved] = useState(() => {
    try {
      return localStorage.getItem('rexora_installed_path') || '';
    } catch (_) {
      return '';
    }
  });
  const [folderBrowserOpen, setFolderBrowserOpen] = useState(false);
  const [browserSelectedPath, setBrowserSelectedPath] = useState('C:\\Program Files');
  const [newFolderName, setNewFolderName] = useState('');
  const [customFolders, setCustomFolders] = useState([
    'C:\\Program Files',
    'C:\\Users\\Admin\\Desktop',
    'C:\\Users\\Admin\\Documents',
    'D:\\Aplikasi',
    'D:\\Bisnis\\EnzioKids',
    '/Applications',
    '/Users/admin/Documents'
  ]);

  // Toast Notifications
  const [toasts, setToasts] = useState([]);

  const showToast = (msg, type = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, msg: String(msg || ''), type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 2800);
  };

  const ensureSheetJsLoaded = () =>
    new Promise((resolve, reject) => {
      if (typeof window !== 'undefined' && window.XLSX) {
        return resolve(window.XLSX);
      }
      const existing = document.querySelector('script[data-sheetjs-loader="1"]');
      if (existing) {
        existing.addEventListener('load', () =>
          window.XLSX ? resolve(window.XLSX) : reject(new Error('SheetJS gagal dimuat'))
        );
        existing.addEventListener('error', () => reject(new Error('Gagal mengunduh pustaka SheetJS')));
        return;
      }
      const timer = setTimeout(() => {
        if (window.XLSX) resolve(window.XLSX);
        else reject(new Error('Waktu habis memuat pustaka Excel — coba gunakan file .csv atau periksa koneksi'));
      }, 4500);
      const script = document.createElement('script');
      script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      script.async = true;
      script.dataset.sheetjsLoader = '1';
      script.onload = () => {
        clearTimeout(timer);
        window.XLSX ? resolve(window.XLSX) : reject(new Error('SheetJS tidak tersedia'));
      };
      script.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Gagal memuat pustaka Excel (.xlsx)'));
      };
      document.head.appendChild(script);
    });

  // Auto Local File Database Handle & Status
  const [localDbHandle, setLocalDbHandle] = useState(null);
  const [localDbFileName, setLocalDbFileName] = useState('');
  const [autoSaveStatus, setAutoSaveStatus] = useState('local_storage'); // 'local_storage' | 'saving' | 'file_synced' | 'needs_permission'
  const isFirstRenderRef = useRef(true);
  const csvInputRef = useRef(null);
  const restoreInputRef = useRef(null);
  const masterExcelInputRef = useRef(null);
  const [masterImporting, setMasterImporting] = useState(false);

  const th = useMemo(
    () =>
      darkMode
        ? {
            canvas: 'bg-[#070B14] text-slate-100',
            sidebar: 'border-white/[0.08] bg-slate-950/65 text-slate-100',
            topbar: 'border-white/[0.08] bg-slate-950/60 text-slate-100',
            card: 'border-white/[0.09] bg-slate-900/55 text-slate-100 backdrop-blur-xl shadow-[0_12px_32px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)]',
            subCard: 'border-white/[0.07] bg-slate-900/45 text-slate-100 backdrop-blur-md',
            input:
              'border-white/10 bg-slate-900/75 text-slate-100 placeholder-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20',
            thead: 'border-white/10 bg-slate-900/70 text-slate-400',
            trHover: 'border-white/[0.06] hover:bg-white/[0.04]',
            muted: 'text-slate-400',
            btnSoft:
              'border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/[0.11]',
            btnPrimary:
              'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/20 hover:from-sky-400 hover:to-indigo-500'
          }
        : {
            canvas: 'bg-[#F4F6F9] text-slate-900',
            sidebar: 'border-slate-200 bg-white text-slate-900 shadow-xs',
            topbar: 'border-slate-200 bg-white text-slate-900 shadow-xs',
            card: 'border-slate-200 bg-white text-slate-900 shadow-sm',
            subCard: 'border-slate-200 bg-slate-50 text-slate-900',
            input:
              'border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15',
            thead: 'border-slate-200 bg-slate-100 text-slate-700',
            trHover: 'border-slate-200 hover:bg-blue-50/70',
            muted: 'text-slate-600',
            btnSoft:
              'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 shadow-xs',
            btnPrimary:
              'bg-blue-600 text-white shadow-sm hover:bg-blue-700'
          },
    [darkMode]
  );

  // =========================================================
  // GITHUB CLOUD AUTO-SYNC + AUTH & KEYWORD CATEGORY HANDLERS
  // =========================================================
  const handleSaveGhConfig = (newCfg) => {
    const saved = saveGitHubSyncConfig(newCfg);
    setGhSyncConfig(saved);
    showToast('Pengaturan GitHub Sync disimpan');
  };

  const handlePullFromGitHub = async (cfgOverride = null, silent = false) => {
    const cfg = cfgOverride || ghSyncConfig;
    if (!cfg?.token?.trim()) return;
    if (!silent) {
      setGhSyncState((s) => ({ ...s, status: 'syncing', message: 'Mengambil data terbaru dari GitHub...' }));
    }
    try {
      const res = await pullDbFromGitHub(cfg);
      if (!res.ok) {
        setGhSyncState((s) => ({ ...s, status: 'error', message: `Gagal ambil data: ${res.error}` }));
        return;
      }
      if (res.empty || !res.data) {
        setGhSyncState({
          status: 'synced',
          message: 'Terhubung (belum ada file DB di GitHub — akan dibuat otomatis saat disimpan).',
          lastSyncedAt: new Date().toISOString()
        });
        return;
      }
      ghSyncShaRef.current = res.sha || null;
      const meta = await checkRemoteDbSha(cfg).catch(() => null);
      if (meta?.ok && meta.commitSha) ghCommitShaRef.current = meta.commitSha;
      ghSkipNextPushRef.current = true;
      setDb((prev) => {
        const merged = {
          ...prev,
          ...res.data,
          keywordCategories: res.data.keywordCategories || prev.keywordCategories || DEFAULT_KEYWORD_CATEGORIES
        };
        return hydrateMasterPricesFromOrders(merged).db;
      });
      if (res.data.activeChannel) setActiveChannel(res.data.activeChannel);
      if (res.data.authConfig?.username && res.data.authConfig?.passwordHash) {
        saveAuthConfig(res.data.authConfig);
      }
      setGhSyncState({
        status: 'synced',
        message: `Data terbaru tersinkron dari ${cfg.owner}/${cfg.repo}`,
        lastSyncedAt: new Date().toISOString()
      });
      showToast(silent ? 'Data diperbarui otomatis dari perangkat lain ✓' : 'Data terbaru berhasil dimuat dari GitHub ✓');
    } catch (err) {
      setGhSyncState((s) => ({ ...s, status: 'error', message: err.message || 'Gagal terhubung ke GitHub' }));
    }
  };

  const handlePushToGitHub = async (cfgOverride = null, payloadOverride = null) => {
    const cfg = cfgOverride || ghSyncConfig;
    if (!cfg?.token?.trim()) return;
    const payload = payloadOverride || { ...db, activeChannel, updatedAt: new Date().toISOString() };
    setGhSyncState((s) => ({ ...s, status: 'syncing', message: 'Menyimpan data ke repo Private GitHub...' }));
    try {
      const res = await pushDbToGitHub(cfg, payload, ghSyncShaRef.current);
      if (!res.ok) {
        setGhSyncState((s) => ({ ...s, status: 'error', message: `Gagal simpan: ${res.error}` }));
        return;
      }
      ghSyncShaRef.current = res.sha || ghSyncShaRef.current;
      if (res.commitSha) ghCommitShaRef.current = res.commitSha;
      setGhSyncState({
        status: 'synced',
        message: `Tersimpan otomatis di ${cfg.owner}/${cfg.repo}`,
        lastSyncedAt: new Date().toISOString()
      });
    } catch (err) {
      setGhSyncState((s) => ({ ...s, status: 'error', message: err.message || 'Gagal menyimpan ke GitHub' }));
    }
  };

  // Pre-login auth sync: if a new device opened an Auto-Connect link, pull latest authConfig quietly
  useEffect(() => {
    if (authSession || !ghSyncConfig?.token?.trim()) return;
    pullDbFromGitHub(ghSyncConfig)
      .then((res) => {
        if (res?.ok && res.data?.authConfig?.username && res.data?.authConfig?.passwordHash) {
          saveAuthConfig(res.data.authConfig);
          setDb((prev) => ({ ...prev, authConfig: res.data.authConfig }));
        }
      })
      .catch(() => {});
  }, [authSession, ghSyncConfig?.token]);

  // Auto-pull latest DB from GitHub once after login if token is configured
  useEffect(() => {
    if (!authSession || ghPullDoneRef.current) return;
    if (!ghSyncConfig?.token?.trim()) return;
    ghPullDoneRef.current = true;
    handlePullFromGitHub(ghSyncConfig);
  }, [authSession, ghSyncConfig?.token]);

  // Live multi-device auto-refresh: check remote commit SHA every 45s & when tab regains focus
  useEffect(() => {
    if (!authSession || !ghSyncConfig?.token?.trim() || ghSyncConfig.autoSync === false) return;
    let active = true;
    const checkForRemoteUpdates = async () => {
      if (!active || document.hidden) return;
      try {
        const meta = await checkRemoteDbSha(ghSyncConfig);
        if (!active || !meta?.ok || !meta.commitSha) return;
        if (ghCommitShaRef.current && meta.commitSha !== ghCommitShaRef.current) {
          await handlePullFromGitHub(ghSyncConfig, true);
        } else if (!ghCommitShaRef.current) {
          ghCommitShaRef.current = meta.commitSha;
        }
      } catch (_) {}
    };
    const intervalId = setInterval(checkForRemoteUpdates, 45000);
    const onVisible = () => {
      if (!document.hidden) checkForRemoteUpdates();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authSession, ghSyncConfig?.token, ghSyncConfig?.autoSync, ghSyncConfig?.owner, ghSyncConfig?.repo, ghSyncConfig?.branch, ghSyncConfig?.path]);

  // Debounced auto-push to Private GitHub repo on every DB change
  useEffect(() => {
    if (!authSession || !ghSyncConfig?.token?.trim() || ghSyncConfig.autoSync === false) return;
    if (isFirstRenderRef.current) return;
    if (ghSkipNextPushRef.current) {
      ghSkipNextPushRef.current = false;
      return;
    }
    const payload = { ...db, activeChannel, updatedAt: new Date().toISOString() };
    const timer = setTimeout(() => {
      handlePushToGitHub(ghSyncConfig, payload);
    }, 3000);
    return () => clearTimeout(timer);
  }, [db, activeChannel, authSession, ghSyncConfig?.token, ghSyncConfig?.autoSync]);

  // =========================================================
  // FIREBASE REALTIME DATABASE LIVE AUTO-SYNC HANDLERS
  // =========================================================
  const handleSaveFbConfig = (newCfg) => {
    const saved = saveFirebaseSyncConfig(newCfg);
    setFbSyncConfig(saved);
    fbPullDoneRef.current = true;
    showToast('Pengaturan Firebase Google disimpan ✓');
    return saved;
  };

  const handleClearFbConfig = () => {
    const cleared = clearFirebaseSyncConfig();
    setFbSyncConfig(cleared);
    setFbSyncState({ status: 'idle', message: '', lastSyncedAt: null });
    fbRevRef.current = null;
    fbPullDoneRef.current = false;
    showToast('Koneksi Firebase diputus');
  };

  const handlePullFromFirebase = async (cfgOverride = null, silent = false) => {
    const cfg = cfgOverride || fbSyncConfig;
    if (!cfg?.databaseUrl?.trim()) return;
    if (!silent) {
      setFbSyncState((s) => ({ ...s, status: 'syncing', message: 'Mengambil data terbaru dari Firebase...' }));
    }
    try {
      const res = await pullDbFromFirebase(cfg);
      if (!res.ok) {
        setFbSyncState((s) => ({ ...s, status: 'error', message: res.error || 'Gagal ambil dari Firebase' }));
        return;
      }
      if (res.empty || !res.data) {
        setFbSyncState({
          status: 'synced',
          message: 'Terhubung ke Firebase (cloud masih kosong — siap simpan otomatis).',
          lastSyncedAt: new Date().toISOString()
        });
        return;
      }
      if (res.rev) fbRevRef.current = res.rev;
      fbSkipNextPushRef.current = true;
      setDb((prev) => {
        const merged = {
          ...prev,
          ...res.data,
          keywordCategories: res.data.keywordCategories || prev.keywordCategories || DEFAULT_KEYWORD_CATEGORIES
        };
        return hydrateMasterPricesFromOrders(merged).db;
      });
      if (res.data.activeChannel) setActiveChannel(res.data.activeChannel);
      if (res.data.authConfig?.username && res.data.authConfig?.passwordHash) {
        saveAuthConfig(res.data.authConfig);
      }
      setFbSyncState({
        status: 'synced',
        message: 'Live Real-Time terhubung ke Firebase Google',
        lastSyncedAt: new Date().toISOString()
      });
      showToast(silent ? 'Data diperbarui live dari perangkat lain (Firebase) ✓' : 'Data terbaru berhasil dimuat dari Firebase ✓');
    } catch (err) {
      setFbSyncState((s) => ({ ...s, status: 'error', message: err?.message || 'Gagal terhubung ke Firebase' }));
    }
  };

  const handlePushToFirebase = async (cfgOverride = null, payloadOverride = null) => {
    const cfg = cfgOverride || fbSyncConfig;
    if (!cfg?.databaseUrl?.trim()) return;
    const payload = payloadOverride || { ...db, activeChannel, updatedAt: new Date().toISOString() };
    setFbSyncState((s) => ({ ...s, status: 'syncing', message: 'Menyimpan data ke Firebase Google...' }));
    try {
      const res = await pushDbToFirebase(cfg, payload);
      if (!res.ok) {
        setFbSyncState((s) => ({ ...s, status: 'error', message: res.error || 'Gagal simpan ke Firebase' }));
        return;
      }
      if (res.rev) fbRevRef.current = res.rev;
      setFbSyncState({
        status: 'synced',
        message: 'Live Real-Time tersimpan di Firebase Google',
        lastSyncedAt: new Date().toISOString()
      });
    } catch (err) {
      setFbSyncState((s) => ({ ...s, status: 'error', message: err?.message || 'Gagal menyimpan ke Firebase' }));
    }
  };

  // Pre-login auth sync from Firebase when opening an Auto-Connect link on a new device
  useEffect(() => {
    if (authSession || !fbSyncConfig?.databaseUrl?.trim()) return;
    pullDbFromFirebase(fbSyncConfig)
      .then((res) => {
        if (res?.ok && res.data?.authConfig?.username && res.data?.authConfig?.passwordHash) {
          saveAuthConfig(res.data.authConfig);
          setDb((prev) => ({ ...prev, authConfig: res.data.authConfig }));
        }
      })
      .catch(() => {});
  }, [authSession, fbSyncConfig?.databaseUrl]);

  // Auto-pull latest DB from Firebase once after login
  useEffect(() => {
    if (!authSession || fbPullDoneRef.current) return;
    if (!fbSyncConfig?.databaseUrl?.trim()) return;
    fbPullDoneRef.current = true;
    handlePullFromFirebase(fbSyncConfig);
  }, [authSession, fbSyncConfig?.databaseUrl]);

  // Real-time SSE live listener (<1s latency) + 30s fallback poll across devices
  useEffect(() => {
    if (!authSession || !fbSyncConfig?.databaseUrl?.trim() || fbSyncConfig.autoSync === false) return;
    let active = true;

    const handleRemoteMeta = (meta) => {
      if (!active || !meta?.rev) return;
      if (fbRevRef.current && meta.rev === fbRevRef.current) return;
      fbRevRef.current = meta.rev;
      handlePullFromFirebase(fbSyncConfig, true);
    };

    const unsubscribe = subscribeFirebaseMeta(fbSyncConfig, handleRemoteMeta);

    const checkFallback = async () => {
      if (!active || document.hidden) return;
      const res = await checkFirebaseRemoteMeta(fbSyncConfig);
      if (!active || !res?.ok || !res.meta?.rev) return;
      if (fbRevRef.current && res.meta.rev !== fbRevRef.current) {
        fbRevRef.current = res.meta.rev;
        await handlePullFromFirebase(fbSyncConfig, true);
      } else if (!fbRevRef.current) {
        fbRevRef.current = res.meta.rev;
      }
    };

    const intervalId = setInterval(checkFallback, 30000);
    const onVisible = () => {
      if (!document.hidden) checkFallback();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      unsubscribe();
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authSession, fbSyncConfig?.databaseUrl, fbSyncConfig?.nodePath, fbSyncConfig?.authToken, fbSyncConfig?.autoSync]);

  // Debounced auto-push to Firebase on every DB change (2s)
  useEffect(() => {
    if (!authSession || !fbSyncConfig?.databaseUrl?.trim() || fbSyncConfig.autoSync === false) return;
    if (isFirstRenderRef.current) return;
    if (fbSkipNextPushRef.current) {
      fbSkipNextPushRef.current = false;
      return;
    }
    const payload = { ...db, activeChannel, updatedAt: new Date().toISOString() };
    const timer = setTimeout(() => {
      handlePushToFirebase(fbSyncConfig, payload);
    }, 2000);
    return () => clearTimeout(timer);
  }, [db, activeChannel, authSession, fbSyncConfig?.databaseUrl, fbSyncConfig?.nodePath, fbSyncConfig?.authToken, fbSyncConfig?.autoSync]);

  const handleUpdateKeywordCategories = (nextCategories) => {
    setDb((prev) => ({
      ...prev,
      keywordCategories: nextCategories
    }));
    showToast('Aturan kategori kata kunci diperbarui');
  };

  const handleChangeCredentials = async (e) => {
    e.preventDefault();
    const newUser = String(authForm.username || '').trim();
    if (!newUser) {
      showToast('ID Admin tidak boleh kosong');
      return;
    }
    if (!authForm.currentPassword) {
      showToast('Masukkan password saat ini terlebih dahulu');
      return;
    }
    if ((authForm.newPassword || '').length < 6) {
      showToast('Password baru minimal 6 karakter');
      return;
    }
    const currentCfg = db.authConfig?.username ? db.authConfig : getStoredAuthConfig();
    const validOld = await verifyLogin(currentCfg.username, authForm.currentPassword, currentCfg);
    if (!validOld) {
      showToast('Password saat ini salah');
      return;
    }
    const newHash = await hashCredentials(newUser, authForm.newPassword);
    const updatedAuth = { username: newUser, passwordHash: newHash, updatedAt: new Date().toISOString() };
    saveAuthConfig(updatedAuth);
    setDb((prev) => ({ ...prev, authConfig: updatedAuth }));
    setAuthForm({ username: newUser, currentPassword: '', newPassword: '' });
    showToast('ID & Password berhasil diperbarui ✓');
  };

  const handleLogout = () => {
    clearSession();
    setAuthSession(null);
    ghPullDoneRef.current = false;
    fbPullDoneRef.current = false;
  };

  // Persist DB to localStorage + Auto-Save to Local Disk File Handle
  useEffect(() => {
    const payload = { ...db, activeChannel, updatedAt: new Date().toISOString() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setLastSavedTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    } catch (_) {}

    if (typeof window !== 'undefined' && window.enziokidsNative && typeof window.enziokidsNative.saveDb === 'function') {
      window.enziokidsNative.saveDb(payload).catch(() => {});
    }

    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    if (!localDbHandle) {
      setAutoSaveStatus('local_storage');
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setAutoSaveStatus('saving');
      try {
        const perm = await localDbHandle.queryPermission?.({ mode: 'readwrite' });
        if (perm !== 'granted') {
          if (!cancelled) setAutoSaveStatus('needs_permission');
          return;
        }
        const ok = await writeJsonToFileHandle(localDbHandle, payload);
        if (!cancelled) {
          setAutoSaveStatus(ok ? 'file_synced' : 'local_storage');
          if (ok) {
            setLastSavedTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
          }
        }
      } catch (_) {
        if (!cancelled) setAutoSaveStatus('needs_permission');
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [db, activeChannel, localDbHandle]);

  // Load native Electron local DB on boot if available
  useEffect(() => {
    if (typeof window === 'undefined' || !window.enziokidsNative || typeof window.enziokidsNative.loadDb !== 'function') return;
    let active = true;
    window.enziokidsNative.loadDb().then((nativeDb) => {
      if (!active || !nativeDb) return;
      if (nativeDb.channels && nativeDb.hppByChannel && nativeDb.filesByChannel) {
        const synced = hydrateMasterPricesFromOrders(nativeDb);
        setDb(synced.db);
        if (synced.db.activeChannel) setActiveChannel(synced.db.activeChannel);
        setAutoSaveStatus('file_synced');
        setLocalDbFileName('rexora_ledger_db.json (Native)');
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  // Restore saved local file handle on boot
  useEffect(() => {
    let active = true;
    (async () => {
      const savedHandle = await loadFileHandleFromIdb();
      if (!active || !savedHandle) return;
      setLocalDbHandle(savedHandle);
      setLocalDbFileName(savedHandle.name || 'rexora_local_db.json');
      try {
        const perm = await savedHandle.queryPermission?.({ mode: 'readwrite' });
        if (perm === 'granted') {
          setAutoSaveStatus('file_synced');
          const fileObj = await savedHandle.getFile();
          const txt = await fileObj.text();
          const parsed = JSON.parse(txt);
          if (parsed && parsed.channels && parsed.hppByChannel && parsed.filesByChannel) {
            const synced = hydrateMasterPricesFromOrders(parsed);
            setDb(synced.db);
            if (synced.db.activeChannel) setActiveChannel(synced.db.activeChannel);
            showToast(`Auto-DB terhubung ke file lokal: ${savedHandle.name}`);
          }
        } else {
          setAutoSaveStatus('needs_permission');
        }
      } catch (_) {
        setAutoSaveStatus('needs_permission');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLinkLocalDbFile = async (mode = 'pick') => {
    if (typeof window === 'undefined' || typeof window.showSaveFilePicker !== 'function') {
      handleBackupJson();
      showToast('Browser tidak mendukung akses file langsung — file JSON lokal diunduh sebagai backup', 'warn');
      return;
    }
    try {
      let handle = null;
      if (mode === 'open' && typeof window.showOpenFilePicker === 'function') {
        const [picked] = await window.showOpenFilePicker({
          multiple: false,
          types: [{ description: 'EnzioKids JSON Database', accept: { 'application/json': ['.json'] } }]
        });
        handle = picked;
      } else {
        handle = await window.showSaveFilePicker({
          suggestedName: 'rexora_local_db.json',
          types: [{ description: 'EnzioKids JSON Database', accept: { 'application/json': ['.json'] } }]
        });
      }
      if (!handle) return;
      const perm = await handle.requestPermission?.({ mode: 'readwrite' });
      if (perm !== 'granted') {
        showToast('Izin tulis file lokal belum diberikan', 'warn');
        return;
      }
      await saveFileHandleToIdb(handle);
      setLocalDbHandle(handle);
      setLocalDbFileName(handle.name || 'rexora_local_db.json');

      const payload = { ...db, activeChannel, updatedAt: new Date().toISOString() };
      if (mode === 'open') {
        try {
          const f = await handle.getFile();
          const txt = await f.text();
          const parsed = JSON.parse(txt);
          if (parsed && parsed.channels && parsed.hppByChannel && parsed.filesByChannel) {
            const synced = hydrateMasterPricesFromOrders(parsed);
            setDb(synced.db);
            if (synced.db.activeChannel) setActiveChannel(synced.db.activeChannel);
            setAutoSaveStatus('file_synced');
            showToast(`Database lokal dimuat & auto-save aktif: ${handle.name}`);
            return;
          }
        } catch (_) {}
      }
      await writeJsonToFileHandle(handle, payload);
      setAutoSaveStatus('file_synced');
      showToast(`Auto-save aktif ke file lokal: ${handle.name}`);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast('Gagal menghubungkan file database lokal', 'warn');
      }
    }
  };

  const handleReconnectLocalDbPermission = async () => {
    if (!localDbHandle) return handleLinkLocalDbFile('save');
    try {
      const perm = await localDbHandle.requestPermission?.({ mode: 'readwrite' });
      if (perm === 'granted') {
        const payload = { ...db, activeChannel, updatedAt: new Date().toISOString() };
        await writeJsonToFileHandle(localDbHandle, payload);
        setAutoSaveStatus('file_synced');
        showToast(`Auto-save file lokal aktif kembali (${localDbFileName})`);
      }
    } catch (_) {
      showToast('Gagal mengaktifkan izin file lokal', 'warn');
    }
  };

  const handleUnlinkLocalDbFile = async () => {
    await clearFileHandleFromIdb();
    setLocalDbHandle(null);
    setLocalDbFileName('');
    setAutoSaveStatus('local_storage');
    showToast('Tautan file lokal dilepas (tetap tersimpan di Local Storage)');
  };

  // Derived Current Channel Data
  const currentChannel = db.channels[activeChannel] || Object.values(db.channels)[0];
  const channelFiles = useMemo(() => (db.filesByChannel && db.filesByChannel[activeChannel]) || [], [db, activeChannel]);
  const channelHppMap = useMemo(() => (db.hppByChannel && db.hppByChannel[activeChannel]) || {}, [db, activeChannel]);
  const channelAdsList = useMemo(() => (db.adsByChannel && db.adsByChannel[activeChannel]) || [], [db, activeChannel]);

  const effectiveFileId = useMemo(() => {
    if (selectedFileId === '__all__') return '__all__';
    return channelFiles.some((f) => f.id === selectedFileId) ? selectedFileId : '__all__';
  }, [selectedFileId, channelFiles]);

  const data = useMemo(
    () => computeChannel(db, activeChannel, effectiveFileId, dateRange),
    [db, activeChannel, effectiveFileId, dateRange]
  );
  const fullChannelData = useMemo(
    () => computeChannel(db, activeChannel, '__all__', dateRange),
    [db, activeChannel, dateRange]
  );
  const prodList = useMemo(() => aggregateProducts(data.rows), [data.rows]);

  // Sales Area Chart Data
  const salesChartData = useMemo(() => {
    const byDate = {};
    data.rows.forEach((r) => {
      const d = r.reportDate || '2026-12-02';
      if (!byDate[d]) byDate[d] = { date: d, rev: 0, profit: 0 };
      byDate[d].rev += r.rev;
      byDate[d].profit += r.profit;
    });
    const dates = Object.keys(byDate).sort();
    if (dates.length === 1 && data.rows.length > 1) {
      const singleDate = dates[0];
      const steps = Math.min(6, data.rows.length);
      const series = [];
      for (let s = 1; s <= steps; s++) {
        const cut = Math.max(1, Math.round((s / steps) * data.rows.length));
        const slice = data.rows.slice(0, cut);
        const revSum = slice.reduce((acc, x) => acc + x.rev, 0);
        const grossSum = slice.reduce((acc, x) => acc + x.profit, 0);
        series.push({
          name: `${singleDate.slice(5)} (${cut}/${data.rows.length})`,
          'Total Sales': revSum,
          'Net Profit': Math.round(grossSum - data.adsTotal * (cut / data.rows.length))
        });
      }
      return series;
    }
    return dates.map((d) => {
      const dayMkt = channelAdsList.filter((a) => a.date === d).reduce((s, a) => s + (Number(a.amount) || 0), 0);
      return {
        name: d,
        'Total Sales': byDate[d].rev,
        'Net Profit': Math.round(byDate[d].profit - dayMkt)
      };
    });
  }, [data, channelAdsList]);

  // Donut Chart Data
  const donutChartData = useMemo(() => {
    const raw = [
      { name: 'Profit Bersih', value: Math.max(0, data.profit), color: '#10B981' },
      { name: 'Modal HPP', value: Math.max(0, data.hpp), color: '#3B82F6' },
      { name: 'Biaya Admin', value: Math.max(0, data.admin), color: '#F59E0B' },
      { name: 'Biaya Packing', value: Math.max(0, data.pack), color: '#8B5CF6' },
      { name: 'Biaya Iklan', value: Math.max(0, data.adsOnlyTotal), color: '#EC4899' },
      { name: 'Promo Voucher', value: Math.max(0, data.voucherOnlyTotal + (data.giveawayOnlyTotal || 0)), color: '#06B6D4' }
    ];
    return raw.filter((x) => x.value > 0);
  }, [data]);

  // Top 8 Margin Bar Chart Data
  const topMarginBarData = useMemo(() => {
    return [...prodList]
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 8)
      .map((p, idx) => ({
        name: `#${idx + 1} ${p.prod.length > 18 ? p.prod.slice(0, 18) + '…' : p.prod}`,
        fullLabel: `${p.prod} (${p.vari})`,
        rawProduct: p,
        'Margin Produk': Math.round(p.profit),
        'Modal HPP': Math.round(p.totalHpp)
      }));
  }, [prodList]);

  // All Channels Comparison Data
  const allChannelComparison = useMemo(() => {
    return Object.keys(db.channels).map((cid) => {
      const cData = computeChannel(db, cid, '__all__');
      const aov = cData.uniqueOrderCount > 0 ? Math.round(cData.rev / cData.uniqueOrderCount) : 0;
      return {
        id: cid,
        name: cData.ch.short,
        fullName: cData.ch.name,
        color: cData.ch.color,
        isCurrent: cid === activeChannel,
        orders: cData.uniqueOrderCount,
        qty: cData.qtyTotal,
        rev: cData.rev,
        adminPct: cData.totalPct,
        adsTotal: cData.adsTotal,
        profit: cData.profit,
        marginPct: cData.marginPct,
        aov,
        'Omzet Kotor': Math.round(cData.rev),
        'Profit Bersih': Math.round(cData.profit)
      };
    });
  }, [db, activeChannel]);

  // =========================================================
  // 5. ACTION HANDLERS
  // =========================================================
  const handleChannelSwitch = (cid) => {
    setActiveChannel(cid);
    setSelectedFileId('__all__');
    setFilterOrderZero(false);
    setFilterOrderNeg(false);
    setFilterHppZero(false);
    setFilterPriceZero(false);
    setFilterShipStatus('all');
    setMobileMenuOpen(false);
  };

  const findExistingSkuKey = (map, prod, vari) => {
    const exactKey = `${prod}|||${vari}`;
    if (map[exactKey]) return exactKey;
    const np = normText(prod);
    const nv = normText(vari);
    for (const [k, obj] of Object.entries(map)) {
      if (normText(obj?.prod) === np && normText(obj?.vari) === nv) return k;
    }
    return exactKey;
  };

  const handleUpdateHpp = (prod, vari, newVal) => {
    const val = Math.max(0, Math.round(Number(newVal) || 0));
    setDb((prev) => {
      const chMap = prev.hppByChannel[activeChannel] || {};
      const key = findExistingSkuKey(chMap, prod, vari);
      const existing = chMap[key] || {};
      return {
        ...prev,
        hppByChannel: {
          ...prev.hppByChannel,
          [activeChannel]: {
            ...chMap,
            [key]: {
              ...existing,
              prod: existing.prod || prod,
              vari: existing.vari || vari,
              storePrice: Number(existing.storePrice) || 0,
              hpp: val
            }
          }
        }
      };
    });
  };

  const handleUpdateStorePrice = (prod, vari, newVal) => {
    const val = Math.max(0, Math.round(Number(newVal) || 0));
    setDb((prev) => {
      const chMap = prev.hppByChannel[activeChannel] || {};
      const key = findExistingSkuKey(chMap, prod, vari);
      const existing = chMap[key] || {};
      return {
        ...prev,
        hppByChannel: {
          ...prev.hppByChannel,
          [activeChannel]: {
            ...chMap,
            [key]: {
              ...existing,
              prod: existing.prod || prod,
              vari: existing.vari || vari,
              storePrice: val,
              hpp: Number(existing.hpp) || 0
            }
          }
        }
      };
    });
  };

  const handleToggleFixedStorePrice = () => {
    const nextVal = !(currentChannel.useFixedStorePrice !== false);
    setDb((prev) => ({
      ...prev,
      channels: {
        ...prev.channels,
        [activeChannel]: {
          ...(prev.channels[activeChannel] || {}),
          useFixedStorePrice: nextVal
        }
      }
    }));
    showToast(
      nextVal
        ? `Mode Harga Jual Fix AKTIF untuk ${currentChannel.short}`
        : `Mode Harga Excel aktif untuk ${currentChannel.short}`
    );
  };

  const handleDeleteHpp = (key) => {
    setDb((prev) => {
      const nextMap = { ...(prev.hppByChannel[activeChannel] || {}) };
      delete nextMap[key];
      return {
        ...prev,
        hppByChannel: { ...prev.hppByChannel, [activeChannel]: nextMap }
      };
    });
    showToast('Item Harga Jual & HPP dihapus');
  };

  const handleAddHppSubmit = (e) => {
    e.preventDefault();
    const prod = newHpp.prod.trim();
    const vari = newHpp.vari.trim() || '-';
    const sp = Math.max(0, Math.round(Number(newHpp.storePrice) || 0));
    const val = Math.max(0, Math.round(Number(newHpp.hpp) || 0));
    if (!prod) return showToast('Isi nama barang terlebih dahulu', 'warn');
    setDb((prev) => {
      const chMap = prev.hppByChannel[activeChannel] || {};
      const key = findExistingSkuKey(chMap, prod, vari);
      return {
        ...prev,
        hppByChannel: {
          ...prev.hppByChannel,
          [activeChannel]: {
            ...chMap,
            [key]: { prod, vari, storePrice: sp, hpp: val }
          }
        }
      };
    });
    setNewHpp({ prod: '', vari: '', storePrice: '', hpp: '' });
    setShowAddHpp(false);
    showToast(`Harga Jual & HPP ditambahkan ke ${currentChannel.short}`);
  };

  const handleAutoFillHpp = () => {
    const map = { ...(db.hppByChannel[activeChannel] || {}) };
    // Build a lookup of prices from already-uploaded orders in this channel as fallback
    const orderPriceBySku = new Map();
    const orderPriceByProd = new Map();
    const chFiles = (db.filesByChannel && db.filesByChannel[activeChannel]) || [];
    chFiles.forEach((f) => {
      (f.orders || []).forEach((o) => {
        const up = Number(o.unitPrice) > 0 ? Math.round(Number(o.unitPrice)) : Math.round((Number(o.rev) || 0) / Math.max(1, Number(o.qty) || 1));
        if (up > 0) {
          const sk = `${normText(o.prod)}|||${normText(o.vari)}`;
          if (!orderPriceBySku.has(sk)) orderPriceBySku.set(sk, up);
          const pk = normText(o.prod);
          if (!orderPriceByProd.has(pk)) orderPriceByProd.set(pk, up);
        }
      });
    });

    let filledHpp = 0;
    let filledPrice = 0;
    Object.keys(map).forEach((k) => {
      const item = map[k];
      let nextItem = { ...item };
      if (!(Number(nextItem.hpp) > 0)) {
        const sibling = Object.values(map).find((x) => normText(x.prod) === normText(item.prod) && Number(x.hpp) > 0);
        if (sibling) {
          nextItem.hpp = sibling.hpp;
          filledHpp++;
        }
      }
      if (!(Number(nextItem.storePrice) > 0)) {
        const siblingP = Object.values(map).find((x) => normText(x.prod) === normText(item.prod) && Number(x.storePrice) > 0);
        const fromOrder =
          orderPriceBySku.get(`${normText(item.prod)}|||${normText(item.vari)}`) ||
          orderPriceByProd.get(normText(item.prod)) ||
          0;
        if (siblingP) {
          nextItem.storePrice = siblingP.storePrice;
          filledPrice++;
        } else if (fromOrder > 0) {
          nextItem.storePrice = fromOrder;
          filledPrice++;
        }
      }
      map[k] = nextItem;
    });
    if (filledHpp > 0 || filledPrice > 0) {
      setDb((prev) => ({
        ...prev,
        hppByChannel: { ...prev.hppByChannel, [activeChannel]: map }
      }));
      showToast(`Auto-isi berhasil: ${filledPrice} Harga Jual & ${filledHpp} HPP di ${currentChannel.short}`);
    } else {
      showToast('Tidak ada Harga Jual / HPP kosong yang cocok — coba klik Import Excel (Harga & HPP)', 'warn');
    }
  };

  const handleImportMasterExcel = async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      showToast('Gunakan file Excel (.xlsx / .xls) atau .csv', 'warn');
      return;
    }

    try {
      setMasterImporting(true);
      let sheets = [];

      if (ext === 'csv') {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        const rows = lines.map((line) => {
          const out = [];
          let cur = '';
          let inQ = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
              if (inQ && line[i + 1] === '"') {
                cur += '"';
                i++;
              } else {
                inQ = !inQ;
              }
            } else if ((ch === ',' || ch === ';') && !inQ) {
              out.push(cur);
              cur = '';
            } else {
              cur += ch;
            }
          }
          out.push(cur);
          return out;
        });
        sheets = [{ name: file.name, rows }];
      } else {
        const XLSX = await ensureSheetJsLoaded();
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buffer), {
          type: 'array',
          cellStyles: false,
          cellHTML: false,
          cellNF: false
        });
        sheets = wb.SheetNames.map((name) => ({
          name,
          rows: XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: '' })
        }));
      }

      const availableIds = Object.keys(db.channels || {});
      const result = extractMasterFromSheets(sheets, activeChannel, availableIds);

      if (!result.totalSkus) {
        showToast('Tidak ditemukan kolom Nama Produk / Pendapatan / Modal di file ini', 'warn');
        return;
      }

      const updatedPriceCount = Object.values(result.byChannel).reduce(
        (sum, items) => sum + items.filter((it) => it.storePrice > 0).length,
        0
      );
      const updatedHppCount = Object.values(result.byChannel).reduce(
        (sum, items) => sum + items.filter((it) => it.hpp > 0).length,
        0
      );

      setDb((prev) => {
        const nextHppByChannel = { ...(prev.hppByChannel || {}) };
        Object.entries(result.byChannel).forEach(([chId, items]) => {
          const chMap = { ...(nextHppByChannel[chId] || {}) };
          items.forEach((it) => {
            const key = findExistingSkuKey(chMap, it.prod, it.vari);
            const existing = chMap[key];
            if (!existing) {
              chMap[key] = {
                prod: it.prod,
                vari: it.vari,
                storePrice: it.storePrice || 0,
                hpp: it.hpp || 0
              };
            } else {
              chMap[key] = {
                ...existing,
                prod: existing.prod || it.prod,
                vari: existing.vari || it.vari,
                storePrice: it.storePrice > 0 ? it.storePrice : Number(existing.storePrice) || 0,
                hpp: it.hpp > 0 ? it.hpp : Number(existing.hpp) || 0
              };
            }
          });
          nextHppByChannel[chId] = chMap;
        });
        return {
          ...prev,
          hppByChannel: nextHppByChannel
        };
      });

      const scopeLabel = result.detectedMultiChannel
        ? `${result.channelsCount} toko`
        : currentChannel.short;
      showToast(
        `Import Excel berhasil (${scopeLabel}): ${rp(updatedPriceCount)} Harga Jual & ${rp(updatedHppCount)} HPP tersimpan ✓`
      );
    } catch (err) {
      showToast(err?.message || 'Gagal membaca file Excel master', 'warn');
    } finally {
      setMasterImporting(false);
    }
  };

  const handleAddAdSubmit = (e) => {
    e.preventDefault();
    const amt = Math.max(0, Math.round(Number(adForm.amount) || 0));
    if (amt <= 0) return showToast('Masukkan nominal lebih dari Rp 0', 'warn');
    const isGa = adForm.category === 'giveaway';
    const cleanHandle = adForm.igHandle.trim()
      ? adForm.igHandle.trim().startsWith('@')
        ? adForm.igHandle.trim()
        : `@${adForm.igHandle.trim()}`
      : '';
    const autoCode = `ENZIO-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const newItem = {
      id: `${isGa ? 'ga_' : adForm.category === 'voucher' ? 'vch_' : 'ad_'}${Date.now()}`,
      category: adForm.category,
      date: adForm.date || todayIso,
      fileId: adForm.fileId || '__general__',
      campaign:
        adForm.campaign.trim() ||
        (isGa ? 'Giveaway Custom IG' : adForm.category === 'voucher' ? 'Promo Voucher Toko' : 'Iklan Custom'),
      amount: amt,
      ...(isGa
        ? {
            recipientName: adForm.recipientName.trim() || 'Pemenang Giveaway',
            igHandle: cleanHandle || '@follower',
            voucherCode: adForm.voucherCode.trim().toUpperCase() || autoCode,
            claimStatus: adForm.claimStatus || 'pending'
          }
        : {})
    };
    setDb((prev) => ({
      ...prev,
      adsByChannel: {
        ...prev.adsByChannel,
        [activeChannel]: [newItem, ...(prev.adsByChannel[activeChannel] || [])]
      }
    }));
    setAdForm((f) => ({
      ...f,
      campaign: '',
      amount: '',
      recipientName: '',
      igHandle: '',
      voucherCode: '',
      claimStatus: 'pending'
    }));
    showToast(
      `${isGa ? 'Voucher Giveaway' : adForm.category === 'voucher' ? 'Promo Voucher' : 'Biaya Iklan'} Rp ${rp(amt)} disimpan`
    );
  };

  const handleEditAd = (adId, field, value) => {
    setDb((prev) => ({
      ...prev,
      adsByChannel: {
        ...prev.adsByChannel,
        [activeChannel]: (prev.adsByChannel[activeChannel] || []).map((item) =>
          item.id === adId ? { ...item, [field]: field === 'amount' ? Math.max(0, Math.round(Number(value) || 0)) : value } : item
        )
      }
    }));
  };

  const handleDeleteAd = (adId) => {
    setDb((prev) => ({
      ...prev,
      adsByChannel: {
        ...prev.adsByChannel,
        [activeChannel]: (prev.adsByChannel[activeChannel] || []).filter((x) => x.id !== adId)
      }
    }));
    showToast('Catatan iklan / voucher dihapus');
  };

  const processImportedRows = (rawRows, fileName) => {
    if (!rawRows || !rawRows.length) {
      showToast('File kosong atau format kolom tidak terbaca', 'warn');
      return;
    }

    const parsed = [];
    const seenOrderPromo = new Set();
    let autoVoucherSum = 0;
    const newHppEntries = { ...(db.hppByChannel[activeChannel] || {}) };

    rawRows.forEach((row) => {
      const orderId = String(row['No. Pesanan'] || row['Order ID'] || row['order_id'] || row['No Pesanan'] || '').trim();
      const prod = String(row['Nama Produk'] || row['Product Name'] || row['Nama Barang'] || row['product_name'] || '').trim();
      if (orderId.toLowerCase().includes('platform unique order id') || prod.toLowerCase() === 'platform product name.') return;
      const vari = String(row['Nama Variasi'] || row['Variation'] || row['Variasi'] || row['variation'] || '-').trim() || '-';
      const status = String(row['Status Pesanan'] || row['Order Status'] || row['Order Substatus'] || 'Aktif').trim();
      const province = String(row['Provinsi'] || row['Province'] || '').trim();
      const city = String(row['Kota/Kabupaten'] || row['Kota'] || row['City'] || '').trim();
      const courier = String(row['Opsi Pengiriman'] || row['Shipping Option'] || row['Kurir'] || '').trim();
      const payMethod = String(row['Metode Pembayaran'] || row['Payment Method'] || '').trim();
      const cancelReason = String(row['Alasan Pembatalan'] || row['Cancel Reason'] || '').trim();
      const qty = Math.max(1, parseNum(row['Jumlah'] || row['Quantity'] || row['Qty'] || 1));

      const unitPriceRaw = parseShopeeMoney(
        row['Harga Setelah Diskon'] || row['Harga Awal'] || row['SKU Unit Original Price'] || row['Harga Satuan'] || 0
      );
      let rev = parseShopeeMoney(
        row['Subtotal Pesanan'] ||
          row['Total Harga Produk'] ||
          row['SKU Subtotal After Discount'] ||
          row['Subtotal Produk'] ||
          row['Pendapatan'] ||
          0
      );
      if (rev === 0 && unitPriceRaw > 0) rev = unitPriceRaw * qty;
      if (rev === 0) rev = parseShopeeMoney(row['Total Pembayaran'] || row['Order Amount'] || 0);
      const unitPrice = unitPriceRaw > 0 ? unitPriceRaw : Math.round(rev / qty);
      if (!prod && !orderId) return;

      const shipCat = classifyShippingStatus(status);
      if (shipCat !== 'cancelled') {
        const vKey = orderId && orderId !== '-' ? orderId : `row_${parsed.length}`;
        if (!seenOrderPromo.has(vKey)) {
          seenOrderPromo.add(vKey);
          const sellerVoucher = parseShopeeMoney(
            row['Voucher Ditanggung Penjual'] ||
              row['Diskon Dari Penjual'] ||
              row['Paket Diskon (Diskon dari Penjual)'] ||
              row['SKU Seller Discount'] ||
              row['Seller Voucher'] ||
              0
          );
          if (sellerVoucher > 0) autoVoucherSum += sellerVoucher;
        }
        const key = findExistingSkuKey(newHppEntries, prod, vari);
        if (!newHppEntries[key]) {
          newHppEntries[key] = {
            prod,
            vari,
            storePrice: lookupChannelStorePrice(db, activeChannel, prod, vari) || unitPrice || 0,
            hpp: lookupChannelHpp(db, activeChannel, prod, vari)
          };
        } else if (!(Number(newHppEntries[key].storePrice) > 0) && unitPrice > 0) {
          newHppEntries[key] = {
            ...newHppEntries[key],
            storePrice: unitPrice
          };
        }
      }

      parsed.push({
        orderId: orderId || '-',
        status,
        cancelReason,
        province,
        city,
        courier,
        payMethod,
        prod,
        vari,
        qty,
        unitPrice,
        rev
      });
    });

    if (parsed.length === 0) {
      showToast('Tidak ditemukan baris pesanan yang valid di file ini', 'warn');
      return;
    }

    const newFileId = `f_${Date.now()}`;
    const label = uploadLabel.trim() || fileName;
    const rDate = uploadDate || todayIso;

    setDb((prev) => {
      const nextAds = [...(prev.adsByChannel[activeChannel] || [])];
      if (autoVoucherSum > 0) {
        nextAds.unshift({
          id: `vch_${Date.now()}`,
          category: 'voucher',
          date: rDate,
          fileId: newFileId,
          campaign: `Voucher Penjual (${label})`,
          amount: Math.round(autoVoucherSum)
        });
      }
      return {
        ...prev,
        hppByChannel: { ...prev.hppByChannel, [activeChannel]: newHppEntries },
        filesByChannel: {
          ...prev.filesByChannel,
          [activeChannel]: [
            { id: newFileId, reportDate: rDate, label, uploadedAt: new Date().toISOString(), orders: parsed },
            ...(prev.filesByChannel[activeChannel] || [])
          ]
        },
        adsByChannel: { ...prev.adsByChannel, [activeChannel]: nextAds }
      };
    });

    setSelectedFileId(newFileId);
    setDateRange({ from: '', to: '' });
    setUploadLabel('');
    setLaunchingSplash(false);
    setAppViewMode('dashboard');
    showToast(
      `${parsed.length} pesanan${autoVoucherSum > 0 ? ` + Voucher Rp ${rp(autoVoucherSum)}` : ''} masuk ke ${currentChannel.short}`
    );
  };

  const handleSpreadsheetUpload = async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'csv') {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const rawRows = parseCsvText(String(ev.target.result || ''));
        processImportedRows(rawRows, file.name);
      };
      reader.readAsText(file);
      return;
    }

    if (ext === 'xlsx' || ext === 'xls') {
      try {
        setExcelLoading(true);
        const XLSX = await ensureSheetJsLoaded();
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
        processImportedRows(rawRows, file.name);
      } catch (err) {
        showToast(err?.message || 'Gagal membaca file Excel (.xlsx / .xls)', 'warn');
      } finally {
        setExcelLoading(false);
      }
      return;
    }

    showToast('Format tidak didukung. Gunakan file .xlsx, .xls, atau .csv', 'warn');
  };

  const applyDatePreset = (preset) => {
    if (preset === 'all') {
      setDateRange({ from: '', to: '' });
      return;
    }
    const allDates = channelFiles
      .map((f) => String(f.reportDate || '').slice(0, 10))
      .filter(Boolean)
      .sort();
    const anchorStr = allDates[allDates.length - 1] || todayIso;
    const anchorDate = new Date(`${anchorStr}T00:00:00`);
    const toIso = (dt) => dt.toISOString().slice(0, 10);

    if (preset === '7d') {
      const fromDt = new Date(anchorDate);
      fromDt.setDate(fromDt.getDate() - 6);
      setDateRange({ from: toIso(fromDt), to: anchorStr });
      setSelectedFileId('__all__');
    } else if (preset === '30d') {
      const fromDt = new Date(anchorDate);
      fromDt.setDate(fromDt.getDate() - 29);
      setDateRange({ from: toIso(fromDt), to: anchorStr });
      setSelectedFileId('__all__');
    } else if (preset === 'month') {
      const ym = anchorStr.slice(0, 7);
      setDateRange({ from: `${ym}-01`, to: `${ym}-31` });
      setSelectedFileId('__all__');
    }
  };

  const handleExportCsv = () => {
    const lines = [
      'Tanggal,Order ID,Status,Provinsi,Kota,Kurir,Nama Barang,Variasi,Qty,Total Harga,Admin,Packing,Modal Satuan,Total Modal,Margin'
    ];
    data.rows.forEach((r) => {
      lines.push(
        [
          r.reportDate,
          r.orderId,
          r.status,
          r.province || '',
          r.city || '',
          r.courier || '',
          r.prod,
          r.vari,
          r.qty,
          r.rev,
          r.admin,
          r.pack,
          r.unitHpp,
          r.totalHpp,
          r.profit
        ]
          .map((x) => `"${String(x).replace(/"/g, '""')}"`)
          .join(',')
      );
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `adminenziokids_${activeChannel}.csv`;
    a.click();
    showToast('File CSV berhasil diunduh');
  };

  const handleBackupJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'adminenziokids_Backup.json';
    a.click();
    showToast('Backup JSON berhasil diunduh');
  };

  const normalizeRestoredDb = (raw) => {
    const seed = createSeedDb();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const baseObj = raw.db && typeof raw.db === 'object' ? raw.db : raw;
    const hasAppFields =
      Boolean(baseObj.channels) ||
      Boolean(baseObj.hppByChannel) ||
      Boolean(baseObj.filesByChannel) ||
      Boolean(baseObj.hpp) ||
      Boolean(baseObj.orders);
    if (!hasAppFields) return null;

    const channels =
      baseObj.channels && typeof baseObj.channels === 'object' && Object.keys(baseObj.channels).length > 0
        ? baseObj.channels
        : seed.channels;
    const firstChId = Object.keys(channels)[0] || seed.activeChannel;
    const hppByChannel =
      baseObj.hppByChannel && typeof baseObj.hppByChannel === 'object'
        ? baseObj.hppByChannel
        : { [firstChId]: baseObj.hpp && typeof baseObj.hpp === 'object' ? baseObj.hpp : {} };
    const filesByChannel =
      baseObj.filesByChannel && typeof baseObj.filesByChannel === 'object'
        ? baseObj.filesByChannel
        : {
            [firstChId]: Array.isArray(baseObj.orders)
              ? [{ id: `f_${Date.now()}`, reportDate: todayIso, label: 'Imported JSON', orders: baseObj.orders }]
              : []
          };
    const adsByChannel =
      baseObj.adsByChannel && typeof baseObj.adsByChannel === 'object'
        ? baseObj.adsByChannel
        : { [firstChId]: [] };

    return {
      ...seed,
      ...baseObj,
      channels,
      hppByChannel,
      filesByChannel,
      adsByChannel,
      activeChannel: baseObj.activeChannel && channels[baseObj.activeChannel] ? baseObj.activeChannel : firstChId
    };
  };

  const handleRestoreJson = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const rawText = String(ev.target?.result || '').replace(/^\uFEFF/, '').trim();
        if (!rawText) {
          showToast('File JSON kosong', 'warn');
          return;
        }
        const parsed = JSON.parse(rawText);
        const normalized = normalizeRestoredDb(parsed);
        if (normalized) {
          const synced = hydrateMasterPricesFromOrders(normalized);
          setDb(synced.db);
          if (synced.db.activeChannel) setActiveChannel(synced.db.activeChannel);
          showToast(
            synced.filledPrices > 0
              ? `Database JSON di-restore (${synced.filledPrices} Harga Jual otomatis disinkronkan)`
              : 'Database JSON berhasil di-restore'
          );
        } else {
          showToast('Struktur JSON bukan database EnzioKids Admin', 'warn');
        }
      } catch (err) {
        showToast(`Gagal membaca file JSON: ${err?.message || 'sintaks tidak valid'}`, 'warn');
      }
    };
    reader.readAsText(file);
  };

  const handleUpdateFileDate = (fid, newDate) => {
    setDb((prev) => ({
      ...prev,
      filesByChannel: {
        ...prev.filesByChannel,
        [activeChannel]: (prev.filesByChannel[activeChannel] || []).map((f) =>
          f.id === fid ? { ...f, reportDate: newDate } : f
        )
      }
    }));
    showToast('Tanggal laporan diperbarui');
  };

  const handleDeleteFile = (fid) => {
    setDb((prev) => ({
      ...prev,
      filesByChannel: {
        ...prev.filesByChannel,
        [activeChannel]: (prev.filesByChannel[activeChannel] || []).filter((f) => f.id !== fid)
      }
    }));
    if (selectedFileId === fid) setSelectedFileId('__all__');
    showToast('File laporan dihapus');
  };

  const handleToggleRecapFile = (cid, fid) => {
    setDb((prev) => {
      const allFiles = (prev.filesByChannel && prev.filesByChannel[cid]) || [];
      const curSel = prev.recapSelectedFiles && prev.recapSelectedFiles[cid];
      const currentSet = new Set(Array.isArray(curSel) ? curSel : allFiles.map((f) => f.id));
      if (currentSet.has(fid)) currentSet.delete(fid);
      else currentSet.add(fid);
      const nextArr = currentSet.size === allFiles.length ? null : Array.from(currentSet);
      return {
        ...prev,
        recapSelectedFiles: { ...(prev.recapSelectedFiles || {}), [cid]: nextArr }
      };
    });
  };

  const handleSelectAllRecapFiles = () => {
    setDb((prev) => {
      const nextSel = {};
      Object.keys(prev.channels).forEach((cid) => {
        nextSel[cid] = null;
      });
      return { ...prev, recapSelectedFiles: nextSel };
    });
    showToast('Semua file di 4 channel dipilih');
  };

  const handleUpdateChannelSetting = (cid, field, value) => {
    setDb((prev) => ({
      ...prev,
      channels: {
        ...prev.channels,
        [cid]: {
          ...prev.channels[cid],
          [field]: field === 'packingMode' ? value : parseFloat(value) || 0
        }
      }
    }));
  };

  const handleAddCustomFee = (cid) => {
    const draft = customFeeDrafts[cid] || { name: '', type: 'pct', value: '' };
    const name = (draft.name || '').trim();
    const val = parseFloat(draft.value) || 0;
    if (!name || val <= 0) return showToast('Isi nama biaya custom & nominal > 0', 'warn');
    const newFee = { id: `cf_${Date.now()}`, name, type: draft.type || 'pct', value: val };
    setDb((prev) => ({
      ...prev,
      channels: {
        ...prev.channels,
        [cid]: {
          ...prev.channels[cid],
          customFees: [...(prev.channels[cid].customFees || []), newFee]
        }
      }
    }));
    setCustomFeeDrafts((prev) => ({ ...prev, [cid]: { name: '', type: 'pct', value: '' } }));
    showToast(`Biaya custom "${name}" ditambahkan ke ${db.channels[cid].short}`);
  };

  const handleDeleteCustomFee = (cid, feeId) => {
    setDb((prev) => ({
      ...prev,
      channels: {
        ...prev.channels,
        [cid]: {
          ...prev.channels[cid],
          customFees: (prev.channels[cid].customFees || []).filter((f) => f.id !== feeId)
        }
      }
    }));
    showToast('Biaya custom dihapus');
  };

  const handleUpdateBrand = (field, value) => {
    if (field === 'logoUrl') setLogoImgError(false);
    setDb((prev) => ({
      ...prev,
      brand: {
        ...(prev.brand || { name: 'EnzioKids', subtitle: 'v6.3 Studio', logoUrl: '' }),
        [field]: value
      }
    }));
  };

  const handleImageFileToDataUrl = (file, onSuccess) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('File harus berupa gambar (PNG, JPG, SVG, WebP)', 'warn');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Ukuran gambar maksimal 1.5 MB agar penyimpanan tetap cepat', 'warn');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = String(ev.target?.result || '');
      if (dataUrl) onSuccess(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateChannelLogo = (cid, logoUrl) => {
    setDb((prev) => ({
      ...prev,
      channels: {
        ...prev.channels,
        [cid]: {
          ...prev.channels[cid],
          logoUrl
        }
      }
    }));
  };

  const handleApplyPlatformLogo = (platform, logoUrl) => {
    setDb((prev) => {
      const nextChannels = { ...prev.channels };
      Object.keys(nextChannels).forEach((cid) => {
        if (nextChannels[cid].platform === platform) {
          nextChannels[cid] = { ...nextChannels[cid], logoUrl };
        }
      });
      return { ...prev, channels: nextChannels };
    });
    showToast(`Logo ${platform} diterapkan ke seluruh toko ${platform}`);
  };

  const handleToggleSparkleCursor = () => {
    setDb((prev) => {
      const current = prev.ui?.sparkleCursor !== false;
      return {
        ...prev,
        ui: { ...(prev.ui || {}), sparkleCursor: !current }
      };
    });
  };

  const pdfCfg = useMemo(
    () => ({
      headerTitle: db.pdfConfig?.headerTitle || db.brand?.name || 'ENZIO KIDS OFFICIAL',
      headerSubtitle: db.pdfConfig?.headerSubtitle || 'Laporan Operasional & Keuangan Multi-Channel',
      headerAddress: db.pdfConfig?.headerAddress || 'Bandung, Jawa Barat',
      ordersReportTitle: db.pdfConfig?.ordersReportTitle || 'DAFTAR PESANAN & PACKING LIST',
      recapReportTitle: db.pdfConfig?.recapReportTitle || 'LAPORAN REKAPITULASI SALES CHANNEL',
      footerNote: db.pdfConfig?.footerNote || 'Dokumen ini digenerate otomatis oleh EnzioKids Admin Studio.',
      showLogo: db.pdfConfig?.showLogo !== false
    }),
    [db.pdfConfig, db.brand]
  );

  const handleUpdatePdfConfig = (field, value) => {
    setDb((prev) => ({
      ...prev,
      pdfConfig: {
        ...(prev.pdfConfig || {}),
        [field]: value
      }
    }));
  };

  const handleAddChannel = (e) => {
    e.preventDefault();
    const name = newChannelForm.name.trim();
    if (!name) return showToast('Isi nama Sales Channel terlebih dahulu', 'warn');
    const short = newChannelForm.short.trim() || name.slice(0, 16);
    const id = `ch_${Date.now()}`;
    const newCh = {
      id,
      name,
      short,
      platform: newChannelForm.platform || 'Shopee',
      color: newChannelForm.color || '#3B82F6',
      logoUrl: '',
      adminPct: parseFloat(newChannelForm.adminPct) || 0,
      programPct: 0,
      packingFee: Math.max(0, Math.round(Number(newChannelForm.packingFee) || 0)),
      packingMode: 'per_qty',
      customFees: []
    };
    setDb((prev) => ({
      ...prev,
      channels: { ...prev.channels, [id]: newCh },
      hppByChannel: { ...(prev.hppByChannel || {}), [id]: {} },
      filesByChannel: { ...(prev.filesByChannel || {}), [id]: [] },
      adsByChannel: { ...(prev.adsByChannel || {}), [id]: [] },
      recapSelectedFiles: { ...(prev.recapSelectedFiles || {}), [id]: null }
    }));
    setNewChannelForm({
      name: '',
      short: '',
      platform: 'Shopee',
      color: '#EE4D2D',
      adminPct: '26',
      packingFee: '1250'
    });
    showToast(`Sales Channel "${name}" berhasil ditambahkan!`);
  };

  const handleRenameChannel = (cid, field, value) => {
    setDb((prev) => ({
      ...prev,
      channels: {
        ...prev.channels,
        [cid]: {
          ...prev.channels[cid],
          [field]: value
        }
      }
    }));
  };

  const handleDeleteChannel = (cid) => {
    const keys = Object.keys(db.channels);
    if (keys.length <= 1) {
      return showToast('Minimal harus ada 1 Sales Channel aktif', 'warn');
    }
    const targetName = db.channels[cid]?.name || cid;
    const nextFallback = keys.find((k) => k !== cid);
    setDb((prev) => {
      const nextChannels = { ...prev.channels };
      const nextHpp = { ...(prev.hppByChannel || {}) };
      const nextFiles = { ...(prev.filesByChannel || {}) };
      const nextAds = { ...(prev.adsByChannel || {}) };
      const nextRecap = { ...(prev.recapSelectedFiles || {}) };
      delete nextChannels[cid];
      delete nextHpp[cid];
      delete nextFiles[cid];
      delete nextAds[cid];
      delete nextRecap[cid];
      return {
        ...prev,
        activeChannel: prev.activeChannel === cid ? nextFallback : prev.activeChannel,
        channels: nextChannels,
        hppByChannel: nextHpp,
        filesByChannel: nextFiles,
        adsByChannel: nextAds,
        recapSelectedFiles: nextRecap
      };
    });
    if (activeChannel === cid && nextFallback) {
      setActiveChannel(nextFallback);
      setSelectedFileId('__all__');
    }
    showToast(`Sales Channel "${targetName}" dihapus`);
  };

  const escHtml = (s) =>
    String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  const printDocumentAsPdf = (previewObj) => {
    if (!previewObj) return;
    const logoUrl = previewObj.logoUrl || db.brand?.logoUrl || '';
    const showLogo = pdfCfg.showLogo && logoUrl;

    let bodyHtml = '';
    if (previewObj.type === 'orders') {
      const rowsHtml = previewObj.rows
        .map(
          (r, idx) => `
          <tr>
            <td class="c">${idx + 1}</td>
            <td class="mono">${escHtml(r.reportDate)}</td>
            <td class="mono bold">${escHtml(r.orderId)}</td>
            <td class="c"><span class="pill ${r.shipCat === 'need_ship' ? 'amber' : 'green'}">${escHtml(r.status)}</span></td>
            <td><div class="bold">${escHtml(r.prod)}</div><div class="sub">${escHtml(r.vari)}</div></td>
            <td>${escHtml([r.city || r.province, r.courier].filter(Boolean).join(' • ') || '-')}</td>
            <td class="r mono bold">${rp(r.qty)}</td>
            <td class="r mono">Rp ${rp(r.rev)}</td>
            <td class="c"><span class="chk-box"></span></td>
          </tr>`
        )
        .join('');

      bodyHtml = `
        <div class="kpi-row">
          <div class="kpi"><span>Filter Status</span><strong>${escHtml(previewObj.statusLabel)}</strong></div>
          <div class="kpi"><span>Total Pesanan</span><strong>${rp(previewObj.orderCount)} Paket</strong></div>
          <div class="kpi"><span>Total Item</span><strong>${rp(previewObj.totalQty)} Pcs</strong></div>
          <div class="kpi"><span>Total Omzet</span><strong>Rp ${rp(previewObj.totalRev)}</strong></div>
        </div>
        <table>
          <thead>
            <tr>
              <th class="c" style="width:32px">No</th>
              <th>Tanggal</th>
              <th>Order ID</th>
              <th class="c">Status</th>
              <th>Produk &amp; Variasi</th>
              <th>Daerah &amp; Kurir</th>
              <th class="r">Qty</th>
              <th class="r">Total</th>
              <th class="c" style="width:48px">Cek</th>
            </tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="9" class="c sub">Tidak ada pesanan</td></tr>'}</tbody>
        </table>
      `;
    } else if (previewObj.type === 'recap') {
      const chRowsHtml = previewObj.recapStats
        .map(
          (st) => `
          <tr>
            <td class="bold">${escHtml(st.ch.name)}</td>
            <td class="r mono">${st.totalPct.toFixed(1)}%</td>
            <td class="r mono">${rp(st.uniqueOrderCount)}</td>
            <td class="r mono">${rp(st.qtyTotal)}</td>
            <td class="r mono">Rp ${rp(st.rev)}</td>
            <td class="r mono">Rp ${rp(st.admin)}</td>
            <td class="r mono">Rp ${rp(st.pack)}</td>
            <td class="r mono">Rp ${rp(st.ads)}</td>
            <td class="r mono">Rp ${rp(st.hpp)}</td>
            <td class="r mono bold ${st.profit < 0 ? 'red' : 'green-txt'}">${formatRpSigned(st.profit)}</td>
          </tr>`
        )
        .join('');

      const gt = previewObj.grandTotals;
      bodyHtml = `
        <div class="kpi-row">
          <div class="kpi"><span>Total Pesanan</span><strong>${rp(gt.orders)} Paket (${rp(gt.qty)} pcs)</strong></div>
          <div class="kpi"><span>Total Omzet Kotor</span><strong>Rp ${rp(gt.rev)}</strong></div>
          <div class="kpi"><span>Total Biaya &amp; HPP</span><strong>Rp ${rp(gt.admin + gt.pack + gt.ads + gt.hpp)}</strong></div>
          <div class="kpi hi"><span>Total Margin Bersih</span><strong>${formatRpSigned(gt.profit)}</strong></div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Sales Channel</th>
              <th class="r">Admin%</th>
              <th class="r">Ord</th>
              <th class="r">Qty</th>
              <th class="r">Omzet</th>
              <th class="r">Admin</th>
              <th class="r">Pack</th>
              <th class="r">Ads &amp; Vch</th>
              <th class="r">HPP</th>
              <th class="r">Margin Bersih</th>
            </tr>
          </thead>
          <tbody>${chRowsHtml}</tbody>
          <tfoot>
            <tr>
              <td colspan="2" class="bold">TOTAL KESELURUHAN</td>
              <td class="r mono bold">${rp(gt.orders)}</td>
              <td class="r mono bold">${rp(gt.qty)}</td>
              <td class="r mono bold">Rp ${rp(gt.rev)}</td>
              <td class="r mono bold">Rp ${rp(gt.admin)}</td>
              <td class="r mono bold">Rp ${rp(gt.pack)}</td>
              <td class="r mono bold">Rp ${rp(gt.ads)}</td>
              <td class="r mono bold">Rp ${rp(gt.hpp)}</td>
              <td class="r mono bold">${formatRpSigned(gt.profit)}</td>
            </tr>
          </tfoot>
        </table>
      `;
    }

    const fullHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escHtml(previewObj.reportTitle)}</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 0; font-size: 11px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
    .hdr-l { display: flex; gap: 12px; align-items: center; }
    .logo { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; border: 1px solid #cbd5e1; }
    .hdr-title { font-size: 16px; font-weight: 800; }
    .hdr-r { text-align: right; }
    .doc-title { font-size: 13px; font-weight: 800; color: #1d4ed8; text-transform: uppercase; }
    .sub { font-size: 10px; color: #64748b; }
    .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; background: #f8fafc; }
    .kpi.hi { border-color: #10b981; background: #ecfdf5; }
    .kpi span { display: block; font-size: 9.5px; color: #64748b; font-weight: 700; text-transform: uppercase; }
    .kpi strong { display: block; font-size: 13px; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th { background: #f1f5f9; padding: 7px 6px; border-bottom: 1.5px solid #cbd5e1; text-align: left; }
    td { padding: 6px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    tfoot td { border-top: 2px solid #0f172a; background: #f8fafc; }
    .c { text-align: center; }
    .r { text-align: right; }
    .bold { font-weight: 700; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 9.5px; font-weight: 700; white-space: nowrap; }
    .pill.amber { background: #fef3c7; color: #92400e; }
    .pill.green { background: #d1fae5; color: #065f46; }
    .red { color: #dc2626; }
    .green-txt { color: #047857; }
    .chk-box { display: inline-block; width: 13px; height: 13px; border: 1.5px solid #64748b; border-radius: 3px; }
    .ftr { margin-top: 16px; padding-top: 8px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; }
  </style>
</head>
<body>
  <div class="hdr">
    <div class="hdr-l">
      ${showLogo ? `<img src="${escHtml(logoUrl)}" class="logo" alt="Logo" />` : ''}
      <div>
        <div class="hdr-title">${escHtml(pdfCfg.headerTitle)}</div>
        <div class="sub">${escHtml(pdfCfg.headerSubtitle)}</div>
        <div class="sub">${escHtml(pdfCfg.headerAddress)}</div>
      </div>
    </div>
    <div class="hdr-r">
      <div class="doc-title">${escHtml(previewObj.reportTitle)}</div>
      <div class="sub">Channel: <strong>${escHtml(previewObj.channelLabel)}</strong></div>
      <div class="sub">Dicetak: <strong>${escHtml(previewObj.printedAt)}</strong></div>
    </div>
  </div>
  ${bodyHtml}
  <div class="ftr">
    <span>${escHtml(pdfCfg.footerNote)}</span>
    <span>Dicetak pada ${escHtml(previewObj.printedAt)}</span>
  </div>
</body>
</html>`;

    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(fullHtml);
        doc.close();
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setTimeout(() => iframe.remove(), 1200);
        }, 250);
      }
      showToast('Dialog Cetak / Simpan PDF dibuka');
    } catch (_) {
      showToast('Gagal membuka dialog cetak PDF', 'warn');
    }
  };

  // Start simulated installation progress when entering Step 4
  useEffect(() => {
    if (!installerOpen || installStep !== 4) return;
    setInstallProgress(0);
    setInstallLogs([`Menyiapkan direktori instalasi: ${installPath}`]);

    const stepsLog = [
      { pct: 14, msg: `Membuat folder tujuan di ${installPath}...` },
      { pct: 32, msg: 'Mengekstrak paket inti rexora-ledger-v6.3.asar (18.4 MB)...' },
      { pct: 51, msg: 'Memasang modul SheetJS Excel (.xlsx/.xls) & PDF Engine...' },
      { pct: 68, msg: 'Mengonfigurasi database HPP Enzio Kids & Multi-Channel...' },
      { pct: 84, msg: installOptions.desktopShortcut ? 'Membuat App Icon shortcut di Desktop...' : 'Melewati pembuatan shortcut Desktop...' },
      { pct: 95, msg: 'Mendaftarkan konfigurasi lokal & memverifikasi integritas file...' },
      { pct: 100, msg: 'Instalasi EnzioKids Admin Studio selesai dengan sempurna!' }
    ];

    let idx = 0;
    const timer = setInterval(() => {
      if (idx < stepsLog.length) {
        const cur = stepsLog[idx];
        setInstallProgress(cur.pct);
        setInstallLogs((prev) => [...prev, cur.msg]);
        idx++;
      } else {
        clearInterval(timer);
        setIsInstalled(true);
        setInstalledPathSaved(installPath);
        try {
          localStorage.setItem('rexora_installed_path', installPath);
        } catch (_) {}
        setTimeout(() => setInstallStep(5), 450);
      }
    }, 420);

    return () => clearInterval(timer);
  }, [installerOpen, installStep, installPath, installOptions.desktopShortcut]);


  const getShortStatusLabel = (statusText) => {
    const s = String(statusText || '').trim();
    if (!s) return '-';
    if (s.length <= 26) return s;
    const cutIdx = s.search(/[,;—–\-]|\s+namun\s+|\s+tetapi\s+|\s+hingga\s+/i);
    if (cutIdx > 4 && cutIdx <= 26) return s.slice(0, cutIdx).trim() + '…';
    return s.slice(0, 24).trim() + '…';
  };

  const handleOpenInstaller = () => {
    setInstallStep(1);
    setInstallProgress(0);
    setInstallLogs([]);
    setInstallerOpen(true);
  };

  const handleLaunchDesktopApp = () => {
    setLaunchingSplash(true);
    setSplashProgress(15);
    const t1 = setTimeout(() => setSplashProgress(58), 260);
    const t2 = setTimeout(() => setSplashProgress(92), 620);
    const t3 = setTimeout(() => {
      setSplashProgress(100);
      setLaunchingSplash(false);
      setAppViewMode('dashboard');
    }, 950);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  };

  const handleDownloadFullZipPackage = () => {
    try {
      const files = buildDesktopPackageFiles(db, installPath);
      const zipBlob = createZipBlob(files);
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'EnzioKids_Ledger_v6.3_Desktop_App.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('Folder lengkap + Installer Mac/Windows (.zip) berhasil diunduh!');
    } catch (_) {
      showToast('Gagal membuat file ZIP paket desktop', 'warn');
    }
  };

  const handleSwitchInstallOs = (os) => {
    setInstallOs(os);
    setInstallPath(os === 'macos' ? '/Applications/EnzioKids Admin.app' : 'C:\\Program Files\\EnzioKids Admin Studio');
  };

  const handleCreateCustomFolder = () => {
    const clean = newFolderName.trim().replace(/[<>:"|?*]/g, '');
    if (!clean) return;
    const sep = browserSelectedPath.includes('/') ? '/' : '\\';
    const joined = `${browserSelectedPath.replace(/[\\/]+$/, '')}${sep}${clean}`;
    if (!customFolders.includes(joined)) {
      setCustomFolders((prev) => [...prev, joined]);
    }
    setBrowserSelectedPath(joined);
    setNewFolderName('');
    showToast(`Folder "${clean}" ditambahkan`);
  };

  const handleDownloadRealInstallerScript = () => {
    const isMac = installOs === 'macos';
    const targetDir = installPath.trim() || (isMac ? '/Applications/EnzioKidsLedger' : 'C:\\Program Files\\EnzioKids Admin Studio');
    const content = isMac
      ? `#!/bin/bash\n# EnzioKids Admin — macOS Custom Path Installer\nTARGET_DIR="${targetDir}"\necho "==================================================="\necho "  Installing EnzioKids Admin"\necho "  Lokasi: $TARGET_DIR"\necho "==================================================="\nmkdir -p "$TARGET_DIR"\ncp -R "$(dirname "$0")"/* "$TARGET_DIR"/ 2>/dev/null || true\necho "Instalasi selesai di $TARGET_DIR"\nopen "$TARGET_DIR"\n`
      : `@echo off\r\nREM EnzioKids Admin — Windows Custom Path Installer\r\nset "TARGET_DIR=${targetDir}"\r\necho ===================================================\r\necho   Installing EnzioKids Admin\r\necho   Lokasi: %TARGET_DIR%\r\necho ===================================================\r\nif not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%"\r\nxcopy "%~dp0*" "%TARGET_DIR%\\" /E /I /Y >nul 2>nul\r\necho Instalasi selesai di %TARGET_DIR%\r\nexplorer "%TARGET_DIR%"\r\npause\r\n`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = isMac ? 'Install_EnzioKids_macOS.command' : 'Install_EnzioKids_Windows.bat';
    a.click();
    showToast(`Script installer (${isMac ? '.command' : '.bat'}) untuk "${targetDir}" diunduh!`);
  };

  const renderChannelBadgeIcon = (ch, size = 'sm') => {
    const dim = size === 'lg' ? 'h-10 w-10 rounded-xl text-sm' : size === 'md' ? 'h-6 w-6 rounded-md text-[11px]' : 'h-5 w-5 rounded-md text-[10px]';
    if (ch?.logoUrl) {
      return (
        <img
          src={ch.logoUrl}
          alt={ch.short}
          className={`${dim} shrink-0 border border-white/20 bg-white object-cover shadow-xs`}
        />
      );
    }
    return (
      <span
        className={`flex ${dim} shrink-0 items-center justify-center font-extrabold text-white`}
        style={{ backgroundColor: ch?.color || '#3B82F6' }}
      >
        {ch?.platform === 'TikTok' ? 'T' : 'S'}
      </span>
    );
  };

  const navItems = [
    { id: 'overview', label: 'Beranda', icon: LayoutDashboard, group: 'RINGKASAN' },
    { id: 'analysis', label: 'Analisa Profit', icon: TrendingUp, group: 'RINGKASAN' },
    { id: 'recap', label: 'Rekap Semua Toko', icon: BarChart3, group: 'RINGKASAN' },
    { id: 'files', label: 'File Laporan', icon: FolderKanban, badge: channelFiles.length, badgeTone: 'slate', group: '1. OPERASIONAL HARIAN' },
    { id: 'orders', label: 'Daftar Pesanan', icon: ShoppingBag, badge: data.uniqueOrderCount, badgeTone: 'rose', group: '1. OPERASIONAL HARIAN' },
    { id: 'products', label: 'Rekap Produk', icon: Package, group: '1. OPERASIONAL HARIAN' },
    { id: 'hpp', label: 'Harga Jual & HPP', icon: Tag, badge: Object.keys(channelHppMap).length, badgeTone: 'slate', group: '2. MODAL & BIAYA' },
    { id: 'ads', label: 'Iklan & Promo', icon: Megaphone, badge: channelAdsList.length, badgeTone: 'amber', group: '2. MODAL & BIAYA' },
    { id: 'tarif', label: 'Tarif Admin', icon: SlidersHorizontal, group: '2. MODAL & BIAYA' },
    { id: 'pricing', label: 'Kalkulator Harga', icon: Calculator, group: '2. MODAL & BIAYA' },
    { id: 'settings', label: 'Pengaturan', icon: Settings, group: '3. SISTEM' }
  ];

  // =========================================================
  // 6. VIEW RENDERERS (SWITCH CASE)
  // =========================================================
  const renderPageContent = () => {
    switch (activePage) {
      case 'overview':
        return (
          <div className="space-y-5">
            {/* Alur Kerja Cepat (4 Langkah Jelas) */}
            <div className={`rounded-2xl border p-4 ${th.card}`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold tracking-tight">Alur Kerja Cepat — {currentChannel.name}</h2>
                  <p className={`text-[11px] ${th.muted}`}>
                    Ikuti 4 langkah berurutan agar data omzet, Harga Jual Fix, HPP, iklan, dan margin bersih selalu akurat.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    data.zeroCount > 0
                      ? darkMode
                        ? 'border-amber-500/30 bg-amber-500/15 text-amber-300'
                        : 'border-amber-300 bg-amber-50 text-amber-800'
                      : darkMode
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {data.zeroCount > 0 ? (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {rp(data.zeroCount)} baris butuh HPP
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Data siap dianalisa
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                <button
                  type="button"
                  onClick={() => csvInputRef.current?.click()}
                  className={`group flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    darkMode
                      ? 'border-slate-800 bg-slate-900/70 hover:border-blue-500/50'
                      : 'border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/60'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-extrabold text-white">
                    1
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>Upload Laporan</span>
                      <ArrowRight className="h-3.5 w-3.5 text-blue-600 transition group-hover:translate-x-0.5" />
                    </div>
                    <p className={`mt-0.5 text-[11px] ${th.muted}`}>
                      {channelFiles.length > 0 ? `${channelFiles.length} file terupload • + Tambah` : 'Import Excel / CSV toko'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFilterHppZero(data.zeroCount > 0);
                    setActivePage('hpp');
                  }}
                  className={`group flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    data.zeroCount > 0
                      ? darkMode
                        ? 'border-amber-500/40 bg-amber-950/30 hover:border-amber-400'
                        : 'border-amber-300 bg-amber-50 hover:border-amber-400'
                      : darkMode
                      ? 'border-slate-800 bg-slate-900/70 hover:border-emerald-500/50'
                      : 'border-slate-200 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50/50'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold text-white ${
                      data.zeroCount > 0 ? 'bg-amber-600' : 'bg-emerald-600'
                    }`}
                  >
                    2
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>Harga Jual &amp; HPP</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500 transition group-hover:translate-x-0.5" />
                    </div>
                    <p className={`mt-0.5 text-[11px] font-medium ${data.zeroCount > 0 ? (darkMode ? 'text-amber-300' : 'text-amber-800') : (darkMode ? 'text-emerald-400' : 'text-emerald-700')}`}>
                      {data.zeroCount > 0 ? `${rp(data.zeroCount)} HPP masih kosong` : 'Harga fix & HPP siap ✓'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePage('ads')}
                  className={`group flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    darkMode
                      ? 'border-slate-800 bg-slate-900/70 hover:border-indigo-500/50'
                      : 'border-slate-200 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/50'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-extrabold text-white">
                    3
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>Catat Iklan &amp; Promo</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500 transition group-hover:translate-x-0.5" />
                    </div>
                    <p className={`mt-0.5 text-[11px] ${th.muted}`}>
                      {data.adsTotal > 0 ? `Tercatat Rp ${rp(data.adsTotal)}` : 'Input biaya iklan / voucher'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePage('analysis')}
                  className={`group flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    darkMode
                      ? 'border-slate-800 bg-slate-900/70 hover:border-emerald-500/50'
                      : 'border-slate-200 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50/50'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-extrabold text-white dark:bg-slate-700">
                    4
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>Analisa Profit</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500 transition group-hover:translate-x-0.5" />
                    </div>
                    <p className={`mt-0.5 text-[11px] ${th.muted}`}>
                      Margin {data.marginPct.toFixed(1)}% • Cek produk &amp; rekap
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {data.rows.length === 0 && (
              <div className={`rounded-2xl border-2 border-dashed p-8 text-center ${darkMode ? 'border-slate-700 bg-slate-900/60' : 'border-slate-300 bg-white'}`}>
                <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border ${th.subCard}`}>
                  <FileSpreadsheet className="h-6 w-6 text-blue-600" />
                </div>
                <h2 className="text-base font-bold">Upload Laporan Excel / CSV {currentChannel.name}</h2>
                <p className={`mx-auto mt-1 max-w-lg text-xs ${th.muted}`}>
                  Mendukung file Excel asli (<strong>.xlsx / .xls</strong>) maupun <strong>.csv</strong> langsung dari Shopee Seller Center &amp; TikTok Shop.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
                  <label className="flex items-center gap-2">
                    <span className={th.muted}>Tanggal:</span>
                    <input
                      type="date"
                      value={uploadDate}
                      onChange={(e) => setUploadDate(e.target.value)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs outline-none ${th.input}`}
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className={th.muted}>Label:</span>
                    <input
                      type="text"
                      value={uploadLabel}
                      onChange={(e) => setUploadLabel(e.target.value)}
                      placeholder="mis. Rekap Mingguan"
                      className={`rounded-lg border px-2.5 py-1.5 text-xs outline-none ${th.input}`}
                    />
                  </label>
                </div>
                <button
                  onClick={() => csvInputRef.current?.click()}
                  className={`mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${th.btnPrimary}`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  {excelLoading ? 'Membaca Excel...' : 'Pilih File Excel (.xlsx) / CSV'}
                </button>
              </div>
            )}

            {/* Row 1: 4 Primary KPI Cards */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              <div className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 ${th.card}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${th.muted}`}>Omzet Kotor (Subtotal)</span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-50 text-blue-700'}`}>
                    <DollarSign className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2 font-mono text-xl font-extrabold tracking-tight tabular-nums">Rp {rp(data.rev)}</div>
                <div className={`mt-1 text-[11px] font-medium ${th.muted}`}>
                  {rp(data.uniqueOrderCount)} pesanan • {rp(data.qtyTotal)} pcs
                </div>
              </div>

              <div className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 ${th.card}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${th.muted}`}>Estimasi Dana Cair</span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-indigo-500/15 text-indigo-400' : 'bg-indigo-50 text-indigo-700'}`}>
                    <Wallet className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2 font-mono text-xl font-extrabold tracking-tight tabular-nums">Rp {rp(data.netPayout)}</div>
                <div className={`mt-1 text-[11px] font-medium ${th.muted}`}>
                  Potongan Rp {rp(data.admin + data.pack + data.voucherOnlyTotal)}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 ${th.card}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${th.muted}`}>Total Modal (HPP)</span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
                    <Tag className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2 font-mono text-xl font-extrabold tracking-tight tabular-nums">Rp {rp(data.hpp)}</div>
                <div className={`mt-1 text-[11px] font-medium ${data.zeroCount > 0 ? (darkMode ? 'text-amber-400' : 'text-amber-700') : th.muted}`}>
                  {rp(data.zeroCount)} baris HPP kosong
                </div>
              </div>

              <div
                className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 ${
                  data.profit < 0
                    ? darkMode
                      ? 'border-rose-400/30 bg-rose-950/35 backdrop-blur-xl shadow-[0_12px_30px_-8px_rgba(244,63,94,0.22),inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'border-rose-300 bg-rose-50 shadow-sm'
                    : darkMode
                    ? 'border-emerald-400/25 bg-emerald-950/30 backdrop-blur-xl shadow-[0_12px_30px_-8px_rgba(16,185,129,0.2),inset_0_1px_0_rgba(255,255,255,0.06)]'
                    : 'border-emerald-300 bg-emerald-50 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${th.muted}`}>Keuntungan Bersih</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                      data.profit < 0
                        ? darkMode
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-rose-100 text-rose-700'
                        : darkMode
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {data.marginPct.toFixed(1)}%
                  </span>
                </div>
                <div
                  className={`mt-2 font-mono text-xl font-extrabold tracking-tight tabular-nums ${
                    data.profit < 0
                      ? darkMode
                        ? 'text-rose-400'
                        : 'text-rose-700'
                      : darkMode
                      ? 'text-emerald-400'
                      : 'text-emerald-700'
                  }`}
                >
                  {formatRpSigned(data.profit)}
                </div>
                <div className={`mt-1 text-[11px] font-medium ${th.muted}`}>
                  {data.adsTotal > 0 ? `Dipotong iklan & voucher Rp ${rp(data.adsTotal)}` : 'Setelah admin, packing & HPP'}
                </div>
              </div>
            </div>

            {/* Row 2: 6 Compact Operational & Shipping KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              <div className={`rounded-xl border p-3 ${th.card}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${th.muted}`}>Biaya Admin</span>
                  <Receipt className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-sm font-bold tabular-nums">Rp {rp(data.admin)}</span>
                  <span className="font-mono text-[10px] font-bold text-amber-500">{data.totalPct.toFixed(1)}%</span>
                </div>
              </div>

              <div className={`rounded-xl border p-3 ${th.card}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${th.muted}`}>Biaya Packing</span>
                  <Box className="h-3.5 w-3.5 text-violet-500" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-sm font-bold tabular-nums">Rp {rp(data.pack)}</span>
                  <span className={`font-mono text-[10px] font-semibold ${th.muted}`}>
                    {data.packingMode === 'per_order' ? `${data.uniqueOrderCount} pkt` : `${data.qtyTotal} pcs`}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setActivePage('ads')}
                className={`rounded-xl border p-3 text-left transition hover:border-amber-500/50 ${th.card}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${th.muted}`}>Iklan &amp; Voucher</span>
                  <Megaphone className="h-3.5 w-3.5 text-pink-500" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-sm font-bold tabular-nums">Rp {rp(data.adsTotal)}</span>
                  <span className="font-mono text-[10px] font-bold text-amber-500">
                    {data.adsTotal > 0 ? `${data.roas.toFixed(1)}x` : '+ Input'}
                  </span>
                </div>
              </button>

              <button
                onClick={() => {
                  setFilterShipStatus('need_ship');
                  setActivePage('orders');
                }}
                className={`rounded-xl border p-3 text-left transition hover:border-amber-500/50 ${th.card}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${th.muted}`}>Perlu Dikirim</span>
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-sm font-bold tabular-nums">{rp(data.needShipOrders)} pkt</span>
                  <span className="font-mono text-[10px] font-bold text-amber-500">{rp(data.needShipPcs)} pcs</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setFilterShipStatus('shipped');
                  setActivePage('orders');
                }}
                className={`rounded-xl border p-3 text-left transition hover:border-emerald-500/50 ${th.card}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${th.muted}`}>Sudah Dikirim</span>
                  <Truck className="h-3.5 w-3.5 text-emerald-500" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-sm font-bold tabular-nums">{rp(data.shippedOrders)} pkt</span>
                  <span className="font-mono text-[10px] font-bold text-emerald-500">{rp(data.shippedPcs)} pcs</span>
                </div>
              </button>

              <div className={`rounded-xl border p-3 ${th.card}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${th.muted}`}>Rasio Batal</span>
                  <XCircle className="h-3.5 w-3.5 text-rose-500" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-sm font-bold tabular-nums">{data.cancelRate.toFixed(1)}%</span>
                  <span className="font-mono text-[10px] font-bold text-rose-500">{rp(data.cancels.length)} batal</span>
                </div>
              </div>
            </div>

            {/* Row 3: Sales & Net Profit Area Chart */}
            <div
              className={`relative grid grid-cols-1 gap-5 overflow-hidden rounded-2xl border p-5 lg:grid-cols-12 ${
                darkMode
                  ? 'border-white/[0.1] bg-gradient-to-br from-slate-900/65 via-slate-900/50 to-indigo-950/45 backdrop-blur-2xl shadow-[0_16px_42px_-12px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'border-slate-200 bg-white shadow-sm'
              }`}
            >
              {/* Soft Ambient Orbs (Dark Mode only) */}
              {darkMode && (
                <>
                  <div className="pointer-events-none absolute -top-16 left-1/4 h-44 w-44 rounded-full bg-sky-500/15 blur-3xl" />
                  <div className="pointer-events-none absolute -bottom-16 right-12 h-48 w-48 rounded-full bg-emerald-500/14 blur-3xl" />
                </>
              )}
              <div className="relative z-10 flex flex-col justify-between lg:col-span-4">
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${
                      darkMode
                        ? 'border-sky-500/25 bg-sky-500/10 text-sky-300'
                        : 'border-blue-200 bg-blue-50 text-blue-700'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                    LIVE ANALYTICS
                  </span>
                  <h2 className="mt-2.5 text-base font-extrabold tracking-tight">Sales &amp; Net Profit Report</h2>
                  <p className={`mt-0.5 text-xs ${th.muted}`}>Ringkasan omzet &amp; margin bersih {currentChannel.name}</p>
                  <div className="mt-4 font-mono text-2xl font-extrabold tracking-tight tabular-nums">Rp {rp(data.rev)}</div>
                  <p className={`mt-1.5 text-xs font-semibold ${darkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    Cair: Rp {rp(data.netPayout)} • HPP: Rp {rp(data.hpp)}
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                    Total Sales
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                    Net Profit
                  </span>
                </div>
              </div>

              <div className={`relative z-10 h-56 rounded-2xl border p-3 lg:col-span-8 ${th.subCard}`}>
                {salesChartData.length === 0 ? (
                  <div className={`flex h-full items-center justify-center text-xs ${th.muted}`}>
                    Belum ada data transaksi untuk menampilkan grafik
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.01} />
                        </linearGradient>
                        <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#E2E8F0'} vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: darkMode ? '#94A3B8' : '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={formatShortRp}
                        tick={{ fontSize: 11, fill: darkMode ? '#94A3B8' : '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                        width={54}
                      />
                      <Tooltip content={<CustomChartTooltip darkMode={darkMode} />} />
                      <Area
                        type="monotone"
                        dataKey="Total Sales"
                        stroke="#3B82F6"
                        strokeWidth={2.5}
                        fill="url(#gradSales)"
                      />
                      <Area
                        type="monotone"
                        dataKey="Net Profit"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        fill="url(#gradProfit)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Row 4: Last Transactions + Top Products */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className={`rounded-2xl border p-5 xl:col-span-8 ${th.card}`}>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold">Last Transactions</h3>
                    <p className={`text-xs ${th.muted}`}>Transaksi terbaru dari {currentChannel.name}</p>
                  </div>
                  <button
                    onClick={() => setActivePage('orders')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${th.btnSoft}`}
                  >
                    View All →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b ${th.thead}`}>
                        <th className="px-3 py-2.5 font-semibold">Order ID</th>
                        <th className="px-3 py-2.5 text-center font-semibold">Status</th>
                        <th className="px-3 py-2.5 font-semibold">Produk &amp; Variasi</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Harga</th>
                        <th className="px-3 py-2.5 text-right font-semibold">HPP</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Margin</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className={`py-8 text-center ${th.muted}`}>
                            Belum ada transaksi di channel ini.
                          </td>
                        </tr>
                      ) : (
                        data.rows.slice(0, 6).map((r, i) => (
                          <tr
                            key={`${r.orderId}-${i}`}
                            className={`border-b transition ${th.trHover} ${
                              r.profit < 0
                                ? darkMode
                                  ? 'bg-rose-950/20'
                                  : 'bg-rose-50/60'
                                : r.unitHpp === 0
                                ? darkMode
                                  ? 'bg-amber-950/20'
                                  : 'bg-amber-50/60'
                                : ''
                            }`}
                          >
                            <td className="px-3 py-2.5 font-mono text-[11px] whitespace-nowrap">{r.orderId}</td>
                            <td className="px-3 py-2.5 text-center">
                              {String(r.status || '').length > 26 ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setStatusInfoPopup({ row: r, status: r.status });
                                  }}
                                  title="Klik untuk melihat informasi status lengkap"
                                  className={`inline-flex max-w-[175px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold transition hover:opacity-85 ${
                                    r.shipCat === 'need_ship'
                                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                  }`}
                                >
                                  <span className="truncate">{getShortStatusLabel(r.status)}</span>
                                  <span className="rounded-full bg-current/15 px-1 text-[9px] font-extrabold">i</span>
                                </button>
                              ) : (
                                <span
                                  className={`inline-flex min-w-[108px] items-center justify-center whitespace-nowrap rounded-full px-3 py-1 text-center text-[10.5px] font-bold ${
                                    r.shipCat === 'need_ship'
                                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                  }`}
                                >
                                  {r.status}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <ProductNameCell
                                name={r.prod}
                                vari={r.vari}
                                categories={db.keywordCategories || DEFAULT_KEYWORD_CATEGORIES}
                                onCategoryClick={(cid) => {
                                  setSelectedCategoryId(cid);
                                  setActivePage('products');
                                }}
                                darkMode={darkMode}
                              />
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums">{r.qty}</td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums">Rp {rp(r.rev)}</td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums">Rp {rp(r.totalHpp)}</td>
                            <td
                              className={`px-3 py-2.5 text-right font-mono font-bold tabular-nums ${
                                r.profit < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {formatRpSigned(r.profit)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={`rounded-2xl border p-5 xl:col-span-4 ${th.card}`}>
                <div className="mb-4 flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <div>
                    <h3 className="text-sm font-bold">Produk Terlaris</h3>
                    <p className={`text-xs ${th.muted}`}>Klik produk untuk detail atau klik kategori untuk filter</p>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {prodList.length === 0 ? (
                    <div className={`py-8 text-center text-xs ${th.muted}`}>Belum ada produk terjual.</div>
                  ) : (
                    prodList.slice(0, 5).map((p, idx) => (
                      <div
                        key={`${p.prod}-${p.vari}`}
                        onClick={() => setSelectedProductModal(p)}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-2.5 transition hover:border-blue-500/40 ${th.subCard}`}
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 font-mono text-[11px] font-bold text-lime-400">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <ProductNameCell
                            name={p.prod}
                            categories={db.keywordCategories || DEFAULT_KEYWORD_CATEGORIES}
                            onCategoryClick={(cid) => {
                              setSelectedCategoryId(cid);
                              setActivePage('products');
                            }}
                            compact
                            darkMode={darkMode}
                          />
                          <div className={`mt-1 text-[11px] ${th.muted}`}>
                            {p.vari} • {p.qty} pcs
                          </div>
                        </div>
                        <div className="shrink-0 font-mono text-xs font-bold tabular-nums">Rp {rp(p.rev)}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 'analysis': {
        const aov = data.uniqueOrderCount > 0 ? Math.round(data.rev / data.uniqueOrderCount) : 0;
        const pPerOrd = data.uniqueOrderCount > 0 ? Math.round(data.profit / data.uniqueOrderCount) : 0;
        const pPerQty = data.qtyTotal > 0 ? Math.round(data.profit / data.qtyTotal) : 0;
        const codPct = data.qtyTotal > 0 ? (data.codPcs / data.qtyTotal) * 100 : 0;
        const hppKeys = Object.keys(channelHppMap);
        const hppFilled = hppKeys.filter((k) => Number(channelHppMap[k]?.hpp) > 0).length;

        // Region breakdown
        const regMap = {};
        data.rows.forEach((r) => {
          const prov = String(r.province || '').trim();
          const city = String(r.city || '').trim();
          const label = [prov, city].filter(Boolean).join(' — ') || 'Tidak Tercatat';
          const shortLabel = city || prov || 'Lainnya';
          if (!regMap[label]) regMap[label] = { label, shortLabel, qty: 0, rev: 0 };
          regMap[label].qty += r.qty;
          regMap[label].rev += r.rev;
        });
        const regList = Object.values(regMap)
          .map((rg) => ({
            ...rg,
            sharePct: data.qtyTotal > 0 ? (rg.qty / data.qtyTotal) * 100 : 0
          }))
          .sort((a, b) => (regionChartMetric === 'rev' ? b.rev - a.rev : b.qty - a.qty || b.rev - a.rev))
          .slice(0, 10);

        // Payment Method breakdown
        const PAY_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4'];
        const payMap = {};
        data.rows.forEach((r) => {
          const rawPm = String(r.payMethod || '').trim() || 'Lainnya';
          const pmLow = rawPm.toLowerCase();
          const normPm =
            pmLow.includes('cod') || pmLow.includes('bayar di tempat')
              ? 'COD'
              : pmLow.includes('spaylater')
              ? 'SPayLater'
              : pmLow.includes('shopeepay')
              ? 'ShopeePay'
              : pmLow.includes('transfer')
              ? 'Transfer Bank'
              : rawPm;
          if (!payMap[normPm]) payMap[normPm] = { name: normPm, qty: 0, rev: 0 };
          payMap[normPm].qty += r.qty;
          payMap[normPm].rev += r.rev;
        });
        const payList = Object.values(payMap)
          .sort((a, b) => b.qty - a.qty || b.rev - a.rev)
          .map((p, idx) => ({
            ...p,
            sharePct: data.qtyTotal > 0 ? (p.qty / data.qtyTotal) * 100 : 0,
            color: PAY_COLORS[idx % PAY_COLORS.length]
          }));

        // Courier breakdown
        const courierMap = {};
        data.rows.forEach((r) => {
          const cou = String(r.courier || '').trim() || 'Kurir Standar';
          if (!courierMap[cou]) courierMap[cou] = { name: cou, qty: 0, rev: 0 };
          courierMap[cou].qty += r.qty;
          courierMap[cou].rev += r.rev;
        });
        const courierList = Object.values(courierMap)
          .sort((a, b) => b.qty - a.qty || b.rev - a.rev)
          .map((c) => ({
            ...c,
            sharePct: data.qtyTotal > 0 ? (c.qty / data.qtyTotal) * 100 : 0
          }));

        // Courier & Payment combined table
        const shipMap = {};
        data.rows.forEach((r) => {
          const label = [r.courier || 'Kurir Standar', r.payMethod].filter(Boolean).join(' • ');
          if (!shipMap[label]) shipMap[label] = { label, qty: 0, rev: 0 };
          shipMap[label].qty += r.qty;
          shipMap[label].rev += r.rev;
        });
        const shipList = Object.values(shipMap).sort((a, b) => b.qty - a.qty || b.rev - a.rev).slice(0, 8);

        // Cancel Reasons
        const canMap = {};
        data.cancels.forEach((c) => {
          const reason = String(c.cancelReason || c.status || 'Dibatalkan').trim();
          canMap[reason] = (canMap[reason] || 0) + 1;
        });
        const canList = Object.entries(canMap).sort((a, b) => b[1] - a[1]);

        // 13-Column Period Reconciliation
        const pMap = {};
        const perFile = computeSelectedFilesForChannel(db, activeChannel).perFileStats;
        perFile.forEach((f) => {
          const pKey = analysisPeriod === 'all' ? `${f.reportDate} — ${f.label}` : getPeriodKey(f.reportDate, analysisPeriod);
          if (!pMap[pKey]) {
            pMap[pKey] = {
              period: pKey,
              orders: 0,
              qty: 0,
              rev: 0,
              admin: 0,
              pack: 0,
              adsOnly: 0,
              voucherOnly: 0,
              payout: 0,
              hpp: 0,
              profit: 0
            };
          }
          pMap[pKey].orders += f.orders;
          pMap[pKey].qty += f.qty;
          pMap[pKey].rev += f.rev;
          pMap[pKey].admin += f.admin;
          pMap[pKey].pack += f.pack;
          pMap[pKey].adsOnly += f.adsOnly;
          pMap[pKey].voucherOnly += f.voucherOnly;
          pMap[pKey].payout += f.payout;
          pMap[pKey].hpp += f.hpp;
          pMap[pKey].profit += f.profit;
        });
        const pRows = Object.values(pMap).sort((a, b) => b.period.localeCompare(a.period));

        const compBars = [
          { lbl: 'Keuntungan Bersih Akhir', val: data.profit, col: '#10B981' },
          { lbl: 'Modal HPP', val: data.hpp, col: '#3B82F6' },
          { lbl: 'Biaya Admin', val: data.admin, col: '#F59E0B' },
          { lbl: 'Biaya Packing', val: data.pack, col: '#8B5CF6' },
          { lbl: 'Biaya Iklan', val: data.adsOnlyTotal, col: '#EC4899' },
          { lbl: 'Voucher & Giveaway', val: data.voucherOnlyTotal + (data.giveawayOnlyTotal || 0), col: '#06B6D4' }
        ];
        const maxComp = Math.max(1, data.rev);
        const topMarginRows = [...prodList].sort((a, b) => b.profit - a.profit).slice(0, 8);

        const cmpList =
          compareChannelId === '__all__'
            ? allChannelComparison
            : allChannelComparison.filter((c) => c.id === activeChannel || c.id === compareChannelId);

        return (
          <div className="space-y-5">
            {/* Hero KPI Summary Card */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">Dashboard Analysis — {currentChannel.name}</h2>
                  <p className={`text-xs ${th.muted}`}>
                    Analisa struktur biaya, perbandingan antar toko, sebaran wilayah, distribusi kurir &amp; metode bayar, serta pembatalan.
                  </p>
                </div>
                <select
                  value={analysisPeriod}
                  onChange={(e) => setAnalysisPeriod(e.target.value)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none ${th.input}`}
                >
                  <option value="all">Per File / Laporan</option>
                  <option value="daily">Harian (Per Tanggal)</option>
                  <option value="monthly">Bulanan (YYYY-MM)</option>
                  <option value="yearly">Tahunan (YYYY)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <div className={`rounded-xl border p-3 ${th.subCard}`}>
                  <div className={`text-[11px] font-semibold ${th.muted}`}>Avg Order Value</div>
                  <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">Rp {rp(aov)}</div>
                  <div className={`mt-0.5 text-[10px] ${th.muted}`}>
                    {rp(data.uniqueOrderCount)} ord • {rp(data.qtyTotal)} pcs
                  </div>
                </div>
                <div className={`rounded-xl border p-3 ${th.subCard}`}>
                  <div className={`text-[11px] font-semibold ${th.muted}`}>Net Profit / Order</div>
                  <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">{formatRpSigned(pPerOrd)}</div>
                  <div className={`mt-0.5 text-[10px] ${th.muted}`}>Per pcs: {formatRpSigned(pPerQty)}</div>
                </div>
                <div className={`rounded-xl border p-3 ${th.subCard}`}>
                  <div className={`text-[11px] font-semibold ${th.muted}`}>Total Marketing</div>
                  <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">Rp {rp(data.adsTotal)}</div>
                  <div className={`mt-0.5 truncate text-[10px] ${th.muted}`}>
                    Ads Rp {rp(data.adsOnlyTotal)} • Vch Rp {rp(data.voucherOnlyTotal + (data.giveawayOnlyTotal || 0))}
                  </div>
                </div>
                <div className={`rounded-xl border p-3 ${th.subCard}`}>
                  <div className={`text-[11px] font-semibold ${th.muted}`}>ROAS &amp; ACOS</div>
                  <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">
                    {data.adsTotal > 0 ? `${data.roas.toFixed(2)}x` : '-'}
                  </div>
                  <div className={`mt-0.5 text-[10px] ${th.muted}`}>ACOS: {data.acos.toFixed(1)}%</div>
                </div>
                <div className={`rounded-xl border p-3 ${th.subCard}`}>
                  <div className={`text-[11px] font-semibold ${th.muted}`}>Rasio COD</div>
                  <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">{codPct.toFixed(1)}% COD</div>
                  <div className={`mt-0.5 text-[10px] ${th.muted}`}>
                    {rp(data.codPcs)} COD • {rp(data.nonCodPcs)} Non-COD
                  </div>
                </div>
                <div className={`rounded-xl border p-3 ${th.subCard}`}>
                  <div className={`text-[11px] font-semibold ${th.muted}`}>Kelengkapan HPP</div>
                  <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">
                    {hppFilled} / {hppKeys.length} SKU
                  </div>
                  <div className={`mt-0.5 text-[10px] ${data.zeroCount > 0 ? 'text-amber-500' : th.muted}`}>
                    HPP 0: {data.zeroCount} baris
                  </div>
                </div>
              </div>
            </div>

            {/* Donut Komposisi Omzet + Top 8 Margin Produk */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <div className={`rounded-2xl border p-5 ${th.card}`}>
                <h3 className="text-sm font-bold">Komposisi Alokasi Omzet</h3>
                <p className={`mb-3 text-xs ${th.muted}`}>Proporsi Profit Bersih, HPP, Admin, Packing, Iklan &amp; Voucher</p>
                <div className="relative h-56">
                  {donutChartData.length === 0 ? (
                    <div className={`flex h-full items-center justify-center text-xs ${th.muted}`}>Belum ada data omzet</div>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={donutChartData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={56}
                            outerRadius={84}
                            paddingAngle={3}
                          >
                            {donutChartData.map((entry, idx) => (
                              <Cell key={idx} fill={entry.color} stroke="none" />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomChartTooltip darkMode={darkMode} />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${th.muted}`}>Net Margin</span>
                        <span className="font-mono text-lg font-extrabold tabular-nums">{data.marginPct.toFixed(1)}%</span>
                      </div>
                    </>
                  )}
                </div>
                <div className="mt-3 space-y-2">
                  {compBars.map((b, i) => {
                    const pct = Math.max(0, Math.min(100, (Math.max(0, b.val) / maxComp) * 100));
                    return (
                      <div key={i} className="text-xs">
                        <div className="mb-1 flex justify-between font-medium">
                          <span>{b.lbl}</span>
                          <span className="font-mono tabular-nums">
                            {formatRpSigned(b.val)} ({((b.val / maxComp) * 100).toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: b.col }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={`rounded-2xl border p-5 ${th.card}`}>
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold">Top 8 Produk Berdasarkan Margin</h3>
                    <p className={`text-xs ${th.muted}`}>Klik bar grafik atau baris produk untuk popup nama &amp; detail lengkap</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-500">
                    <Info className="h-3 w-3" /> Popup Detail
                  </span>
                </div>
                <div className={`h-56 rounded-xl border p-2.5 ${th.subCard}`}>
                  {topMarginBarData.length === 0 ? (
                    <div className={`flex h-full items-center justify-center text-xs ${th.muted}`}>Belum ada data produk</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topMarginBarData} layout="vertical" margin={{ top: 4, right: 14, left: 6, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#E2E8F0'} horizontal={false} />
                        <XAxis
                          type="number"
                          tickFormatter={formatShortRp}
                          tick={{ fontSize: 10, fill: darkMode ? '#94A3B8' : '#64748B' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={120}
                          tick={{ fontSize: 10, fill: darkMode ? '#CBD5E1' : '#334155', fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<CustomChartTooltip darkMode={darkMode} />} />
                        <Bar
                          dataKey="Margin Produk"
                          fill="#10B981"
                          radius={[0, 4, 4, 0]}
                          barSize={10}
                          className="cursor-pointer"
                          onClick={(barData) => {
                            if (barData?.rawProduct) setSelectedProductModal(barData.rawProduct);
                          }}
                        />
                        <Bar
                          dataKey="Modal HPP"
                          fill="#3B82F6"
                          radius={[0, 4, 4, 0]}
                          barSize={10}
                          className="cursor-pointer"
                          onClick={(barData) => {
                            if (barData?.rawProduct) setSelectedProductModal(barData.rawProduct);
                          }}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
                <div className="mt-3 max-h-48 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b ${th.thead}`}>
                        <th className="py-2 font-semibold">Produk (Klik untuk Popup)</th>
                        <th className="py-2 text-right font-semibold">Qty</th>
                        <th className="py-2 text-right font-semibold">Margin</th>
                        <th className="py-2 text-right font-semibold">%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topMarginRows.map((p, i) => (
                        <tr
                          key={i}
                          onClick={() => setSelectedProductModal(p)}
                          title={`${p.prod} (${p.vari})`}
                          className={`cursor-pointer border-b transition ${th.trHover}`}
                        >
                          <td className="py-2 pr-2">
                            <ProductNameCell
                              name={p.prod}
                              vari={p.vari}
                              categories={db.keywordCategories || DEFAULT_KEYWORD_CATEGORIES}
                              compact
                              darkMode={darkMode}
                            />
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums">{p.qty}</td>
                          <td className="py-2 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatRpSigned(p.profit)}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums">{p.marginPct.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* PERBANDINGAN LAPORAN ANALYSIS ANTAR TOKO */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${darkMode ? 'bg-indigo-500/15 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                    <Store className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold">Perbandingan Performa Analysis Antar Toko</h3>
                    <p className={`text-xs ${th.muted}`}>
                      Bandingkan Omzet, Profit Bersih, Margin %, dan AOV antara <strong>{currentChannel.short}</strong> dengan toko lainnya
                    </p>
                  </div>
                </div>
                <select
                  value={compareChannelId}
                  onChange={(e) => setCompareChannelId(e.target.value)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none ${th.input}`}
                >
                  <option value="__all__">Bandingkan Semua Toko ({allChannelComparison.length})</option>
                  {Object.values(db.channels)
                    .filter((c) => c.id !== activeChannel)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {currentChannel.short} vs {c.short}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <div className={`h-60 rounded-xl border p-3 xl:col-span-5 ${th.subCard}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cmpList} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#E2E8F0'} vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10.5, fill: darkMode ? '#CBD5E1' : '#334155', fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={formatShortRp}
                        tick={{ fontSize: 10, fill: darkMode ? '#94A3B8' : '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                        width={52}
                      />
                      <Tooltip content={<CustomChartTooltip darkMode={darkMode} />} />
                      <Bar dataKey="Omzet Kotor" fill="#3B82F6" radius={[6, 6, 0, 0]} barSize={20} />
                      <Bar dataKey="Profit Bersih" fill="#10B981" radius={[6, 6, 0, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto xl:col-span-7">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b ${th.thead}`}>
                        <th className="px-2.5 py-2.5">Toko / Channel</th>
                        <th className="px-2.5 py-2.5 text-right">Ord</th>
                        <th className="px-2.5 py-2.5 text-right">Qty</th>
                        <th className="px-2.5 py-2.5 text-right">Omzet</th>
                        <th className="px-2.5 py-2.5 text-right">Admin %</th>
                        <th className="px-2.5 py-2.5 text-right">AOV</th>
                        <th className="px-2.5 py-2.5 text-right">Profit Bersih</th>
                        <th className="px-2.5 py-2.5 text-right">Margin</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cmpList.map((c) => (
                        <tr
                          key={c.id}
                          className={`border-b transition ${th.trHover} ${
                            c.isCurrent ? (darkMode ? 'bg-blue-500/10' : 'bg-blue-50/70') : ''
                          }`}
                        >
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                              <span className="font-bold">{c.fullName}</span>
                              {c.isCurrent && (
                                <span className="rounded-full bg-blue-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-blue-500">
                                  Aktif
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(c.orders)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(c.qty)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(c.rev)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{c.adminPct.toFixed(1)}%</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(c.aov)}</td>
                          <td
                            className={`px-2.5 py-2.5 text-right font-mono font-bold tabular-nums ${
                              c.profit < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {formatRpSigned(c.profit)}
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono font-semibold tabular-nums">
                            {c.marginPct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Top Daerah Chart + Metode Bayar Donut + Distribusi Kurir */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className={`rounded-2xl border p-5 xl:col-span-6 ${th.card}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold">Top Daerah (Sebaran Provinsi &amp; Kota)</h3>
                      <p className={`text-[11px] ${th.muted}`}>Top {regList.length} wilayah pembeli terbanyak</p>
                    </div>
                  </div>
                  <div className={`inline-flex rounded-xl border p-0.5 text-[11px] font-semibold ${th.subCard}`}>
                    <button
                      onClick={() => setRegionChartMetric('qty')}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        regionChartMetric === 'qty'
                          ? darkMode
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-900 text-white'
                          : th.muted
                      }`}
                    >
                      Qty (Pcs)
                    </button>
                    <button
                      onClick={() => setRegionChartMetric('rev')}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        regionChartMetric === 'rev' ? 'bg-emerald-600 text-white' : th.muted
                      }`}
                    >
                      Omzet (Rp)
                    </button>
                  </div>
                </div>

                <div className={`h-64 rounded-xl border p-2.5 ${th.subCard}`}>
                  {regList.length === 0 ? (
                    <div className={`flex h-full items-center justify-center text-xs ${th.muted}`}>Belum ada data wilayah</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={regList} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#E2E8F0'} horizontal={false} />
                        <XAxis
                          type="number"
                          tickFormatter={regionChartMetric === 'rev' ? formatShortRp : (v) => `${v}`}
                          tick={{ fontSize: 10, fill: darkMode ? '#94A3B8' : '#64748B' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="shortLabel"
                          width={108}
                          tick={{ fontSize: 10.5, fill: darkMode ? '#CBD5E1' : '#334155', fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<RichAnalyticsTooltip darkMode={darkMode} />} cursor={{ fill: darkMode ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }} />
                        <Bar
                          dataKey={regionChartMetric}
                          fill={regionChartMetric === 'rev' ? '#10B981' : '#3B82F6'}
                          radius={[0, 6, 6, 0]}
                          barSize={14}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="mt-3 max-h-52 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b ${th.thead}`}>
                        <th className="py-2 font-semibold">Provinsi — Kota</th>
                        <th className="py-2 text-right font-semibold">Qty</th>
                        <th className="py-2 text-right font-semibold">Omzet</th>
                        <th className="py-2 text-right font-semibold">Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {regList.map((rg, i) => (
                        <tr key={i} className={`border-b ${th.trHover}`}>
                          <td className="py-2 font-medium">{rg.label}</td>
                          <td className="py-2 text-right font-mono tabular-nums">{rp(rg.qty)}</td>
                          <td className="py-2 text-right font-mono tabular-nums">Rp {rp(rg.rev)}</td>
                          <td className="py-2 text-right font-mono text-[11px] font-semibold text-blue-500 tabular-nums">
                            {rg.sharePct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col gap-5 xl:col-span-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {/* Metode Pembayaran Donut Chart */}
                  <div className={`rounded-2xl border p-5 ${th.card}`}>
                    <div className="mb-2 flex items-center gap-2">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                        <CreditCard className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold">Metode Pembayaran</h3>
                        <p className={`text-[11px] ${th.muted}`}>Proporsi COD vs Non-COD</p>
                      </div>
                    </div>

                    <div className="relative h-48">
                      {payList.length === 0 ? (
                        <div className={`flex h-full items-center justify-center text-xs ${th.muted}`}>Belum ada data</div>
                      ) : (
                        <>
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={payList}
                                dataKey="qty"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={48}
                                outerRadius={72}
                                paddingAngle={3}
                              >
                                {payList.map((entry, idx) => (
                                  <Cell key={idx} fill={entry.color} stroke="none" />
                                ))}
                              </Pie>
                              <Tooltip content={<RichAnalyticsTooltip darkMode={darkMode} />} />
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${th.muted}`}>COD</span>
                            <span className="font-mono text-base font-extrabold tabular-nums">{codPct.toFixed(0)}%</span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="mt-2 space-y-1.5 text-xs">
                      {payList.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 truncate">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
                            <span className="truncate font-medium">{p.name}</span>
                          </span>
                          <span className="font-mono text-[11px] font-bold tabular-nums">
                            {p.qty} pcs <span className={th.muted}>({p.sharePct.toFixed(0)}%)</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Distribusi Kurir Horizontal BarChart */}
                  <div className={`rounded-2xl border p-5 ${th.card}`}>
                    <div className="mb-2 flex items-center gap-2">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-violet-500/15 text-violet-400' : 'bg-violet-50 text-violet-600'}`}>
                        <Truck className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold">Distribusi Kurir</h3>
                        <p className={`text-[11px] ${th.muted}`}>Volume pengiriman per ekspedisi</p>
                      </div>
                    </div>

                    <div className={`mt-2 h-60 rounded-xl border p-2 ${th.subCard}`}>
                      {courierList.length === 0 ? (
                        <div className={`flex h-full items-center justify-center text-xs ${th.muted}`}>Belum ada data kurir</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={courierList} layout="vertical" margin={{ top: 4, right: 14, left: 4, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#E2E8F0'} horizontal={false} />
                            <XAxis type="number" tick={{ fontSize: 10, fill: darkMode ? '#94A3B8' : '#64748B' }} axisLine={false} tickLine={false} />
                            <YAxis
                              type="category"
                              dataKey="name"
                              width={88}
                              tick={{ fontSize: 10, fill: darkMode ? '#CBD5E1' : '#334155', fontWeight: 600 }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip content={<RichAnalyticsTooltip darkMode={darkMode} />} cursor={{ fill: darkMode ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }} />
                            <Bar dataKey="qty" fill="#8B5CF6" radius={[0, 6, 6, 0]} barSize={14} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>
                </div>

                <div className={`rounded-2xl border p-5 ${th.card}`}>
                  <h3 className="text-sm font-bold">Detail Kurir &amp; Metode Pembayaran</h3>
                  <div className="mt-2.5 max-h-44 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className={`border-b ${th.thead}`}>
                          <th className="py-2 font-semibold">Kurir • Metode Bayar</th>
                          <th className="py-2 text-right font-semibold">Qty</th>
                          <th className="py-2 text-right font-semibold">Omzet</th>
                          <th className="py-2 text-right font-semibold">%</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shipList.map((sp, i) => {
                          const pct = data.qtyTotal > 0 ? (sp.qty / data.qtyTotal) * 100 : 0;
                          return (
                            <tr key={i} className={`border-b ${th.trHover}`}>
                              <td className="py-2 font-medium">{sp.label}</td>
                              <td className="py-2 text-right font-mono tabular-nums">{sp.qty}</td>
                              <td className="py-2 text-right font-mono tabular-nums">Rp {rp(sp.rev)}</td>
                              <td className="py-2 text-right font-mono text-[11px] tabular-nums">{pct.toFixed(1)}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Alasan Pembatalan */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">Ringkasan Alasan Pembatalan</h3>
                  <p className={`text-xs ${th.muted}`}>Evaluasi pesanan batal ({data.cancels.length} baris • rasio {data.cancelRate.toFixed(1)}%)</p>
                </div>
              </div>
              {canList.length === 0 ? (
                <div className={`py-4 text-center text-xs ${th.muted}`}>0 pesanan batal di periode ini.</div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {canList.map(([reason, cnt], i) => {
                    const cPct = data.cancels.length > 0 ? (cnt / data.cancels.length) * 100 : 0;
                    return (
                      <div key={i} className={`rounded-xl border p-3 ${th.subCard}`}>
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold">{reason}</span>
                          <span className="font-mono font-bold text-rose-500 tabular-nums">
                            {cnt} ({cPct.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
                          <div className="h-full rounded-full bg-rose-500" style={{ width: `${cPct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 13-Column Period Reconciliation Table */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <h3 className="text-sm font-bold">Tabel Analisa Keuangan Lengkap per Periode</h3>
              <p className={`mb-3 text-xs ${th.muted}`}>Rekonsiliasi 13 kolom lengkap dari Omzet hingga ROAS/ACOS</p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b ${th.thead}`}>
                      <th className="px-2.5 py-2.5">Periode / File</th>
                      <th className="px-2.5 py-2.5 text-right">Ord</th>
                      <th className="px-2.5 py-2.5 text-right">Qty</th>
                      <th className="px-2.5 py-2.5 text-right">Omzet</th>
                      <th className="px-2.5 py-2.5 text-right">Admin</th>
                      <th className="px-2.5 py-2.5 text-right">Pack</th>
                      <th className="px-2.5 py-2.5 text-right">Iklan</th>
                      <th className="px-2.5 py-2.5 text-right">Voucher</th>
                      <th className="px-2.5 py-2.5 text-right">Cair</th>
                      <th className="px-2.5 py-2.5 text-right">HPP</th>
                      <th className="px-2.5 py-2.5 text-right">Profit</th>
                      <th className="px-2.5 py-2.5 text-right">Margin</th>
                      <th className="px-2.5 py-2.5 text-right">ROAS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pRows.map((x, idx) => {
                      const mkt = x.adsOnly + x.voucherOnly;
                      const netM = x.rev > 0 ? (x.profit / x.rev) * 100 : 0;
                      return (
                        <tr key={idx} className={`border-b ${th.trHover}`}>
                          <td className="px-2.5 py-2.5 font-semibold whitespace-nowrap">{x.period}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{x.orders}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{x.qty}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(x.rev)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(x.admin)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(x.pack)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(x.adsOnly)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(x.voucherOnly)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(x.payout)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(x.hpp)}</td>
                          <td className={`px-2.5 py-2.5 text-right font-mono font-bold tabular-nums ${x.profit < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {formatRpSigned(x.profit)}
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{netM.toFixed(1)}%</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                            {mkt > 0 ? `${(x.rev / mkt).toFixed(1)}x` : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      }

      case 'orders': {
        const q = orderSearch.toLowerCase();
        const kwCats = db.keywordCategories || DEFAULT_KEYWORD_CATEGORIES;
        const filtered = data.rows.filter((r) => {
          if (filterShipStatus !== 'all' && r.shipCat !== filterShipStatus) return false;
          if (filterOrderZero && r.unitHpp > 0) return false;
          if (filterOrderNeg && r.profit >= 0) return false;
          const cat = categorizeProduct(r.prod, kwCats);
          if (selectedCategoryId !== 'all' && cat.id !== selectedCategoryId) return false;
          const hay = `${r.orderId} ${r.prod} ${r.vari} ${cat.name} ${r.city || ''} ${r.province || ''} ${r.courier || ''}`.toLowerCase();
          if (q && !hay.includes(q)) return false;
          return true;
        });

        const statusLabelMap = {
          all: 'Semua Pesanan Aktif',
          need_ship: 'Perlu Dikirim (Packing List)',
          shipped: 'Sudah Dikirim / Selesai'
        };

        const openOrdersPdfPreview = () => {
          const uniqueSet = new Set(filtered.map((r, i) => (r.orderId && r.orderId !== '-' ? r.orderId : `row_${i}`)));
          const printedAt = new Date().toLocaleString('id-ID', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }) + ' WIB';
          setPdfPreview({
            type: 'orders',
            reportTitle: pdfCfg.ordersReportTitle,
            channelLabel: currentChannel.name,
            logoUrl: currentChannel.logoUrl || db.brand?.logoUrl || '',
            statusLabel: statusLabelMap[filterShipStatus] || 'Semua Pesanan',
            printedAt,
            rows: filtered,
            orderCount: uniqueSet.size,
            totalQty: filtered.reduce((s, r) => s + r.qty, 0),
            totalRev: filtered.reduce((s, r) => s + r.rev, 0)
          });
        };

        return (
          <div className="space-y-4">
            {/* Quick Status Filter Cards: Semua / Perlu Dikirim / Sudah Dikirim */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setFilterShipStatus('all')}
                className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                  filterShipStatus === 'all'
                    ? darkMode
                      ? 'border-blue-500 bg-blue-500/15 ring-1 ring-blue-500/40'
                      : 'border-blue-500 bg-blue-50 ring-1 ring-blue-300'
                    : th.card
                }`}
              >
                <div>
                  <div className={`text-[11px] font-bold uppercase tracking-wider ${th.muted}`}>Semua Pesanan Aktif</div>
                  <div className="mt-1 font-mono text-lg font-extrabold tabular-nums">{rp(data.uniqueOrderCount)} Paket</div>
                  <div className={`text-[11px] ${th.muted}`}>{rp(data.qtyTotal)} pcs • Rp {rp(data.rev)}</div>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-500">
                  <ShoppingBag className="h-5 w-5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterShipStatus('need_ship')}
                className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                  filterShipStatus === 'need_ship'
                    ? darkMode
                      ? 'border-amber-500 bg-amber-500/15 ring-1 ring-amber-500/40'
                      : 'border-amber-500 bg-amber-50 ring-1 ring-amber-300'
                    : th.card
                }`}
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-500">Perlu Dikirim</div>
                  <div className="mt-1 font-mono text-lg font-extrabold tabular-nums">{rp(data.needShipOrders)} Paket</div>
                  <div className={`text-[11px] ${th.muted}`}>{rp(data.needShipPcs)} pcs siap dikemas</div>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                  <Clock className="h-5 w-5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterShipStatus('shipped')}
                className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                  filterShipStatus === 'shipped'
                    ? darkMode
                      ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/40'
                      : 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-300'
                    : th.card
                }`}
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">Sudah Dikirim / Selesai</div>
                  <div className="mt-1 font-mono text-lg font-extrabold tabular-nums">{rp(data.shippedOrders)} Paket</div>
                  <div className={`text-[11px] ${th.muted}`}>{rp(data.shippedPcs)} pcs terkirim</div>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                  <Truck className="h-5 w-5" />
                </span>
              </button>
            </div>

            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">Daftar Transaksi — {currentChannel.name}</h2>
                  <p className={`text-xs ${th.muted}`}>
                    Log pesanan per Order ID. <strong>Harga Jual</strong> &amp; <strong>Modal HPP</strong> otomatis mengambil dari Master <em>Harga Jual &amp; HPP</em> — edit langsung di sini ikut memperbarui Master.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleFixedStorePrice}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      currentChannel.useFixedStorePrice !== false
                        ? darkMode
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : th.btnSoft
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {currentChannel.useFixedStorePrice !== false ? 'Harga Jual Fix: AKTIF' : 'Mode: Harga Excel'}
                  </button>
                  <div className="relative">
                    <Search className={`pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 ${th.muted}`} />
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Cari order / barang / kota..."
                      className={`rounded-xl border py-1.5 pl-8 pr-3 text-xs outline-none ${th.input}`}
                    />
                  </div>
                  <select
                    value={filterShipStatus}
                    onChange={(e) => setFilterShipStatus(e.target.value)}
                    className={`rounded-xl border px-3 py-1.5 text-xs outline-none ${th.input}`}
                  >
                    <option value="all">Semua Status Kirim</option>
                    <option value="need_ship">Perlu Dikirim</option>
                    <option value="shipped">Sudah Dikirim / Selesai</option>
                  </select>
                  <button
                    onClick={() => setFilterOrderZero((v) => !v)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      filterOrderZero ? 'border-amber-500 bg-amber-500/15 text-amber-500' : th.btnSoft
                    }`}
                  >
                    HPP Kosong ({data.zeroCount})
                  </button>
                  <button
                    onClick={() => setFilterOrderNeg((v) => !v)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      filterOrderNeg ? 'border-rose-500 bg-rose-500/15 text-rose-500' : th.btnSoft
                    }`}
                  >
                    Margin Minus ({data.negMarginCount})
                  </button>
                  <button
                    onClick={handleExportCsv}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${th.btnSoft}`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={openOrdersPdfPreview}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${th.btnPrimary}`}
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak / Export PDF
                  </button>
                </div>
              </div>

              <CategoryFilterBar
                items={data.rows}
                getName={(r) => r.prod}
                categories={kwCats}
                selectedCategoryId={selectedCategoryId}
                onSelectCategory={setSelectedCategoryId}
                onOpenManager={() => setShowCategoryManager((v) => !v)}
                darkMode={darkMode}
              />

              {showCategoryManager && (
                <KeywordCategoryManager
                  categories={kwCats}
                  onChangeCategories={handleUpdateKeywordCategories}
                  onClose={() => setShowCategoryManager(false)}
                  darkMode={darkMode}
                />
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b ${th.thead}`}>
                      <th className="px-2.5 py-2.5">Tanggal</th>
                      <th className="px-2.5 py-2.5">Order ID</th>
                      <th className="px-2.5 py-2.5 text-center">Status</th>
                      <th className="px-2.5 py-2.5">Daerah &amp; Kurir</th>
                      <th className="px-2.5 py-2.5">Produk &amp; Variasi</th>
                      <th className="px-2.5 py-2.5 text-right">Qty</th>
                      <th className="px-2.5 py-2.5 text-right">Harga Jual Fix</th>
                      <th className="px-2.5 py-2.5 text-right">Admin</th>
                      <th className="px-2.5 py-2.5 text-right">Pack</th>
                      <th className="px-2.5 py-2.5 text-right">Modal HPP Fix</th>
                      <th className="px-2.5 py-2.5 text-right">Margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={11} className={`py-8 text-center ${th.muted}`}>
                          Tidak ada transaksi yang cocok dengan filter.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((r, idx) => (
                        <tr
                          key={`${r.orderId}-${idx}`}
                          className={`border-b transition ${th.trHover} ${
                            r.profit < 0
                              ? darkMode
                                ? 'bg-rose-950/20'
                                : 'bg-rose-50/50'
                              : r.unitHpp === 0
                              ? darkMode
                                ? 'bg-amber-950/20'
                                : 'bg-amber-50/50'
                              : ''
                          }`}
                        >
                          <td className="px-2.5 py-2.5 font-mono text-[11px] whitespace-nowrap">{r.reportDate}</td>
                          <td className="px-2.5 py-2.5 font-mono text-[11px] whitespace-nowrap">{r.orderId}</td>
                          <td className="px-2.5 py-2.5 text-center">
                            {String(r.status || '').length > 26 ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setStatusInfoPopup({ row: r, status: r.status });
                                }}
                                title="Klik untuk melihat informasi status lengkap"
                                className={`inline-flex max-w-[180px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold transition hover:opacity-85 ${
                                  r.shipCat === 'need_ship'
                                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                    : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                <span className="truncate">{getShortStatusLabel(r.status)}</span>
                                <span className="rounded-full bg-current/15 px-1 text-[9px] font-extrabold">i</span>
                              </button>
                            ) : (
                              <span
                                className={`inline-flex min-w-[108px] items-center justify-center whitespace-nowrap rounded-full px-3 py-1 text-center text-[10.5px] font-bold ${
                                  r.shipCat === 'need_ship'
                                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                    : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {r.status}
                              </span>
                            )}
                          </td>
                          <td className={`px-2.5 py-2.5 text-[11px] ${th.muted}`}>
                            {[r.city || r.province, r.courier].filter(Boolean).join(' • ') || '-'}
                          </td>
                          <td className="px-2.5 py-2.5">
                            <ProductNameCell
                              name={r.prod}
                              vari={r.vari}
                              categories={kwCats}
                              onCategoryClick={(cid) => setSelectedCategoryId(cid)}
                              darkMode={darkMode}
                            />
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{r.qty}</td>
                          <td className="px-2.5 py-2.5 text-right">
                            <input
                              type="number"
                              value={r.unitPrice}
                              onChange={(e) => handleUpdateStorePrice(r.prod, r.vari, e.target.value)}
                              title="Edit Harga Jual Fix satuan — langsung tersimpan ke Master Harga Jual & HPP"
                              className={`w-24 rounded-lg border px-2 py-1 text-right font-mono text-xs font-semibold tabular-nums outline-none ${th.input}`}
                            />
                            <div className="mt-0.5 flex items-center justify-end gap-1 font-mono text-[10px]">
                              {r.qty > 1 && <span className={th.muted}>×{r.qty} = {rp(r.rev)}</span>}
                              <span
                                className={`font-semibold ${
                                  r.usingFixedPrice
                                    ? darkMode
                                      ? 'text-emerald-400'
                                      : 'text-emerald-700'
                                    : darkMode
                                    ? 'text-amber-400'
                                    : 'text-amber-700'
                                }`}
                              >
                                {r.usingFixedPrice ? 'Master ✓' : 'Excel'}
                              </span>
                            </div>
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(r.admin)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(r.pack)}</td>
                          <td className="px-2.5 py-2.5 text-right">
                            <input
                              type="number"
                              value={r.unitHpp}
                              onChange={(e) => handleUpdateHpp(r.prod, r.vari, e.target.value)}
                              className={`w-24 rounded-lg border px-2 py-1 text-right font-mono text-xs tabular-nums outline-none ${th.input}`}
                            />
                          </td>
                          <td
                            className={`px-2.5 py-2.5 text-right font-mono font-bold tabular-nums ${
                              r.profit < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {formatRpSigned(r.profit)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      }

      case 'products': {
        const q = prodSearch.toLowerCase();
        const kwCats = db.keywordCategories || DEFAULT_KEYWORD_CATEGORIES;

        // Summary per keyword category
        const catSummaryMap = {};
        prodList.forEach((p) => {
          const cat = categorizeProduct(p.prod, kwCats);
          if (!catSummaryMap[cat.id]) {
            catSummaryMap[cat.id] = { cat, skuCount: 0, qty: 0, rev: 0, profit: 0 };
          }
          catSummaryMap[cat.id].skuCount += 1;
          catSummaryMap[cat.id].qty += p.qty;
          catSummaryMap[cat.id].rev += p.rev;
          catSummaryMap[cat.id].profit += p.profit;
        });
        const catSummaryList = Object.values(catSummaryMap).sort((a, b) => b.rev - a.rev);

        const filtered = prodList.filter((p) => {
          if (selectedCategoryId !== 'all') {
            const cat = categorizeProduct(p.prod, kwCats);
            if (cat.id !== selectedCategoryId) return false;
          }
          if (!q) return true;
          const cat = categorizeProduct(p.prod, kwCats);
          return (
            p.prod.toLowerCase().includes(q) ||
            p.vari.toLowerCase().includes(q) ||
            cat.name.toLowerCase().includes(q)
          );
        });
        const totals = filtered.reduce(
          (acc, p) => ({
            qty: acc.qty + p.qty,
            rev: acc.rev + p.rev,
            admin: acc.admin + p.admin,
            pack: acc.pack + p.pack,
            hpp: acc.hpp + p.totalHpp,
            profit: acc.profit + p.profit
          }),
          { qty: 0, rev: 0, admin: 0, pack: 0, hpp: 0, profit: 0 }
        );

        return (
          <div className="space-y-4">
            {/* Ringkasan Per Kategori Kata Kunci */}
            {catSummaryList.length > 0 && (
              <div className={`rounded-2xl border p-4 ${th.card}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold">Ringkasan Penjualan per Kategori Kata Kunci</h3>
                    <p className={`text-[11px] ${th.muted}`}>
                      Klik kartu kategori untuk memfilter produk di bawah — tidak perlu pusing baca nama produk panjang.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCategoryManager((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${th.btnSoft}`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-400" />
                    {showCategoryManager ? 'Tutup Pengaturan Kategori' : 'Atur Kata Kunci Kategori'}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {catSummaryList.map(({ cat, skuCount, qty, rev, profit }) => {
                    const style = getCategoryStyle(cat.color);
                    const active = selectedCategoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategoryId(active ? 'all' : cat.id)}
                        className={`flex flex-col rounded-xl border p-3 text-left transition ${
                          active
                            ? `border-blue-500 ring-2 ring-blue-500/30 ${darkMode ? 'bg-blue-500/10' : 'bg-blue-50'}`
                            : `${th.subCard} hover:border-blue-500/40`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${style.pill}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                            {cat.name}
                          </span>
                          <span className={`text-[10.5px] font-semibold ${th.muted}`}>{skuCount} SKU</span>
                        </div>
                        <div className="mt-2 flex items-baseline justify-between">
                          <span className="font-mono text-sm font-extrabold tabular-nums">Rp {rp(rev)}</span>
                          <span className={`font-mono text-[11px] font-semibold ${th.muted}`}>{rp(qty)} pcs</span>
                        </div>
                        <div
                          className={`mt-1 font-mono text-[11px] font-bold tabular-nums ${
                            profit < 0 ? 'text-rose-500' : 'text-emerald-500'
                          }`}
                        >
                          Profit: {formatRpSigned(profit)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">
                    Rekap Penjualan Produk — {currentChannel.name} ({filtered.length} SKU terjual)
                  </h2>
                  <p className={`text-xs ${th.muted}`}>
                    Ringkasan performa penjualan (Qty terjual, Omzet, Profit) dari pesanan aktif. Untuk atur Harga Jual &amp; Modal HPP fix, buka menu <strong>Harga Jual &amp; HPP</strong>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className={`pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 ${th.muted}`} />
                    <input
                      type="search"
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder="Cari nama / kategori / variasi..."
                      className={`rounded-xl border py-1.5 pl-8 pr-3 text-xs outline-none ${th.input}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePage('hpp')}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${th.btnSoft}`}
                  >
                    <Tag className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                    Kelola Harga Jual &amp; HPP
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <CategoryFilterBar
                items={prodList}
                getName={(p) => p.prod}
                categories={kwCats}
                selectedCategoryId={selectedCategoryId}
                onSelectCategory={setSelectedCategoryId}
                onOpenManager={() => setShowCategoryManager((v) => !v)}
                darkMode={darkMode}
              />

              {showCategoryManager && (
                <KeywordCategoryManager
                  categories={kwCats}
                  onChangeCategories={handleUpdateKeywordCategories}
                  onClose={() => setShowCategoryManager(false)}
                  darkMode={darkMode}
                />
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b ${th.thead}`}>
                      <th className="w-10 px-2.5 py-2.5 text-center">No</th>
                      <th className="px-2.5 py-2.5">Kategori &amp; Nama Produk</th>
                      <th className="px-2.5 py-2.5">Variasi</th>
                      <th className="px-2.5 py-2.5 text-right">Terjual (Qty)</th>
                      <th className="px-2.5 py-2.5 text-right">Omzet</th>
                      <th className="px-2.5 py-2.5 text-right">Biaya &amp; Modal</th>
                      <th className="px-2.5 py-2.5 text-right">Profit &amp; Margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={7} className={`py-8 text-center ${th.muted}`}>
                          Belum ada produk terjual untuk filter / periode ini.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((p, i) => {
                        const totalCost = p.admin + p.pack + p.totalHpp;
                        return (
                          <tr
                            key={`${p.prod}-${p.vari}`}
                            onClick={() => setSelectedProductModal(p)}
                            className={`cursor-pointer border-b transition ${th.trHover}`}
                          >
                            <td className={`px-2.5 py-2.5 text-center font-mono ${th.muted}`}>{i + 1}</td>
                            <td className="px-2.5 py-2.5">
                              <ProductNameCell
                                name={p.prod}
                                categories={kwCats}
                                onCategoryClick={(cid) => setSelectedCategoryId(cid)}
                                darkMode={darkMode}
                              />
                            </td>
                            <td className={`px-2.5 py-2.5 whitespace-nowrap ${th.muted}`}>{p.vari}</td>
                            <td className="px-2.5 py-2.5 text-right font-mono font-bold tabular-nums">
                              {rp(p.qty)} <span className={`text-[10px] font-normal ${th.muted}`}>pcs</span>
                            </td>
                            <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                              <div className="font-semibold">Rp {rp(p.rev)}</div>
                              <div className={`text-[10px] ${th.muted}`}>Rp {rp(p.avgPrice)}/pcs</div>
                            </td>
                            <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                              <div>Rp {rp(totalCost)}</div>
                              <div className={`text-[10px] ${th.muted}`}>
                                Pot. {rp(p.admin + p.pack)} • HPP {rp(p.totalHpp)}
                              </div>
                            </td>
                            <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                              <div
                                className={`font-bold ${
                                  p.profit < 0
                                    ? darkMode
                                      ? 'text-rose-400'
                                      : 'text-rose-700'
                                    : darkMode
                                    ? 'text-emerald-400'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {formatRpSigned(p.profit)}
                              </div>
                              <div className={`text-[10px] ${th.muted}`}>{p.marginPct.toFixed(1)}%</div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  {filtered.length > 0 && (
                    <tfoot>
                      <tr className={`font-bold ${th.subCard}`}>
                        <td colSpan={3} className="px-2.5 py-2.5">TOTAL REKAP PRODUK</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(totals.qty)} pcs</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(totals.rev)}</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                          Rp {rp(totals.admin + totals.pack + totals.hpp)}
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{formatRpSigned(totals.profit)}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>
        );
      }

      case 'ads': {
        const sortedAds = [...channelAdsList]
          .filter((a) => adCategoryFilter === 'all' || (a.category || 'ads') === adCategoryFilter)
          .sort((a, b) => String(b.date).localeCompare(String(a.date)));
        const isGiveawayForm = adForm.category === 'giveaway';
        return (
          <div className={`rounded-2xl border p-5 ${th.card}`}>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold">Biaya Iklan, Promo Voucher &amp; Giveaway — {currentChannel.name}</h2>
                <p className={`text-xs ${th.muted}`}>
                  Catat Shopee Ads / TikTok GMV Max, Promo Voucher Toko, serta <strong>Voucher Custom Giveaway satuan</strong> (Nama Penerima, User IG, &amp; Kode Voucher).
                </p>
              </div>
              <div className={`inline-flex rounded-xl border p-0.5 text-[11px] font-semibold ${th.subCard}`}>
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'ads', label: 'Iklan' },
                  { id: 'voucher', label: 'Voucher Toko' },
                  { id: 'giveaway', label: 'Giveaway IG' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAdCategoryFilter(tab.id)}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      adCategoryFilter === tab.id
                        ? darkMode
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-900 text-white'
                        : th.muted
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleAddAdSubmit}
              className={`mb-4 space-y-3 rounded-xl border p-4 ${th.subCard}`}
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Kategori Biaya</label>
                  <select
                    value={adForm.category}
                    onChange={(e) => setAdForm({ ...adForm, category: e.target.value })}
                    className={`w-full rounded-lg border px-2.5 py-2 text-xs outline-none ${th.input}`}
                  >
                    <option value="ads">Biaya Iklan (Ads / GMV Max)</option>
                    <option value="voucher">Promo Voucher Toko</option>
                    <option value="giveaway">Giveaway / Voucher Custom Satuan</option>
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Tanggal</label>
                  <input
                    type="date"
                    value={adForm.date}
                    onChange={(e) => setAdForm({ ...adForm, date: e.target.value })}
                    className={`w-full rounded-lg border px-2.5 py-2 text-xs outline-none ${th.input}`}
                    required
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Tautkan ke File</label>
                  <select
                    value={adForm.fileId}
                    onChange={(e) => setAdForm({ ...adForm, fileId: e.target.value })}
                    className={`w-full rounded-lg border px-2.5 py-2 text-xs outline-none ${th.input}`}
                  >
                    <option value="__general__">Umum / Sesuai Tanggal</option>
                    {channelFiles.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.reportDate} — {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>
                    {isGiveawayForm ? 'Event / Program Giveaway' : 'Nama Kampanye / Voucher'}
                  </label>
                  <input
                    type="text"
                    value={adForm.campaign}
                    onChange={(e) => setAdForm({ ...adForm, campaign: e.target.value })}
                    placeholder={isGiveawayForm ? 'mis. Giveaway 12.12 IG' : 'mis. GMV Max / Voucher 5RB'}
                    className={`w-full rounded-lg border px-2.5 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Nominal (Rp)</label>
                  <input
                    type="number"
                    value={adForm.amount}
                    onChange={(e) => setAdForm({ ...adForm, amount: e.target.value })}
                    placeholder="50000"
                    className={`w-full rounded-lg border px-2.5 py-2 font-mono text-xs outline-none ${th.input}`}
                    required
                  />
                </div>
                <div className="flex items-end">
                  <button type="submit" className={`w-full rounded-lg py-2 text-xs font-bold transition ${th.btnPrimary}`}>
                    + Simpan
                  </button>
                </div>
              </div>

              {isGiveawayForm && (
                <div className="grid grid-cols-1 gap-3 border-t border-slate-500/20 pt-3 md:grid-cols-4">
                  <div>
                    <label className={`mb-1 flex items-center gap-1 text-[11px] font-semibold ${th.muted}`}>
                      <User className="h-3 w-3" /> Nama Penerima
                    </label>
                    <input
                      type="text"
                      value={adForm.recipientName}
                      onChange={(e) => setAdForm({ ...adForm, recipientName: e.target.value })}
                      placeholder="mis. Nadia Putri"
                      className={`w-full rounded-lg border px-2.5 py-2 text-xs outline-none ${th.input}`}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 flex items-center gap-1 text-[11px] font-semibold ${th.muted}`}>
                      <AtSign className="h-3 w-3" /> Username IG / TikTok
                    </label>
                    <input
                      type="text"
                      value={adForm.igHandle}
                      onChange={(e) => setAdForm({ ...adForm, igHandle: e.target.value })}
                      placeholder="mis. @nadiaputri.mom"
                      className={`w-full rounded-lg border px-2.5 py-2 text-xs outline-none ${th.input}`}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 flex items-center gap-1 text-[11px] font-semibold ${th.muted}`}>
                      <Gift className="h-3 w-3" /> Kode Voucher Satuan
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={adForm.voucherCode}
                        onChange={(e) => setAdForm({ ...adForm, voucherCode: e.target.value })}
                        placeholder="Auto jika kosong"
                        className={`w-full rounded-lg border px-2.5 py-2 font-mono text-xs uppercase outline-none ${th.input}`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setAdForm((f) => ({
                            ...f,
                            voucherCode: `ENZIO-${Math.random().toString(36).substring(2, 7).toUpperCase()}`
                          }))
                        }
                        className={`shrink-0 rounded-lg border px-2 text-[10px] font-bold ${th.btnSoft}`}
                        title="Generate Kode Otomatis"
                      >
                        Auto
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Status Klaim</label>
                    <select
                      value={adForm.claimStatus}
                      onChange={(e) => setAdForm({ ...adForm, claimStatus: e.target.value })}
                      className={`w-full rounded-lg border px-2.5 py-2 text-xs outline-none ${th.input}`}
                    >
                      <option value="pending">Belum Diklaim</option>
                      <option value="claimed">Sudah Diklaim</option>
                      <option value="sent">Hadiah Terkirim</option>
                    </select>
                  </div>
                </div>
              )}
            </form>

            {/* 5 Summary Pills */}
            <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                { lbl: 'Total Biaya Iklan', val: `Rp ${rp(fullChannelData.adsOnlyTotal)}` },
                { lbl: 'Promo Voucher Toko', val: `Rp ${rp(fullChannelData.voucherOnlyTotal)}` },
                { lbl: 'Voucher Giveaway IG', val: `Rp ${rp(fullChannelData.giveawayOnlyTotal || 0)}` },
                { lbl: 'Total Marketing (ROAS)', val: `Rp ${rp(fullChannelData.adsTotal)}`, hi: true },
                { lbl: 'Keuntungan Bersih Akhir', val: formatRpSigned(fullChannelData.profit) }
              ].map((s, i) => (
                <div
                  key={i}
                  className={`rounded-xl border p-3 ${
                    s.hi ? 'border-blue-500/40 bg-blue-500/10' : th.subCard
                  }`}
                >
                  <div className={`text-[11px] font-semibold ${th.muted}`}>{s.lbl}</div>
                  <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">{s.val}</div>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={`border-b ${th.thead}`}>
                    <th className="px-2.5 py-2.5">Kategori</th>
                    <th className="px-2.5 py-2.5">Tanggal</th>
                    <th className="px-2.5 py-2.5">Penerima / User IG &amp; Kode</th>
                    <th className="px-2.5 py-2.5">Kampanye / Program</th>
                    <th className="px-2.5 py-2.5 text-right">Nominal (Rp)</th>
                    <th className="px-2.5 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedAds.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={`py-8 text-center ${th.muted}`}>
                        Belum ada catatan di kategori ini.
                      </td>
                    </tr>
                  ) : (
                    sortedAds.map((ad) => {
                      const linked = channelFiles.find((f) => f.id === ad.fileId);
                      const isGa = ad.category === 'giveaway';
                      return (
                        <tr key={ad.id} className={`border-b ${th.trHover}`}>
                          <td className="px-2.5 py-2">
                            <select
                              value={ad.category || 'ads'}
                              onChange={(e) => handleEditAd(ad.id, 'category', e.target.value)}
                              className={`rounded-lg border px-2 py-1 text-xs outline-none ${th.input}`}
                            >
                              <option value="ads">Biaya Iklan</option>
                              <option value="voucher">Promo Voucher</option>
                              <option value="giveaway">Giveaway IG</option>
                            </select>
                          </td>
                          <td className="px-2.5 py-2">
                            <input
                              type="date"
                              value={ad.date}
                              onChange={(e) => handleEditAd(ad.id, 'date', e.target.value)}
                              className={`rounded-lg border px-2 py-1 text-xs outline-none ${th.input}`}
                            />
                          </td>
                          <td className="px-2.5 py-2">
                            {isGa ? (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5 font-semibold">
                                  <span>{ad.recipientName || '-'}</span>
                                  <span className="text-[11px] font-bold text-pink-500">{ad.igHandle || ''}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded bg-slate-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                                    {ad.voucherCode || '-'}
                                  </span>
                                  <select
                                    value={ad.claimStatus || 'pending'}
                                    onChange={(e) => handleEditAd(ad.id, 'claimStatus', e.target.value)}
                                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold outline-none ${
                                      ad.claimStatus === 'claimed' || ad.claimStatus === 'sent'
                                        ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                        : 'border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                    }`}
                                  >
                                    <option value="pending">Belum Diklaim</option>
                                    <option value="claimed">Sudah Diklaim</option>
                                    <option value="sent">Terkirim</option>
                                  </select>
                                </div>
                              </div>
                            ) : (
                              <span className={`text-[11px] ${th.muted}`}>
                                {linked ? `${linked.reportDate} • ${linked.label}` : 'Umum / Sesuai Tanggal'}
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2">
                            <input
                              type="text"
                              value={ad.campaign}
                              onChange={(e) => handleEditAd(ad.id, 'campaign', e.target.value)}
                              className={`w-full max-w-[220px] rounded-lg border px-2 py-1 text-xs outline-none ${th.input}`}
                            />
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            <input
                              type="number"
                              value={ad.amount}
                              onChange={(e) => handleEditAd(ad.id, 'amount', e.target.value)}
                              className={`w-28 rounded-lg border px-2 py-1 text-right font-mono text-xs tabular-nums outline-none ${th.input}`}
                            />
                          </td>
                          <td className="px-2.5 py-2 text-right whitespace-nowrap">
                            {isGa && (
                              <button
                                onClick={() => setSelectedGiveawayCard(ad)}
                                className={`mr-1.5 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${th.btnSoft}`}
                                title="Lihat Kartu Voucher Giveaway"
                              >
                                <Gift className="h-3 w-3 text-pink-500" /> Kartu
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteAd(ad.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3 w-3" /> Hapus
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      case 'hpp': {
        const q = hppSearch.toLowerCase();
        const kwCats = db.keywordCategories || DEFAULT_KEYWORD_CATEGORIES;
        const useFixedPrice = currentChannel.useFixedStorePrice !== false;
        const packPerPcs = Number(currentChannel.packingFee) || 0;
        let hppZeroCount = 0;
        let priceZeroCount = 0;
        const allItems = [];
        Object.entries(channelHppMap).forEach(([k, obj]) => {
          const val = Number(obj.hpp) || 0;
          const sp = Number(obj.storePrice) || 0;
          if (val === 0) hppZeroCount++;
          if (sp === 0) priceZeroCount++;
          allItems.push({ key: k, prod: obj.prod, vari: obj.vari, storePrice: sp, hpp: val });
        });
        const list = allItems.filter((it) => {
          if (filterHppZero && it.hpp > 0) return false;
          if (filterPriceZero && it.storePrice > 0) return false;
          if (selectedCategoryId !== 'all') {
            const cat = categorizeProduct(it.prod, kwCats);
            if (cat.id !== selectedCategoryId) return false;
          }
          if (q && !it.prod.toLowerCase().includes(q) && !it.vari.toLowerCase().includes(q)) return false;
          return true;
        });
        list.sort((a, b) => (a.hpp === 0 && b.hpp > 0 ? -1 : b.hpp === 0 && a.hpp > 0 ? 1 : a.prod.localeCompare(b.prod)));

        return (
          <div className={`rounded-2xl border p-5 ${th.card}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold">
                  Master Harga Jual &amp; Modal HPP — {currentChannel.name} ({list.length}/{Object.keys(channelHppMap).length} SKU)
                </h2>
                <p className={`text-xs ${th.muted}`}>
                  Pusat <strong>Master Harga Jual Fix</strong> (kolom <em>Pendapatan</em> Excel) &amp; <strong>Modal HPP Fix</strong> per SKU. Terisi otomatis dari transaksi Excel &amp; bisa diubah manual — langsung berlaku untuk Daftar Pesanan, Rekap Produk, dan Analisa Profit.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleFixedStorePrice}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    useFixedPrice
                      ? darkMode
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : th.btnSoft
                  }`}
                  title="Jika aktif, perhitungan omzet & margin memakai Harga Jual Fix di bawah (fallback ke harga Excel jika kosong)"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {useFixedPrice ? 'Pakai Harga Jual Fix: AKTIF' : 'Pakai Harga Excel'}
                </button>
                <div className="relative">
                  <Search className={`pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 ${th.muted}`} />
                  <input
                    type="search"
                    value={hppSearch}
                    onChange={(e) => setHppSearch(e.target.value)}
                    placeholder="Cari produk / variasi..."
                    className={`rounded-xl border py-1.5 pl-8 pr-3 text-xs outline-none ${th.input}`}
                  />
                </div>
                <button
                  onClick={() => setFilterPriceZero((v) => !v)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    filterPriceZero
                      ? darkMode
                        ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                        : 'border-blue-400 bg-blue-50 text-blue-800'
                      : th.btnSoft
                  }`}
                >
                  Harga Jual Kosong ({priceZeroCount})
                </button>
                <button
                  onClick={() => setFilterHppZero((v) => !v)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    filterHppZero
                      ? darkMode
                        ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                        : 'border-amber-400 bg-amber-50 text-amber-800'
                      : th.btnSoft
                  }`}
                >
                  HPP Kosong ({hppZeroCount})
                </button>
                <button
                  onClick={handleAutoFillHpp}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${th.btnSoft}`}
                >
                  <Zap className="h-3.5 w-3.5 text-amber-500" /> Auto-Isi Sejenis
                </button>
                <button
                  type="button"
                  disabled={masterImporting}
                  onClick={() => masterExcelInputRef.current?.click()}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    darkMode
                      ? 'border-emerald-500/40 bg-emerald-600 text-white hover:bg-emerald-500'
                      : 'border-emerald-600 bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                  } disabled:opacity-60`}
                  title="Import Harga Jual (kolom Pendapatan) & Modal HPP langsung dari file Excel/CSV — mendukung file rekap multi-sheet maupun file laporan harian"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  {masterImporting ? 'Membaca Excel...' : 'Import Excel (Harga & HPP)'}
                </button>
                <button onClick={handleBackupJson} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${th.btnSoft}`}>
                  Backup JSON
                </button>
                <button
                  onClick={() => restoreInputRef.current?.click()}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${th.btnSoft}`}
                >
                  Restore JSON
                </button>
                <button
                  onClick={() => setShowAddHpp((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${th.btnPrimary}`}
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Manual
                </button>
              </div>
            </div>

            {priceZeroCount > 0 && (
              <div
                className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                  darkMode
                    ? 'border-sky-500/30 bg-sky-950/30 text-sky-200'
                    : 'border-blue-200 bg-blue-50 text-blue-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
                  <span>
                    Ada <strong>{priceZeroCount} SKU</strong> yang <strong>Harga Jual Fix</strong>-nya masih Rp 0. Klik{' '}
                    <strong>Import Excel (Harga &amp; HPP)</strong> untuk langsung isi otomatis dari Excel rekap (kolom <em>Pendapatan</em> &amp; <em>Modal</em>) — sekali import tersimpan permanen.
                  </span>
                </div>
                <button
                  type="button"
                  disabled={masterImporting}
                  onClick={() => masterExcelInputRef.current?.click()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {masterImporting ? 'Memproses...' : 'Pilih File Excel Sekarang'}
                </button>
              </div>
            )}

            <CategoryFilterBar
              items={allItems}
              getName={(it) => it.prod}
              categories={kwCats}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={setSelectedCategoryId}
              onOpenManager={() => setShowCategoryManager((v) => !v)}
              darkMode={darkMode}
            />

            {showCategoryManager && (
              <KeywordCategoryManager
                categories={kwCats}
                onChangeCategories={handleUpdateKeywordCategories}
                onClose={() => setShowCategoryManager(false)}
                darkMode={darkMode}
              />
            )}

            {showAddHpp && (
              <form
                onSubmit={handleAddHppSubmit}
                className={`mb-4 grid grid-cols-1 gap-2.5 rounded-xl border p-3.5 md:grid-cols-5 ${th.subCard}`}
              >
                <input
                  type="text"
                  value={newHpp.prod}
                  onChange={(e) => setNewHpp({ ...newHpp, prod: e.target.value })}
                  placeholder="Nama Barang"
                  className={`rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                />
                <input
                  type="text"
                  value={newHpp.vari}
                  onChange={(e) => setNewHpp({ ...newHpp, vari: e.target.value })}
                  placeholder="Variasi (mis. Hitam, M)"
                  className={`rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                />
                <input
                  type="number"
                  value={newHpp.storePrice}
                  onChange={(e) => setNewHpp({ ...newHpp, storePrice: e.target.value })}
                  placeholder="Harga Jual Fix (Rp)"
                  className={`rounded-lg border px-3 py-2 font-mono text-xs outline-none ${th.input}`}
                />
                <input
                  type="number"
                  value={newHpp.hpp}
                  onChange={(e) => setNewHpp({ ...newHpp, hpp: e.target.value })}
                  placeholder="Modal HPP Fix (Rp)"
                  className={`rounded-lg border px-3 py-2 font-mono text-xs outline-none ${th.input}`}
                />
                <button type="submit" className={`rounded-lg py-2 text-xs font-bold ${th.btnPrimary}`}>
                  Simpan ke {currentChannel.short}
                </button>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={`border-b ${th.thead}`}>
                    <th className="w-12 px-2.5 py-2.5 text-center">No</th>
                    <th className="px-2.5 py-2.5">Channel</th>
                    <th className="px-2.5 py-2.5">Kategori &amp; Nama Barang</th>
                    <th className="px-2.5 py-2.5">Variasi</th>
                    <th className="px-2.5 py-2.5 text-right">Harga Jual Fix (Rp)</th>
                    <th className="px-2.5 py-2.5 text-right">Modal HPP Fix (Rp)</th>
                    <th className="px-2.5 py-2.5 text-right">Est. Margin / pcs</th>
                    <th className="px-2.5 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {list.length === 0 ? (
                    <tr>
                      <td colSpan={8} className={`py-8 text-center ${th.muted}`}>
                        Data Harga Jual &amp; HPP kosong untuk filter/channel ini.
                      </td>
                    </tr>
                  ) : (
                    list.map((it, idx) => {
                      const estAdmin = it.storePrice > 0 ? Math.round(it.storePrice * (data.totalPct / 100)) : 0;
                      const estMargin = it.storePrice > 0 ? it.storePrice - estAdmin - packPerPcs - it.hpp : null;
                      const estMarginPct = it.storePrice > 0 && estMargin !== null ? (estMargin / it.storePrice) * 100 : 0;
                      return (
                        <tr
                          key={it.key}
                          className={`border-b ${th.trHover} ${
                            it.hpp === 0 ? (darkMode ? 'bg-amber-950/20' : 'bg-amber-50/70') : ''
                          }`}
                        >
                          <td className={`px-2.5 py-2 text-center font-mono font-semibold tabular-nums ${th.muted}`}>
                            {idx + 1}
                          </td>
                          <td className="px-2.5 py-2 font-semibold whitespace-nowrap">{currentChannel.short}</td>
                          <td className="px-2.5 py-2.5">
                            <ProductNameCell
                              name={it.prod}
                              categories={kwCats}
                              onCategoryClick={(cid) => setSelectedCategoryId(cid)}
                              darkMode={darkMode}
                            />
                          </td>
                          <td className={`px-2.5 py-2 ${th.muted}`}>{it.vari}</td>
                          <td className="px-2.5 py-2 text-right">
                            <input
                              type="number"
                              value={it.storePrice}
                              onChange={(e) => handleUpdateStorePrice(it.prod, it.vari, e.target.value)}
                              className={`w-28 rounded-lg border px-2 py-1 text-right font-mono text-xs font-semibold tabular-nums outline-none ${th.input}`}
                            />
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            <input
                              type="number"
                              value={it.hpp}
                              onChange={(e) => handleUpdateHpp(it.prod, it.vari, e.target.value)}
                              className={`w-28 rounded-lg border px-2 py-1 text-right font-mono text-xs tabular-nums outline-none ${th.input}`}
                            />
                          </td>
                          <td className="px-2.5 py-2 text-right font-mono whitespace-nowrap tabular-nums">
                            {estMargin === null ? (
                              <span className={th.muted}>-</span>
                            ) : (
                              <div>
                                <div
                                  className={`font-bold ${
                                    estMargin < 0
                                      ? darkMode
                                        ? 'text-rose-400'
                                        : 'text-rose-700'
                                      : darkMode
                                      ? 'text-emerald-400'
                                      : 'text-emerald-700'
                                  }`}
                                >
                                  {formatRpSigned(estMargin)}
                                </div>
                                <div className={`text-[10px] ${th.muted}`}>
                                  {estMarginPct.toFixed(1)}% (Adm {data.totalPct.toFixed(1)}%)
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            <button
                              onClick={() => handleDeleteHpp(it.key)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3 w-3" /> Hapus
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      case 'files':
        return (
          <div className={`rounded-2xl border p-5 ${th.card}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold">
                  Kelola File Laporan — {currentChannel.name} ({channelFiles.length})
                </h2>
                <p className={`text-xs ${th.muted}`}>Atur tanggal laporan, buka filter di Overview, atau hapus file.</p>
              </div>
              <button
                onClick={() => csvInputRef.current?.click()}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${th.btnPrimary}`}
              >
                <Upload className="h-3.5 w-3.5" /> {excelLoading ? 'Membaca...' : 'Upload Excel / CSV Baru'}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={`border-b ${th.thead}`}>
                    <th className="px-2.5 py-2.5">Tanggal Laporan</th>
                    <th className="px-2.5 py-2.5">Label / Nama File</th>
                    <th className="px-2.5 py-2.5 text-right">Pesanan</th>
                    <th className="px-2.5 py-2.5 text-right">Omzet</th>
                    <th className="px-2.5 py-2.5 text-right">Packing</th>
                    <th className="px-2.5 py-2.5 text-right">Iklan &amp; Voucher</th>
                    <th className="px-2.5 py-2.5 text-right">Margin Bersih</th>
                    <th className="px-2.5 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {channelFiles.length === 0 ? (
                    <tr>
                      <td colSpan={8} className={`py-8 text-center ${th.muted}`}>
                        Belum ada file diunggah di channel ini.
                      </td>
                    </tr>
                  ) : (
                    channelFiles.map((f) => {
                      const fc = computeChannel(db, activeChannel, f.id);
                      return (
                        <tr key={f.id} className={`border-b ${th.trHover}`}>
                          <td className="px-2.5 py-2">
                            <input
                              type="date"
                              value={f.reportDate}
                              onChange={(e) => handleUpdateFileDate(f.id, e.target.value)}
                              className={`rounded-lg border px-2 py-1 text-xs outline-none ${th.input}`}
                            />
                          </td>
                          <td className="px-2.5 py-2 font-semibold">{f.label}</td>
                          <td className="px-2.5 py-2 text-right font-mono tabular-nums">{rp(fc.uniqueOrderCount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono tabular-nums">Rp {rp(fc.rev)}</td>
                          <td className="px-2.5 py-2 text-right font-mono tabular-nums">Rp {rp(fc.pack)}</td>
                          <td className="px-2.5 py-2 text-right font-mono tabular-nums">Rp {rp(fc.adsTotal)}</td>
                          <td className={`px-2.5 py-2 text-right font-mono font-bold tabular-nums ${fc.profit < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {formatRpSigned(fc.profit)}
                          </td>
                          <td className="px-2.5 py-2 text-right whitespace-nowrap">
                            <button
                              onClick={() => {
                                setSelectedFileId(f.id);
                                setActivePage('overview');
                              }}
                              className={`mr-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${th.btnSoft}`}
                            >
                              Buka
                            </button>
                            <button
                              onClick={() => handleDeleteFile(f.id)}
                              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-500"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'pricing': {
        const hpp = Math.max(0, Number(pricingSim.hpp) || 0);
        const voucherRp = Math.max(0, Number(pricingSim.voucherRp) || 0);
        const acosPct = Math.max(0, Number(pricingSim.acosPct) || 0);
        const qtyPerOrder = Math.max(1, Number(pricingSim.qtyPerOrder) || 1);
        const targetValue = Math.max(0, Number(pricingSim.targetValue) || 0);
        const manualPrice = Math.max(0, Number(pricingSim.sellingPrice) || 0);

        const hppSuggestions = Object.values(channelHppMap).filter((x) => Number(x.hpp) > 0);

        const channelSimulations = Object.values(db.channels).map((ch) => {
          const customFees = Array.isArray(ch.customFees) ? ch.customFees : [];
          const extraPct = customFees.filter((f) => f.type === 'pct').reduce((s, f) => s + (Number(f.value) || 0), 0);
          const extraFlatOrder = customFees
            .filter((f) => f.type === 'flat_order')
            .reduce((s, f) => s + (Number(f.value) || 0), 0);
          const extraFlatQty = customFees
            .filter((f) => f.type === 'flat_qty')
            .reduce((s, f) => s + (Number(f.value) || 0), 0);

          const adminPctTotal = (Number(ch.adminPct) || 0) + (Number(ch.programPct) || 0) + extraPct;
          const packFee = Number(ch.packingFee) || 0;
          const packPerUnit = ch.packingMode === 'per_order' ? packFee / qtyPerOrder : packFee;
          const fixedCostPerUnit = hpp + packPerUnit + extraFlatOrder / qtyPerOrder + extraFlatQty + voucherRp;
          const varPctTotal = adminPctTotal + acosPct;

          const denomBep = 1 - varPctTotal / 100;
          const bepPrice = denomBep > 0.02 ? Math.ceil(fixedCostPerUnit / denomBep / 100) * 100 : 0;

          let calcPrice = manualPrice;
          if (pricingSim.mode === 'target') {
            if (pricingSim.targetType === 'rp') {
              calcPrice = denomBep > 0.02 ? Math.ceil((fixedCostPerUnit + targetValue) / denomBep / 100) * 100 : 0;
            } else {
              const denomTarget = 1 - (varPctTotal + targetValue) / 100;
              calcPrice = denomTarget > 0.02 ? Math.ceil(fixedCostPerUnit / denomTarget / 100) * 100 : 0;
            }
          }

          const adminRp = Math.round(calcPrice * (adminPctTotal / 100) + extraFlatOrder / qtyPerOrder + extraFlatQty);
          const adsRp = Math.round(calcPrice * (acosPct / 100));
          const packRp = Math.round(packPerUnit);
          const netPayout = calcPrice - adminRp - packRp - voucherRp;
          const netProfit = calcPrice - adminRp - packRp - voucherRp - adsRp - hpp;
          const netMarginPct = calcPrice > 0 ? (netProfit / calcPrice) * 100 : 0;
          const maxDiscountRoom = Math.max(0, Math.round(netProfit + voucherRp));
          const status = netProfit < 0 ? 'loss' : netMarginPct < 12 ? 'thin' : 'healthy';

          return {
            ch,
            adminPctTotal,
            varPctTotal,
            bepPrice,
            calcPrice,
            adminRp,
            adsRp,
            packRp,
            netPayout,
            netProfit,
            netMarginPct,
            maxDiscountRoom,
            status
          };
        });

        const simChartData = channelSimulations.map((s) => ({
          name: s.ch.short,
          'Harga Jual': s.calcPrice,
          'Titik Impas (BEP)': s.bepPrice,
          'Net Profit': Math.max(0, s.netProfit)
        }));

        return (
          <div className="space-y-5">
            {/* Control Panel */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      darkMode ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    <Calculator className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold">Kalkulator Harga Jual &amp; Simulasi Margin</h2>
                    <p className={`text-xs ${th.muted}`}>
                      Otomatis menghitung tarif admin, biaya custom, packing, voucher &amp; iklan lintas seluruh Sales Channel agar bebas margin minus.
                    </p>
                  </div>
                </div>

                <div className={`inline-flex rounded-xl border p-0.5 text-xs font-semibold ${th.subCard}`}>
                  <button
                    type="button"
                    onClick={() => setPricingSim((p) => ({ ...p, mode: 'target' }))}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      pricingSim.mode === 'target'
                        ? darkMode
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-900 text-white'
                        : th.muted
                    }`}
                  >
                    Cari Harga Jual Ideal
                  </button>
                  <button
                    type="button"
                    onClick={() => setPricingSim((p) => ({ ...p, mode: 'check' }))}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      pricingSim.mode === 'check' ? 'bg-emerald-600 text-white' : th.muted
                    }`}
                  >
                    Simulasi Harga Jual
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-6">
                <div className="lg:col-span-2">
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>
                    Modal Produk / HPP (Rp)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={pricingSim.hpp}
                      onChange={(e) => setPricingSim((p) => ({ ...p, hpp: Number(e.target.value) || 0 }))}
                      className={`w-full rounded-xl border px-3 py-2 font-mono text-xs font-bold outline-none ${th.input}`}
                    />
                    {hppSuggestions.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            setPricingSim((p) => ({ ...p, hpp: Number(e.target.value) || 0 }));
                          }
                        }}
                        className={`max-w-[155px] rounded-xl border px-2 py-2 text-[11px] outline-none ${th.input}`}
                        title="Ambil HPP dari database SKU"
                      >
                        <option value="">Ambil SKU...</option>
                        {hppSuggestions.map((it, idx) => (
                          <option key={idx} value={it.hpp}>
                            {it.prod.slice(0, 22)}… ({it.vari}) — Rp {rp(it.hpp)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {pricingSim.mode === 'target' ? (
                  <div className="lg:col-span-2">
                    <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Target Profit Bersih</label>
                    <div className="flex gap-2">
                      <select
                        value={pricingSim.targetType}
                        onChange={(e) =>
                          setPricingSim((p) => ({
                            ...p,
                            targetType: e.target.value,
                            targetValue: e.target.value === 'pct' ? 20 : 15000
                          }))
                        }
                        className={`w-28 rounded-xl border px-2.5 py-2 text-xs font-semibold outline-none ${th.input}`}
                      >
                        <option value="rp">Rp / Pcs</option>
                        <option value="pct">Margin %</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        step={pricingSim.targetType === 'pct' ? 1 : 500}
                        value={pricingSim.targetValue}
                        onChange={(e) => setPricingSim((p) => ({ ...p, targetValue: Number(e.target.value) || 0 }))}
                        className={`w-full rounded-xl border px-3 py-2 font-mono text-xs font-bold outline-none ${th.input}`}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="lg:col-span-2">
                    <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>
                      Rencana Harga Jual (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={pricingSim.sellingPrice}
                      onChange={(e) => setPricingSim((p) => ({ ...p, sellingPrice: Number(e.target.value) || 0 }))}
                      className={`w-full rounded-xl border px-3 py-2 font-mono text-xs font-bold outline-none ${th.input}`}
                    />
                  </div>
                )}

                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Voucher / Diskon (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={pricingSim.voucherRp}
                    onChange={(e) => setPricingSim((p) => ({ ...p, voucherRp: Number(e.target.value) || 0 }))}
                    className={`w-full rounded-xl border px-3 py-2 font-mono text-xs outline-none ${th.input}`}
                  />
                </div>

                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Budget Iklan / ACOS (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    value={pricingSim.acosPct}
                    onChange={(e) => setPricingSim((p) => ({ ...p, acosPct: Number(e.target.value) || 0 }))}
                    className={`w-full rounded-xl border px-3 py-2 font-mono text-xs outline-none ${th.input}`}
                  />
                </div>
              </div>
            </div>

            {/* Result Cards per Channel */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {channelSimulations.map((sim) => (
                <div
                  key={sim.ch.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition hover:-translate-y-0.5 ${
                    sim.status === 'loss'
                      ? darkMode
                        ? 'border-rose-500/40 bg-rose-950/20'
                        : 'border-rose-300 bg-rose-50/50'
                      : th.card
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-slate-500/15 pb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {renderChannelBadgeIcon(sim.ch, 'md')}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-extrabold">{sim.ch.name}</div>
                          <div className={`text-[10px] ${th.muted}`}>
                            Admin {sim.adminPctTotal.toFixed(1)}% + Iklan {acosPct}%
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          sim.status === 'loss'
                            ? 'bg-rose-500/15 text-rose-500'
                            : sim.status === 'thin'
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-emerald-500/15 text-emerald-500'
                        }`}
                      >
                        {sim.status === 'loss' ? 'Rugi' : sim.status === 'thin' ? 'Tipis' : 'Sehat'}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className={`text-[10.5px] font-semibold uppercase tracking-wider ${th.muted}`}>
                        {pricingSim.mode === 'target' ? 'Rekomendasi Harga Jual' : 'Simulasi Harga Jual'}
                      </div>
                      <div className="mt-0.5 font-mono text-2xl font-extrabold tracking-tight text-blue-500 tabular-nums">
                        Rp {rp(sim.calcPrice)}
                      </div>
                      <div className={`mt-1 text-[11px] ${th.muted}`}>
                        Titik Impas (BEP): <strong className="font-mono text-amber-500">Rp {rp(sim.bepPrice)}</strong>
                      </div>
                    </div>

                    <div className={`mt-3 space-y-1.5 rounded-xl border p-3 text-[11px] ${th.subCard}`}>
                      <div className="flex justify-between">
                        <span className={th.muted}>Potongan Admin &amp; Custom</span>
                        <span className="font-mono font-semibold tabular-nums">-Rp {rp(sim.adminRp)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className={th.muted}>Packing + Voucher</span>
                        <span className="font-mono font-semibold tabular-nums">-Rp {rp(sim.packRp + voucherRp)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className={th.muted}>Estimasi Iklan ({acosPct}%)</span>
                        <span className="font-mono font-semibold tabular-nums">-Rp {rp(sim.adsRp)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className={th.muted}>Modal HPP</span>
                        <span className="font-mono font-semibold tabular-nums">-Rp {rp(hpp)}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-500/20 pt-1.5 font-bold">
                        <span>Net Profit / Pcs</span>
                        <span
                          className={`font-mono tabular-nums ${
                            sim.netProfit < 0 ? 'text-rose-500' : 'text-emerald-500'
                          }`}
                        >
                          {formatRpSigned(sim.netProfit)} ({sim.netMarginPct.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className={th.muted}>Ruang Maks. Diskon:</span>
                    <span className="font-mono font-bold text-emerald-500 tabular-nums">
                      Rp {rp(sim.maxDiscountRoom)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Visual Comparison Chart */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <h3 className="text-sm font-bold">Perbandingan Harga Jual vs BEP vs Net Profit Antar Channel</h3>
              <p className={`mb-3 text-xs ${th.muted}`}>
                Melihat perbedaan harga minimal agar tetap aman dari margin minus di setiap marketplace
              </p>
              <div className={`h-64 rounded-xl border p-3 ${th.subCard}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={simChartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#E2E8F0'} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: darkMode ? '#CBD5E1' : '#334155', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={formatShortRp}
                      tick={{ fontSize: 10.5, fill: darkMode ? '#94A3B8' : '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip content={<CustomChartTooltip darkMode={darkMode} />} />
                    <Bar dataKey="Harga Jual" fill="#3B82F6" radius={[6, 6, 0, 0]} barSize={22} />
                    <Bar dataKey="Titik Impas (BEP)" fill="#F59E0B" radius={[6, 6, 0, 0]} barSize={22} />
                    <Bar dataKey="Net Profit" fill="#10B981" radius={[6, 6, 0, 0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        );
      }

      case 'recap': {
        const recapStats = Object.keys(db.channels).map((cid) => computeSelectedFilesForChannel(db, cid));
        const grandTotals = recapStats.reduce(
          (acc, st) => ({
            orders: acc.orders + st.uniqueOrderCount,
            qty: acc.qty + st.qtyTotal,
            rev: acc.rev + st.rev,
            admin: acc.admin + st.admin,
            pack: acc.pack + st.pack,
            ads: acc.ads + st.ads,
            hpp: acc.hpp + st.hpp,
            profit: acc.profit + st.profit
          }),
          { orders: 0, qty: 0, rev: 0, admin: 0, pack: 0, ads: 0, hpp: 0, profit: 0 }
        );
        const detailStats = computeSelectedFilesForChannel(db, activeChannel);

        const openRecapPdfPreview = () => {
          const printedAt = new Date().toLocaleString('id-ID', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }) + ' WIB';
          setPdfPreview({
            type: 'recap',
            reportTitle: pdfCfg.recapReportTitle,
            channelLabel: `Semua Channel (${recapStats.length} Toko) • Mode ${recapPeriod.toUpperCase()}`,
            logoUrl: db.brand?.logoUrl || '',
            printedAt,
            recapStats,
            grandTotals,
            detailStats
          });
        };

        return (
          <div className="space-y-5">
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">Rekap Detail per Sales Channel</h2>
                  <p className={`text-xs ${th.muted}`}>
                    Pilih file laporan per channel, bandingkan performa lintas toko, dan export PDF dengan header custom.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={recapPeriod}
                    onChange={(e) => setRecapPeriod(e.target.value)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none ${th.input}`}
                  >
                    <option value="all">Semua File Terpilih</option>
                    <option value="daily">Harian (Per Tanggal)</option>
                    <option value="monthly">Bulanan (YYYY-MM)</option>
                    <option value="yearly">Tahunan (YYYY)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleSelectAllRecapFiles}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${th.btnSoft}`}
                  >
                    Pilih Semua File
                  </button>
                  <button
                    type="button"
                    onClick={openRecapPdfPreview}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${th.btnPrimary}`}
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Export PDF Rekap
                  </button>
                </div>
              </div>

              {/* File Picker per Channel */}
              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Object.values(db.channels).map((c) => {
                  const cFiles = (db.filesByChannel && db.filesByChannel[c.id]) || [];
                  const selArr = db.recapSelectedFiles && db.recapSelectedFiles[c.id];
                  const isChecked = (fid) => (!Array.isArray(selArr) ? true : selArr.includes(fid));
                  return (
                    <div key={c.id} className={`rounded-xl border p-3 ${th.subCard}`}>
                      <div className="mb-2 flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1.5 truncate">
                          {renderChannelBadgeIcon(c, 'sm')}
                          <span className="truncate">{c.short}</span>
                        </span>
                        <span className={`font-mono text-[10px] ${th.muted}`}>{cFiles.length} file</span>
                      </div>
                      <div className="max-h-24 space-y-1.5 overflow-y-auto text-[11px]">
                        {cFiles.length === 0 ? (
                          <span className={th.muted}>Belum ada file</span>
                        ) : (
                          cFiles.map((f) => (
                            <label key={f.id} className="flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked(f.id)}
                                onChange={() => handleToggleRecapFile(c.id, f.id)}
                                className="rounded accent-blue-600"
                              />
                              <span className="truncate">
                                {f.reportDate} • {f.label}
                              </span>
                            </label>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recap Summary Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b ${th.thead}`}>
                      <th className="px-2.5 py-2.5">Sales Channel</th>
                      <th className="px-2.5 py-2.5">Periode / File</th>
                      <th className="px-2.5 py-2.5 text-right">Admin %</th>
                      <th className="px-2.5 py-2.5 text-right">Ord</th>
                      <th className="px-2.5 py-2.5 text-right">Qty</th>
                      <th className="px-2.5 py-2.5 text-right">Omzet</th>
                      <th className="px-2.5 py-2.5 text-right">Admin</th>
                      <th className="px-2.5 py-2.5 text-right">Pack</th>
                      <th className="px-2.5 py-2.5 text-right">Ads &amp; Vch</th>
                      <th className="px-2.5 py-2.5 text-right">HPP</th>
                      <th className="px-2.5 py-2.5 text-right">Margin Bersih</th>
                      <th className="px-2.5 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recapStats.map((st) => (
                      <tr key={st.ch.id} className={`border-b ${th.trHover}`}>
                        <td className="px-2.5 py-2.5 font-bold whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            {renderChannelBadgeIcon(st.ch, 'sm')}
                            <span>{st.ch.name}</span>
                          </span>
                        </td>
                        <td className={`px-2.5 py-2.5 text-[11px] ${th.muted}`}>
                          {st.selectedFilesCount}/{st.allFilesCount} file
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{st.totalPct.toFixed(1)}%</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(st.uniqueOrderCount)}</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(st.qtyTotal)}</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(st.rev)}</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(st.admin)}</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(st.pack)}</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(st.ads)}</td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(st.hpp)}</td>
                        <td
                          className={`px-2.5 py-2.5 text-right font-mono font-bold tabular-nums ${
                            st.profit < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {formatRpSigned(st.profit)}
                        </td>
                        <td className="px-2.5 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleChannelSwitch(st.ch.id)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${th.btnSoft}`}
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className={`font-extrabold ${th.subCard}`}>
                      <td colSpan={3} className="px-2.5 py-2.5">
                        TOTAL REKAP TERPILIH
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(grandTotals.orders)}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(grandTotals.qty)}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(grandTotals.rev)}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(grandTotals.admin)}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(grandTotals.pack)}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(grandTotals.ads)}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(grandTotals.hpp)}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{formatRpSigned(grandTotals.profit)}</td>
                      <td className="px-2.5 py-2.5 text-right">-</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-3">
                <h3 className="text-sm font-bold">Rincian Detail — {detailStats.ch.name}</h3>
                <p className={`text-xs ${th.muted}`}>
                  Mode: {recapPeriod.toUpperCase()} • {detailStats.selectedFilesCount} file terpilih
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b ${th.thead}`}>
                      <th className="px-2.5 py-2.5">Tanggal</th>
                      <th className="px-2.5 py-2.5">Label / File</th>
                      <th className="px-2.5 py-2.5 text-right">Ord</th>
                      <th className="px-2.5 py-2.5 text-right">Qty</th>
                      <th className="px-2.5 py-2.5 text-right">Omzet</th>
                      <th className="px-2.5 py-2.5 text-right">Admin</th>
                      <th className="px-2.5 py-2.5 text-right">Pack</th>
                      <th className="px-2.5 py-2.5 text-right">Ads &amp; Vch</th>
                      <th className="px-2.5 py-2.5 text-right">HPP</th>
                      <th className="px-2.5 py-2.5 text-right">Margin Bersih</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailStats.perFileStats.length === 0 ? (
                      <tr>
                        <td colSpan={10} className={`py-8 text-center ${th.muted}`}>
                          Belum ada file terpilih di channel ini.
                        </td>
                      </tr>
                    ) : (
                      detailStats.perFileStats.map((f) => (
                        <tr key={f.id} className={`border-b ${th.trHover}`}>
                          <td className="px-2.5 py-2.5 font-mono text-[11px] font-bold whitespace-nowrap">{f.reportDate}</td>
                          <td className="px-2.5 py-2.5 font-semibold">{f.label}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(f.orders)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{rp(f.qty)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(f.rev)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(f.admin)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(f.pack)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(f.ads)}</td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">Rp {rp(f.hpp)}</td>
                          <td
                            className={`px-2.5 py-2.5 text-right font-mono font-bold tabular-nums ${
                              f.profit < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {formatRpSigned(f.profit)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      }

      case 'tarif':
        return (
          <div className="space-y-5">
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">Pengaturan Tarif Admin, Packing &amp; Biaya Custom per Channel</h2>
                  <p className={`text-xs ${th.muted}`}>
                    Tambahkan komponen biaya custom (Biaya Proses, Gratis Ongkir XTRA, Afiliasi, Bubble Wrap, dll) yang otomatis dihitung di seluruh laporan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => showToast('Tarif admin, packing & biaya custom tersimpan otomatis')}
                  className={`rounded-xl px-4 py-2 text-xs font-bold ${th.btnPrimary}`}
                >
                  Simpan Tarif
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Object.values(db.channels).map((c) => {
                  const customFees = Array.isArray(c.customFees) ? c.customFees : [];
                  const draft = customFeeDrafts[c.id] || { name: '', type: 'pct', value: '' };
                  const extraPct = customFees.filter((x) => x.type === 'pct').reduce((s, x) => s + (Number(x.value) || 0), 0);
                  const effPct = (Number(c.adminPct) || 0) + (Number(c.programPct) || 0) + extraPct;

                  return (
                    <div key={c.id} className={`space-y-3.5 rounded-2xl border p-4 ${th.subCard}`}>
                      <div className="flex items-center justify-between border-b border-slate-500/15 pb-2.5">
                        <div className="flex items-center gap-2">
                          {renderChannelBadgeIcon(c, 'md')}
                          <h3 className="text-sm font-bold">{c.name}</h3>
                        </div>
                        <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-blue-500">
                          Total Efektif: {effPct.toFixed(1)}%
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Admin Dasar (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={c.adminPct}
                            onChange={(e) => handleUpdateChannelSetting(c.id, 'adminPct', e.target.value)}
                            className={`w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none ${th.input}`}
                          />
                        </div>
                        <div>
                          <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Program (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={c.programPct || 0}
                            onChange={(e) => handleUpdateChannelSetting(c.id, 'programPct', e.target.value)}
                            className={`w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none ${th.input}`}
                          />
                        </div>
                        <div>
                          <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Biaya Packing (Rp)</label>
                          <input
                            type="number"
                            step="50"
                            value={c.packingFee}
                            onChange={(e) => handleUpdateChannelSetting(c.id, 'packingFee', e.target.value)}
                            className={`w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none ${th.input}`}
                          />
                        </div>
                        <div>
                          <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Mode Packing</label>
                          <select
                            value={c.packingMode || 'per_qty'}
                            onChange={(e) => handleUpdateChannelSetting(c.id, 'packingMode', e.target.value)}
                            className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                          >
                            <option value="per_qty">Per Qty / Item</option>
                            <option value="per_order">Per No. Pesanan</option>
                          </select>
                        </div>
                      </div>

                      <div className="border-t border-slate-500/15 pt-3">
                        <div className={`mb-2 text-[11px] font-bold uppercase tracking-wider ${th.muted}`}>
                          Komponen Biaya Custom ({customFees.length})
                        </div>
                        <div className="space-y-1.5">
                          {customFees.length === 0 ? (
                            <div className={`text-[11px] italic ${th.muted}`}>Belum ada biaya custom tambahan.</div>
                          ) : (
                            customFees.map((cf) => (
                              <div
                                key={cf.id}
                                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${th.card}`}
                              >
                                <div className="min-w-0">
                                  <span className="font-semibold">{cf.name}</span>
                                  <span className={`ml-1.5 font-mono text-[10.5px] ${th.muted}`}>
                                    {cf.type === 'pct'
                                      ? `${cf.value}% Omzet`
                                      : cf.type === 'flat_order'
                                      ? `Rp ${rp(cf.value)} / Pesanan`
                                      : `Rp ${rp(cf.value)} / Qty`}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCustomFee(c.id, cf.id)}
                                  className="rounded p-1 text-rose-500 hover:bg-rose-500/10"
                                  title="Hapus Biaya Custom"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
                          <input
                            type="text"
                            value={draft.name}
                            onChange={(e) =>
                              setCustomFeeDrafts((prev) => ({
                                ...prev,
                                [c.id]: { ...draft, name: e.target.value }
                              }))
                            }
                            placeholder="Nama biaya (mis. Ongkir XTRA)"
                            className={`rounded-lg border px-2.5 py-1.5 text-xs outline-none sm:col-span-5 ${th.input}`}
                          />
                          <select
                            value={draft.type}
                            onChange={(e) =>
                              setCustomFeeDrafts((prev) => ({
                                ...prev,
                                [c.id]: { ...draft, type: e.target.value }
                              }))
                            }
                            className={`rounded-lg border px-2 py-1.5 text-xs outline-none sm:col-span-3 ${th.input}`}
                          >
                            <option value="pct">% Omzet</option>
                            <option value="flat_order">Rp / Paket</option>
                            <option value="flat_qty">Rp / Qty</option>
                          </select>
                          <input
                            type="number"
                            step="0.1"
                            value={draft.value}
                            onChange={(e) =>
                              setCustomFeeDrafts((prev) => ({
                                ...prev,
                                [c.id]: { ...draft, value: e.target.value }
                              }))
                            }
                            placeholder="Nilai"
                            className={`rounded-lg border px-2 py-1.5 font-mono text-xs outline-none sm:col-span-2 ${th.input}`}
                          />
                          <button
                            type="button"
                            onClick={() => handleAddCustomFee(c.id)}
                            className={`inline-flex items-center justify-center rounded-lg px-2 py-1.5 text-xs font-bold sm:col-span-2 ${th.btnPrimary}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'settings': {
        const brandCfg = db.brand || { name: 'EnzioKids', subtitle: 'v6.4 Web Cloud • Enzio Kids', logoUrl: './icon.png' };
        const sparkleOn = db.ui?.sparkleCursor !== false;

        return (
          <div className="space-y-5">
            {/* 0A. GITHUB CLOUD AUTO-SYNC (REPO PRIVATE) */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${darkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                    <Cloud className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold">GitHub Cloud Auto-Sync (Repo Private)</h2>
                    <p className={`text-xs ${th.muted}`}>
                      Target penyimpanan otomatis: <code className="font-mono">{ghSyncConfig.owner}/{ghSyncConfig.repo}</code> ({ghSyncConfig.path}) — {ghSyncState.message || 'Belum terhubung'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGhSyncOpen(true)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${th.btnPrimary}`}
                  >
                    <Cloud className="h-3.5 w-3.5" /> Atur / Sync GitHub
                  </button>
                </div>
              </div>
            </div>

            {/* 0B. KEAMANAN LOGIN WEBSITE (GANTI ID & PASSWORD) */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex items-center gap-2.5">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${darkMode ? 'bg-indigo-500/15 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                  <KeyRound className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold">Keamanan Login Website (ID &amp; Password)</h2>
                  <p className={`text-xs ${th.muted}`}>
                    Ubah ID atau Password login untuk masuk ke website ini. Password dienkripsi SHA-256 dan ikut tersinkron ke GitHub.
                  </p>
                </div>
              </div>
              <form onSubmit={handleChangeCredentials} className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>ID Admin Baru</label>
                  <input
                    type="text"
                    value={authForm.username}
                    onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                    placeholder="admin"
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Password Saat Ini</label>
                  <input
                    type="password"
                    value={authForm.currentPassword}
                    onChange={(e) => setAuthForm({ ...authForm, currentPassword: e.target.value })}
                    placeholder="Masukkan password lama"
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Password Baru (min. 6 karakter)</label>
                  <input
                    type="password"
                    value={authForm.newPassword}
                    onChange={(e) => setAuthForm({ ...authForm, newPassword: e.target.value })}
                    placeholder="Masukkan password baru"
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className={`w-full rounded-xl py-2 text-xs font-bold ${th.btnPrimary}`}
                  >
                    Simpan ID &amp; Password
                  </button>
                </div>
              </form>
            </div>

            {/* 1. EMBED LOGO BRAND VIA API / UPLOAD */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${darkMode ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                    <ImageIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold">Settings — Brand Logo (Embed API / Upload)</h2>
                    <p className={`text-xs ${th.muted}`}>
                      Upload gambar logo langsung atau tempelkan URL API (UI Avatars, DiceBear, Cloudinary, CDN) untuk tampil di Sidebar.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className={`flex flex-col items-center justify-center rounded-2xl border p-4 lg:col-span-3 ${th.subCard}`}>
                  {brandCfg.logoUrl && !logoImgError ? (
                    <img
                      src={brandCfg.logoUrl}
                      alt="Brand Logo Preview"
                      onError={() => setLogoImgError(true)}
                      className="h-16 w-16 rounded-2xl border border-slate-500/20 object-cover shadow-md"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-lg font-extrabold text-white shadow-md">
                      {(brandCfg.name || 'EK').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="mt-2.5 text-center">
                    <div className="text-xs font-extrabold">{brandCfg.name || 'EnzioKids'}</div>
                    <div className={`text-[10px] ${th.muted}`}>{brandCfg.subtitle || 'Studio'}</div>
                  </div>
                  <label className={`mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${th.btnSoft}`}>
                    <Upload className="h-3.5 w-3.5 text-blue-500" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handleImageFileToDataUrl(f, (dataUrl) => {
                            handleUpdateBrand('logoUrl', dataUrl);
                            showToast('Logo brand berhasil diupload!');
                          });
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-3 lg:col-span-9">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Nama Brand / Dashboard</label>
                      <input
                        type="text"
                        value={brandCfg.name || ''}
                        onChange={(e) => handleUpdateBrand('name', e.target.value)}
                        className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Subjudul Brand</label>
                      <input
                        type="text"
                        value={brandCfg.subtitle || ''}
                        onChange={(e) => handleUpdateBrand('subtitle', e.target.value)}
                        className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Embed Logo via URL / API</label>
                    <input
                      type="url"
                      value={brandCfg.logoUrl || ''}
                      onChange={(e) => handleUpdateBrand('logoUrl', e.target.value)}
                      placeholder="https://ui-avatars.com/api/?name=Enzio+Kids&background=2563eb&color=fff"
                      className={`w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none ${th.input}`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[11px] font-semibold ${th.muted}`}>Preset API:</span>
                    {[
                      {
                        label: 'UI Avatars (Blue)',
                        url: 'https://ui-avatars.com/api/?name=Enzio+Kids&background=2563eb&color=fff&bold=true&size=128'
                      },
                      {
                        label: 'UI Avatars (Pink)',
                        url: 'https://ui-avatars.com/api/?name=Enzio+Kids&background=ec4899&color=fff&bold=true&size=128'
                      },
                      {
                        label: 'DiceBear Shapes',
                        url: 'https://api.dicebear.com/9.x/shapes/svg?seed=EnzioKids'
                      }
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          handleUpdateBrand('logoUrl', preset.url);
                          showToast(`Logo API "${preset.label}" diterapkan`);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${th.btnSoft}`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. KELOLA SALES CHANNEL (TAMBAH, EDIT NAMA, HAPUS & LOGO SHOPEE/TIKTOK) */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${darkMode ? 'bg-orange-500/15 text-orange-400' : 'bg-orange-50 text-orange-600'}`}>
                    <Store className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold">Kelola Sales Channel &amp; Logo Toko ({Object.keys(db.channels).length})</h2>
                    <p className={`text-xs ${th.muted}`}>
                      Tambah atau hapus Sales Channel, ubah nama toko secara custom, serta upload/embed logo Shopee atau TikTok.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyPlatformLogo('Shopee', 'https://cdn.simpleicons.org/shopee/EE4D2D')}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${th.btnSoft}`}
                  >
                    Auto Logo API Shopee
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPlatformLogo('TikTok', 'https://cdn.simpleicons.org/tiktok/000000')}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${th.btnSoft}`}
                  >
                    Auto Logo API TikTok
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleAddChannel}
                className={`mb-4 grid grid-cols-1 gap-2.5 rounded-2xl border p-4 sm:grid-cols-2 lg:grid-cols-12 ${th.subCard}`}
              >
                <div className="lg:col-span-3">
                  <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>Nama Toko Lengkap</label>
                  <input
                    type="text"
                    value={newChannelForm.name}
                    onChange={(e) => setNewChannelForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="mis. Tokopedia Enzio"
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>Nama Singkat</label>
                  <input
                    type="text"
                    value={newChannelForm.short}
                    onChange={(e) => setNewChannelForm((f) => ({ ...f, short: e.target.value }))}
                    placeholder="Tokped Enzio"
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>Platform</label>
                  <select
                    value={newChannelForm.platform}
                    onChange={(e) => setNewChannelForm((f) => ({ ...f, platform: e.target.value }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${th.input}`}
                  >
                    <option value="Shopee">Shopee</option>
                    <option value="TikTok">TikTok</option>
                    <option value="Tokopedia">Tokopedia</option>
                    <option value="Lazada">Lazada</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div className="lg:col-span-1">
                  <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>Warna</label>
                  <input
                    type="color"
                    value={newChannelForm.color}
                    onChange={(e) => setNewChannelForm((f) => ({ ...f, color: e.target.value }))}
                    className="h-8 w-full cursor-pointer rounded-lg border border-slate-500/30 bg-transparent p-0.5"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>Admin % / Pack</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      value={newChannelForm.adminPct}
                      onChange={(e) => setNewChannelForm((f) => ({ ...f, adminPct: e.target.value }))}
                      placeholder="%"
                      className={`w-1/2 rounded-lg border px-2 py-1.5 font-mono text-xs outline-none ${th.input}`}
                    />
                    <input
                      type="number"
                      step="50"
                      value={newChannelForm.packingFee}
                      onChange={(e) => setNewChannelForm((f) => ({ ...f, packingFee: e.target.value }))}
                      placeholder="Rp"
                      className={`w-1/2 rounded-lg border px-2 py-1.5 font-mono text-xs outline-none ${th.input}`}
                    />
                  </div>
                </div>
                <div className="flex items-end lg:col-span-2">
                  <button
                    type="submit"
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${th.btnPrimary}`}
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Channel
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Object.values(db.channels).map((ch) => (
                  <div key={ch.id} className={`space-y-3 rounded-2xl border p-4 ${th.subCard}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {renderChannelBadgeIcon(ch, 'lg')}
                        <div>
                          <div className="text-sm font-bold">{ch.name}</div>
                          <div className={`text-[11px] ${th.muted}`}>Platform: {ch.platform}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${th.btnPrimary}`}>
                          <Upload className="h-3.5 w-3.5" />
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                handleImageFileToDataUrl(f, (dataUrl) => {
                                  handleUpdateChannelLogo(ch.id, dataUrl);
                                  showToast(`Logo ${ch.short} berhasil diupload!`);
                                });
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {ch.logoUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              handleUpdateChannelLogo(ch.id, '');
                              showToast(`Logo ${ch.short} direset ke default`);
                            }}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${th.btnSoft}`}
                            title="Reset Logo Default"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteChannel(ch.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20"
                          title={`Hapus Channel ${ch.short}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>Nama Toko (Custom)</label>
                        <input
                          type="text"
                          value={ch.name || ''}
                          onChange={(e) => handleRenameChannel(ch.id, 'name', e.target.value)}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${th.input}`}
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>Nama Sidebar</label>
                        <input
                          type="text"
                          value={ch.short || ''}
                          onChange={(e) => handleRenameChannel(ch.id, 'short', e.target.value)}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${th.input}`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>Warna</label>
                        <input
                          type="color"
                          value={ch.color || '#3B82F6'}
                          onChange={(e) => handleRenameChannel(ch.id, 'color', e.target.value)}
                          className="h-8 w-full cursor-pointer rounded-lg border border-slate-500/30 bg-transparent p-0.5"
                        />
                      </div>
                    </div>

                    <div>
                      <label className={`mb-1 block text-[10.5px] font-semibold ${th.muted}`}>
                        Atau Embed URL / API Logo {ch.platform}
                      </label>
                      <input
                        type="url"
                        value={ch.logoUrl || ''}
                        onChange={(e) => handleUpdateChannelLogo(ch.id, e.target.value)}
                        placeholder={`https://... (URL logo ${ch.short})`}
                        className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-xs outline-none ${th.input}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. CUSTOM HEADER & FOOTER CETAK PDF */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${darkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                    <FileText className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold">Custom Header &amp; Footer Cetak PDF (Orders &amp; Rekap Channel)</h2>
                    <p className={`text-xs ${th.muted}`}>
                      Kustomisasi kop surat, judul dokumen, alamat/kontak, dan catatan kaki untuk setiap file PDF yang dicetak.
                    </p>
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={pdfCfg.showLogo}
                    onChange={(e) => handleUpdatePdfConfig('showLogo', e.target.checked)}
                    className="rounded accent-blue-600"
                  />
                  <span>Tampilkan Logo di Header PDF</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Judul Kop Header (Nama Toko/Perusahaan)</label>
                  <input
                    type="text"
                    value={pdfCfg.headerTitle}
                    onChange={(e) => handleUpdatePdfConfig('headerTitle', e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs font-bold outline-none ${th.input}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Subjudul Header PDF</label>
                  <input
                    type="text"
                    value={pdfCfg.headerSubtitle}
                    onChange={(e) => handleUpdatePdfConfig('headerSubtitle', e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Alamat, WhatsApp &amp; Media Sosial di Header</label>
                  <input
                    type="text"
                    value={pdfCfg.headerAddress}
                    onChange={(e) => handleUpdatePdfConfig('headerAddress', e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Judul Dokumen PDF Orders</label>
                  <input
                    type="text"
                    value={pdfCfg.ordersReportTitle}
                    onChange={(e) => handleUpdatePdfConfig('ordersReportTitle', e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Judul Dokumen PDF Rekap Channel</label>
                  <input
                    type="text"
                    value={pdfCfg.recapReportTitle}
                    onChange={(e) => handleUpdatePdfConfig('recapReportTitle', e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={`mb-1 block text-[11px] font-semibold ${th.muted}`}>Catatan Kaki (Footer PDF)</label>
                  <input
                    type="text"
                    value={pdfCfg.footerNote}
                    onChange={(e) => handleUpdatePdfConfig('footerNote', e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${th.input}`}
                  />
                </div>
              </div>
            </div>

            {/* 4. PENGATURAN TAMPILAN & PINK SPARKLE CURSOR */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/15 text-pink-500">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold">Pink Sparkle Cursor</h2>
                    <p className={`text-xs ${th.muted}`}>
                      Efek kilauan bintang pink cantik saat menggerakkan kursor dan percikan sparkle saat klik.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleToggleSparkleCursor();
                    showToast(sparkleOn ? 'Pink Sparkle Cursor dimatikan' : 'Pink Sparkle Cursor diaktifkan ✨');
                  }}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                    sparkleOn
                      ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/25'
                      : th.btnSoft
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {sparkleOn ? 'Aktif (Pink Sparkle ON)' : 'Nonaktif (OFF)'}
                </button>
              </div>
            </div>

            {/* 5. LOKASI INSTALASI APLIKASI & INSTALLER */}
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                    <FolderSync className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold">Auto Database Save ke File Lokal &amp; Folder Download</h2>
                    <p className={`text-xs ${th.muted}`}>
                      {autoSaveStatus === 'file_synced'
                        ? `Auto-save aktif ke file lokal: ${localDbFileName} (${lastSavedTime})`
                        : autoSaveStatus === 'needs_permission'
                        ? `File lokal (${localDbFileName}) perlu izin tulis ulang sesi ini.`
                        : 'Otomatis tersimpan di Local Storage + bisa dihubungkan ke file JSON lokal atau diunduh dalam folder .ZIP.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {autoSaveStatus === 'needs_permission' ? (
                    <button
                      type="button"
                      onClick={handleReconnectLocalDbPermission}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-600"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Aktifkan Auto-Save
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleLinkLocalDbFile('save')}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${th.btnSoft}`}
                      >
                        <Save className="h-3.5 w-3.5 text-emerald-500" />
                        {localDbHandle ? 'Ganti File DB Lokal' : 'Buat / Hubungkan File DB'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLinkLocalDbFile('open')}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${th.btnSoft}`}
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-amber-500" />
                        Buka File DB
                      </button>
                    </>
                  )}
                  {localDbHandle && (
                    <button
                      type="button"
                      onClick={handleUnlinkLocalDbFile}
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/20"
                    >
                      Lepas
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadFullZipPackage}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${th.btnPrimary}`}
                  >
                    <FileArchive className="h-3.5 w-3.5" />
                    Download Folder (.ZIP)
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-500/15 pt-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
                    <HardDrive className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold">Instalasi Aplikasi &amp; Lokasi Folder</h3>
                    <p className={`text-xs ${th.muted}`}>
                      {isInstalled
                        ? `Terinstal di: ${installedPathSaved}`
                        : 'Belum diinstal melalui Setup Wizard. Klik tombol di kanan untuk custom lokasi instalasi.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAppViewMode('desktop')}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${th.btnSoft}`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    Lihat Desktop Icon
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenInstaller}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${th.btnPrimary}`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isInstalled ? 'Ubah Lokasi Instalasi' : 'Install Aplikasi'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      }

      case 'installer':
        return (
          <div className="space-y-5">
            <div className={`rounded-2xl border p-5 ${th.card}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md">
                    <HardDrive className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold">Installer Desktop — Windows &amp; macOS</h2>
                    <p className={`text-xs ${th.muted}`}>
                      Atur target sistem operasi, lokasi folder instalasi custom, jalankan Setup Wizard, atau unduh paket installer.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleOpenInstaller}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${th.btnPrimary}`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Buka Setup Wizard
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadRealInstallerScript}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${th.btnSoft}`}
                  >
                    <FileArchive className="h-3.5 w-3.5 text-amber-500" />
                    Unduh Script ({installOs === 'macos' ? '.command' : '.bat'})
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSwitchInstallOs('windows')}
                  className={`rounded-2xl border p-4 text-left transition ${
                    installOs === 'windows'
                      ? 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/30'
                      : th.subCard
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold">Windows 10 / 11 (64-bit)</span>
                    <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-500">
                      NSIS .EXE / .BAT
                    </span>
                  </div>
                  <p className={`mt-1.5 text-xs ${th.muted}`}>
                    Mendukung pemilihan folder instalasi custom, Desktop Shortcut otomatis, dan Start Menu.
                  </p>
                  <div className="mt-3 font-mono text-[11px] opacity-80">npm run build:win</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchInstallOs('macos')}
                  className={`rounded-2xl border p-4 text-left transition ${
                    installOs === 'macos'
                      ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/30'
                      : th.subCard
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold">macOS / MacBook (Apple Silicon &amp; Intel)</span>
                    <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-indigo-400">
                      .DMG / .APP
                    </span>
                  </div>
                  <p className={`mt-1.5 text-xs ${th.muted}`}>
                    Native macOS .app bundle dengan titlebar hiddenInset dan penyimpanan database lokal di Application Support.
                  </p>
                  <div className="mt-3 font-mono text-[11px] opacity-80">npm run build:mac</div>
                </button>
              </div>

              <div className={`mt-5 rounded-2xl border p-4 ${th.subCard}`}>
                <label className={`mb-1.5 block text-xs font-bold ${th.muted}`}>
                  Lokasi Folder Instalasi Custom ({installOs === 'macos' ? 'macOS' : 'Windows'})
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={installPath}
                    onChange={(e) => setInstallPath(e.target.value)}
                    className={`min-w-[260px] flex-1 rounded-xl border px-3 py-2 font-mono text-xs font-semibold outline-none ${th.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => setFolderBrowserOpen(true)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${th.btnSoft}`}
                  >
                    <Folder className="h-4 w-4 text-amber-500" />
                    Browse Folder...
                  </button>
                </div>
                {isInstalled && installedPathSaved && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-500 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Lokasi tersimpan: {installedPathSaved}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // =========================================================
  // 7. MAIN LAYOUT SHELL (PROTECTED BY LOGIN GATE)
  // =========================================================
  if (!authSession) {
    return (
      <LoginGate
        dbAuthOverride={db.authConfig}
        cloudConnected={Boolean(ghSyncConfig?.token?.trim())}
        onSuccess={(username) => {
          setAuthSession({ username, loggedInAt: new Date().toISOString() });
          setAppViewMode('dashboard');
          showToast(`Selamat datang, ${username}!`);
        }}
      />
    );
  }

  return (
    <div className={`relative min-h-screen w-full font-sans antialiased transition-colors duration-300 ${th.canvas}`}>
      {/* Ambient Aurora Mesh Backdrop (Dark Mode only; Light Mode stays clean solid white/slate) */}
      {darkMode && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 -top-24 h-[460px] w-[460px] rounded-full bg-sky-600/[0.13] blur-[110px]" />
          <div className="absolute right-[-80px] top-[12%] h-[420px] w-[420px] rounded-full bg-emerald-500/[0.09] blur-[120px]" />
          <div className="absolute bottom-[-120px] left-[32%] h-[480px] w-[480px] rounded-full bg-indigo-500/[0.12] blur-[130px]" />
          <div className="absolute bottom-[10%] right-[20%] h-[320px] w-[320px] rounded-full bg-pink-500/[0.07] blur-[110px]" />
        </div>
      )}

      {/* Pink Sparkle Cursor Canvas Overlay */}
      <PinkSparkleCursor enabled={db.ui?.sparkleCursor !== false} />

      {/* =========================================================
          FIGMA / ADOBE STYLE NATIVE APP SPLASH SCREEN
         ========================================================= */}
      {launchingSplash && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-8 text-center text-white shadow-[0_32px_80px_rgba(0,0,0,0.75)]">
            <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-[22px] border border-white/25 bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 p-1 shadow-[0_16px_40px_rgba(59,130,246,0.5)]">
              {db.brand?.logoUrl && !logoImgError ? (
                <img src={db.brand.logoUrl} alt="EnzioKids Splash" className="h-full w-full rounded-[18px] object-cover" />
              ) : (
                <span className="text-2xl font-black">RX</span>
              )}
            </div>
            <h2 className="mt-4 text-lg font-extrabold tracking-tight">EnzioKids Admin Studio</h2>
            <p className="mt-1 text-xs text-slate-400">Membuka jendela aplikasi mandiri (Standalone Mode)...</p>
            <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${splashProgress}%` }}
              />
            </div>
            <div className="mt-2 font-mono text-[10px] text-slate-400">
              v6.3.3 • Native Window Engine • {splashProgress}%
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          DESKTOP LAUNCHER VIEW WITH CLICKABLE APP ICON
         ========================================================= */}
      {appViewMode === 'desktop' && (
        <div className="relative z-10 flex min-h-screen w-full flex-col justify-between p-5 sm:p-8">
          {/* Desktop Top Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className={`inline-flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold ${th.card}`}>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>EnzioKids OS Launcher</span>
              <span className={th.muted}>•</span>
              <span className={`font-mono text-[11px] ${th.muted}`}>v6.3.3 Studio</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadFullZipPackage}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${th.btnPrimary}`}
              >
                <FileArchive className="h-3.5 w-3.5" />
                Download Folder Lengkap (.zip)
              </button>
              <button
                type="button"
                onClick={handleLaunchDesktopApp}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${th.btnSoft}`}
              >
                <AppWindow className="h-3.5 w-3.5 text-sky-500" />
                Buka App Window
              </button>
            </div>
          </div>

          {/* Center Interactive Desktop App Icons */}
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center py-10 text-center">
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-[11px] font-bold text-sky-500">
              <Sparkles className="h-3.5 w-3.5" />
              STANDALONE DESKTOP APP (SEPERTI FIGMA / ADOBE)
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              EnzioKids Admin — Enzio Kids
            </h1>
            <p className={`mt-2 max-w-lg text-xs sm:text-sm ${th.muted}`}>
              Download folder lengkap <strong>(.zip)</strong> berisi <strong>Electron App + Installer Windows &amp; macOS</strong> agar muncul App Icon di Desktop/Applications dan terbuka sebagai jendela aplikasi mandiri tanpa browser.
            </p>

            {/* App Icons Grid */}
            <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-5 sm:grid-cols-3">
              {/* KARTU 1: SETUP WIZARD */}
              <button
                type="button"
                onClick={handleOpenInstaller}
                className="group flex flex-col items-center rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-center transition duration-200 hover:-translate-y-1 hover:bg-white/10 focus:outline-none"
              >
                <div className="relative">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-[26px] border border-white/30 bg-slate-900 p-1 shadow-lg transition duration-200 group-hover:scale-105">
                    {!logoImgError ? (
                      <img
                        src={db.brand?.logoUrl || './assets/icon.png'}
                        alt="EnzioKids Admin Icon"
                        onError={() => setLogoImgError(true)}
                        className="h-full w-full rounded-[22px] object-cover"
                      />
                    ) : (
                      <span className="text-xl font-black text-white">EK</span>
                    )}
                  </div>
                  <span className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl border-2 border-slate-900 bg-sky-500 text-white shadow">
                    <HardDrive className="h-4 w-4" />
                  </span>
                </div>
                <span className="mt-3.5 w-full truncate text-xs font-extrabold">
                  Setup EnzioKids Admin
                </span>
                <span className="mt-1 text-[11px] text-slate-400">
                  Pilih target macOS / Windows
                </span>
              </button>

              {/* KARTU 2: PAKET FOLDER ZIP */}
              <button
                type="button"
                onClick={handleDownloadFullZipPackage}
                className="group flex flex-col items-center rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-center transition duration-200 hover:-translate-y-1 hover:bg-white/10 focus:outline-none"
              >
                <div className="relative">
                  <div className="flex h-24 w-24 items-center justify-center rounded-[26px] border border-amber-400/30 bg-gradient-to-br from-amber-500/90 to-orange-600/90 text-white shadow-lg transition duration-200 group-hover:scale-105">
                    <FileArchive className="h-10 w-10" />
                  </div>
                  <span className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl border-2 border-slate-900 bg-slate-800 font-mono text-[10px] font-black text-amber-400 shadow">
                    ZIP
                  </span>
                </div>
                <span className="mt-3.5 w-full truncate text-xs font-extrabold">
                  Paket Source &amp; Build
                </span>
                <span className="mt-1 text-[11px] text-slate-400">
                  Unduh folder proyek (.zip)
                </span>
              </button>

              {/* KARTU 3: BUKA APLIKASI */}
              <button
                type="button"
                onClick={handleLaunchDesktopApp}
                className="group flex flex-col items-center rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-center transition duration-200 hover:-translate-y-1 hover:bg-white/10 focus:outline-none"
              >
                <div className="relative">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-[26px] border border-emerald-400/40 bg-slate-900 p-1 shadow-lg transition duration-200 group-hover:scale-105">
                    {!logoImgError ? (
                      <img
                        src={db.brand?.logoUrl || './assets/icon.png'}
                        alt="EnzioKids Admin"
                        onError={() => setLogoImgError(true)}
                        className="h-full w-full rounded-[22px] object-cover"
                      />
                    ) : (
                      <span className="text-xl font-black text-white">EK</span>
                    )}
                  </div>
                  <span className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl border-2 border-slate-900 bg-emerald-500 text-white shadow">
                    <AppWindow className="h-4 w-4" />
                  </span>
                </div>
                <span className="mt-3.5 w-full truncate text-xs font-extrabold">
                  Buka EnzioKids Admin
                </span>
                <span className="mt-1 text-[11px] text-emerald-400">
                  {isInstalled ? 'Terinstal • Masuk Dashboard' : 'Masuk ke Dashboard'}
                </span>
              </button>
            </div>

            {isInstalled && installedPathSaved && (
              <div className={`mt-6 inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-[11px] ${th.card}`}>
                <HardDrive className="h-3.5 w-3.5 text-emerald-500" />
                <span className={th.muted}>Lokasi terinstal:</span>
                <span className="font-mono font-bold">{installedPathSaved}</span>
              </div>
            )}
          </div>

          {/* Desktop Bottom Dock Hint */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className={th.muted}>
              Tips: Klik <strong>EnzioKids_Admin_Desktop.zip</strong> untuk mengunduh folder lengkap + installer Windows &amp; macOS.
            </span>
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold transition ${th.btnSoft}`}
            >
              {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-slate-600" />}
              <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          </div>
        </div>
      )}

      <div className={`relative z-10 min-h-screen w-full ${appViewMode === 'dashboard' ? 'flex flex-col' : 'hidden'}`}>
        {/* WEB & DESKTOP TOP BAR */}
        <div
          style={{ WebkitAppRegion: 'drag' }}
          className={`sticky top-0 z-40 flex h-11 w-full items-center justify-between border-b px-4 text-[11px] select-none ${
            darkMode ? 'backdrop-blur-2xl' : ''
          } ${
            typeof window !== 'undefined' && window.enziokidsNative?.platform === 'darwin' ? 'pl-24' : 'pl-4'
          } ${th.topbar}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-bold tracking-tight truncate">
              <AppWindow className={`h-3.5 w-3.5 shrink-0 ${darkMode ? 'text-sky-400' : 'text-blue-600'}`} />
              <span>EnzioKids Admin</span>
              <span className={`hidden font-normal sm:inline truncate ${th.muted}`}>— {currentChannel.name}</span>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
            {(() => {
              const usingFb = Boolean(fbSyncConfig?.databaseUrl?.trim());
              const activeState = usingFb ? fbSyncState : ghSyncState;
              const label =
                activeState.status === 'syncing'
                  ? usingFb
                    ? 'Sync Firebase...'
                    : 'Sync GitHub...'
                  : activeState.status === 'synced'
                  ? usingFb
                    ? 'Firebase Live ✓'
                    : 'GitHub Tersinkron ✓'
                  : activeState.status === 'error'
                  ? 'Sync Gagal'
                  : 'Cloud Sync (Firebase)';

              return (
                <button
                  type="button"
                  onClick={() => setGhSyncOpen(true)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition ${
                    activeState.status === 'synced'
                      ? darkMode
                        ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : activeState.status === 'syncing'
                      ? darkMode
                        ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
                        : 'border-amber-300 bg-amber-50 text-amber-800'
                      : activeState.status === 'error'
                      ? darkMode
                        ? 'border-rose-500/35 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25'
                        : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                      : darkMode
                      ? 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:border-amber-400'
                      : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  }`}
                  title="Atur Cloud Auto-Sync via Firebase Google (Live) atau GitHub Private"
                >
                  {activeState.status === 'syncing' ? (
                    <RefreshCw className="h-3 w-3 animate-spin" />
                  ) : (
                    <Cloud className="h-3 w-3" />
                  )}
                  <span>{label}</span>
                </button>
              );
            })()}
            <span
              className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold sm:inline-flex ${
                darkMode
                  ? 'border-slate-700/60 bg-slate-800/60 text-slate-200'
                  : 'border-slate-300 bg-slate-100 text-slate-800'
              }`}
            >
              <User className={`h-3 w-3 ${darkMode ? 'text-sky-400' : 'text-blue-600'}`} />
              {authSession?.username || 'admin'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition ${
                darkMode
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                  : 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
              title="Keluar dari akun"
            >
              <LogOut className="h-3 w-3" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 w-full">
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
        )}

        {/* COLLAPSIBLE LEFT SIDEBAR */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex flex-col justify-between border-r transition-all duration-200 lg:sticky lg:top-11 lg:h-[calc(100vh-2.75rem)] ${
            darkMode ? 'backdrop-blur-2xl' : ''
          } ${
            th.sidebar
          } ${sidebarCollapsed ? 'w-[72px] px-2.5' : 'w-[260px] px-3.5'} ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } py-4`}
        >
          <div className="flex flex-col overflow-y-auto overflow-x-hidden">
            {/* Brand Header */}
            <div className={`mb-4 flex items-center ${sidebarCollapsed ? 'flex-col gap-2.5' : 'justify-between px-1.5'}`}>
              <button
                type="button"
                onClick={() => setActivePage('settings')}
                className="flex min-w-0 items-center gap-2.5 text-left"
                title="Klik untuk atur Brand Logo di Pengaturan"
              >
                {db.brand?.logoUrl && !logoImgError ? (
                  <img
                    src={db.brand.logoUrl}
                    alt="Brand Logo"
                    onError={() => setLogoImgError(true)}
                    className={`h-9 w-9 shrink-0 rounded-xl border object-cover shadow-sm ${
                      darkMode ? 'border-white/20' : 'border-slate-200'
                    }`}
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-xs font-black text-white shadow-sm">
                    {(db.brand?.name || 'EK').slice(0, 2).toUpperCase()}
                  </div>
                )}
                {!sidebarCollapsed && (
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold tracking-tight">{db.brand?.name || 'EnzioKids'}</div>
                    <div className={`truncate text-[10px] font-medium ${th.muted}`}>
                      {db.brand?.subtitle || 'Web Cloud'}
                    </div>
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSidebarCollapsed((v) => !v)}
                className={`hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition lg:inline-flex ${th.btnSoft}`}
                title={sidebarCollapsed ? 'Perluas Sidebar' : 'Kecilkan Sidebar'}
              >
                {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              </button>
            </div>

            {/* Grouped Workflow Navigation */}
            <nav className="space-y-3">
              {['RINGKASAN', '1. OPERASIONAL HARIAN', '2. MODAL & BIAYA', '3. SISTEM'].map((groupName) => {
                const groupItems = navItems.filter((it) => (it.group || 'RINGKASAN') === groupName);
                if (groupItems.length === 0) return null;
                return (
                  <div key={groupName}>
                    {!sidebarCollapsed && (
                      <div className={`mb-1 px-2 text-[10px] font-extrabold tracking-wider ${darkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                        {groupName}
                      </div>
                    )}
                    <div className="space-y-0.5">
                      {groupItems.map((item) => {
                        const Icon = item.icon;
                        const active = activePage === item.id;
                        const badgeCls =
                          item.badgeTone === 'rose'
                            ? 'bg-rose-600 text-white'
                            : item.badgeTone === 'amber'
                            ? darkMode
                              ? 'bg-amber-500/20 text-amber-400'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                            : darkMode
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-slate-200 text-slate-800';

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setActivePage(item.id);
                              setMobileMenuOpen(false);
                            }}
                            title={sidebarCollapsed ? item.label : undefined}
                            className={`group relative flex w-full items-center rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                              sidebarCollapsed ? 'justify-center' : 'justify-between gap-2.5'
                            } ${
                              active
                                ? darkMode
                                  ? 'border border-sky-500/30 bg-sky-500/15 text-sky-300 font-bold'
                                  : 'border border-blue-200 bg-blue-50 text-blue-700 font-bold'
                                : darkMode
                                ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Icon className="h-4 w-4 shrink-0" />
                              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                            </span>
                            {!sidebarCollapsed && item.badge !== undefined && (
                              <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${badgeCls}`}>
                                {item.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>

            {/* Sales Channels Switcher */}
            {!sidebarCollapsed && (
              <div className={`mb-1.5 mt-5 px-2 text-[10px] font-extrabold tracking-wider ${darkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                PILIH TOKO / CHANNEL
              </div>
            )}
            <div className="mt-1 space-y-1">
              {Object.values(db.channels).map((c) => {
                const active = activeChannel === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleChannelSwitch(c.id)}
                    title={sidebarCollapsed ? `${c.name} (${c.adminPct}%)` : undefined}
                    className={`flex w-full items-center rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                      sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
                    } ${
                      active
                        ? darkMode
                          ? 'bg-gradient-to-r from-sky-500/25 to-indigo-500/25 text-white ring-1 ring-sky-400/40 font-bold'
                          : 'bg-slate-900 text-white font-bold shadow-sm'
                        : darkMode
                        ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {renderChannelBadgeIcon(c, 'sm')}
                      {!sidebarCollapsed && <span className="truncate">{c.short}</span>}
                    </span>
                    {!sidebarCollapsed && (
                      <span className="font-mono text-[10px] opacity-75 tabular-nums">{c.adminPct}%</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Storage Status Pill */}
          <div className="mt-4 pt-3 border-t border-slate-500/15">
            <button
              type="button"
              onClick={() =>
                autoSaveStatus === 'needs_permission'
                  ? handleReconnectLocalDbPermission()
                  : handleLinkLocalDbFile('save')
              }
              className={`flex w-full items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                sidebarCollapsed ? 'justify-center' : ''
              } ${th.subCard}`}
              title={
                autoSaveStatus === 'file_synced'
                  ? `Auto-save aktif ke ${localDbFileName}`
                  : 'Klik untuk hubungkan file database lokal (auto-save)'
              }
            >
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  autoSaveStatus === 'file_synced'
                    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                    : autoSaveStatus === 'needs_permission'
                    ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.7)]'
                    : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.6)]'
                }`}
              />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-bold">
                    {autoSaveStatus === 'saving'
                      ? 'Menyimpan...'
                      : autoSaveStatus === 'file_synced'
                      ? `Auto-DB ${lastSavedTime}`
                      : autoSaveStatus === 'needs_permission'
                      ? 'Izin File DB Lokal'
                      : `Tersimpan ${lastSavedTime}`}
                  </div>
                  <div className={`truncate text-[10px] ${th.muted}`}>
                    {autoSaveStatus === 'file_synced'
                      ? localDbFileName
                      : autoSaveStatus === 'needs_permission'
                      ? 'Klik untuk aktifkan'
                      : 'Klik link file lokal'}
                  </div>
                </div>
              )}
            </button>
          </div>
        </aside>

        {/* WORKSPACE COLUMN */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* STICKY WORKSPACE HEADER */}
          <header
            className={`sticky top-11 z-30 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 ${
              darkMode ? 'backdrop-blur-2xl' : ''
            } ${th.topbar}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() =>
                  autoSaveStatus === 'needs_permission'
                    ? handleReconnectLocalDbPermission()
                    : handleLinkLocalDbFile('save')
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  autoSaveStatus === 'file_synced'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : autoSaveStatus === 'needs_permission'
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    : th.btnSoft
                }`}
                title="Auto Database Save ke File Lokal (.json)"
              >
                <Save className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">
                  {autoSaveStatus === 'saving'
                    ? 'Saving...'
                    : autoSaveStatus === 'file_synced'
                    ? 'Auto-DB ON'
                    : autoSaveStatus === 'needs_permission'
                    ? 'Aktifkan DB'
                    : 'Auto-DB File'}
                </span>
              </button>

              <button
                onClick={() => setDarkMode((v) => !v)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition ${th.btnSoft}`}
                title="Ganti Tema Light / Dark"
              >
                {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
              </button>

              <button
                onClick={() => csvInputRef.current?.click()}
                disabled={excelLoading}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${th.btnPrimary}`}
              >
                <Upload className="h-3.5 w-3.5" />
                {excelLoading ? 'Membaca Excel...' : 'Upload Excel / CSV'}
              </button>
            </div>
          </header>

          {/* ALERTS */}
          <div className="space-y-2.5 px-4 pt-4 sm:px-6">
            {data.zeroCount > 0 && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
                  darkMode
                    ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                    : 'border-amber-300 bg-amber-50 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                  <div>
                    <div className="font-bold">
                      {data.zeroCount} transaksi di {currentChannel.short} masih memiliki Modal HPP Rp 0
                    </div>
                    <div className="opacity-80">Isi modal HPP khusus channel ini agar margin bersih akurat.</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleAutoFillHpp}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 font-bold text-white hover:bg-amber-600"
                  >
                    <Zap className="h-3.5 w-3.5" /> Auto-Isi Sejenis
                  </button>
                  <button
                    onClick={() => {
                      setFilterHppZero(true);
                      setActivePage('hpp');
                    }}
                    className={`rounded-xl border px-3 py-1.5 font-semibold ${th.btnSoft}`}
                  >
                    Isi HPP →
                  </button>
                </div>
              </div>
            )}

            {data.negMarginCount > 0 && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
                  darkMode
                    ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <div>
                    <div className="font-bold">
                      Peringatan: {data.negMarginCount} transaksi mengalami Margin Minus (Rugi -Rp {rp(Math.abs(data.negMarginLoss))})
                    </div>
                    <div className="opacity-80">
                      Harga jual belum menutup potongan admin ({data.totalPct.toFixed(1)}%), packing, dan HPP.
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setFilterOrderNeg(true);
                    setFilterOrderZero(false);
                    setActivePage('orders');
                  }}
                  className="rounded-xl bg-rose-500 px-3 py-1.5 font-bold text-white hover:bg-rose-600"
                >
                  Cek Transaksi Rugi →
                </button>
              </div>
            )}
          </div>

          {/* MAIN CONTENT */}
          <main className="flex-1 p-4 sm:p-6">{renderPageContent()}</main>
        </div>
        </div>
      </div>

      {/* PRODUCT SALES RECAP DETAIL POPUP MODAL */}
      {selectedProductModal && (
        <div
          onClick={() => setSelectedProductModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl ${th.card}`}
          >
            <div className="mb-3 flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                  REKAP PENJUALAN PRODUK
                </span>
                <h3 className="mt-2 text-sm font-extrabold leading-snug">{selectedProductModal.prod}</h3>
                <p className={`mt-0.5 text-xs ${th.muted}`}>Variasi: {selectedProductModal.vari}</p>
              </div>
              <button
                onClick={() => setSelectedProductModal(null)}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${th.btnSoft}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
              <div className={`rounded-xl border p-3 ${th.subCard}`}>
                <div className={`text-[10.5px] font-semibold ${th.muted}`}>Terjual (Qty)</div>
                <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">{rp(selectedProductModal.qty)} pcs</div>
              </div>
              <div className={`rounded-xl border p-3 ${th.subCard}`}>
                <div className={`text-[10.5px] font-semibold ${th.muted}`}>Harga / pcs</div>
                <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">Rp {rp(selectedProductModal.avgPrice)}</div>
              </div>
              <div className={`rounded-xl border p-3 ${th.subCard}`}>
                <div className={`text-[10.5px] font-semibold ${th.muted}`}>Total Omzet</div>
                <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">Rp {rp(selectedProductModal.rev)}</div>
              </div>
              <div className={`rounded-xl border p-3 ${th.subCard}`}>
                <div className={`text-[10.5px] font-semibold ${th.muted}`}>Admin + Packing</div>
                <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">
                  Rp {rp(selectedProductModal.admin + selectedProductModal.pack)}
                </div>
              </div>
              <div className={`rounded-xl border p-3 ${th.subCard}`}>
                <div className={`text-[10.5px] font-semibold ${th.muted}`}>Total Modal HPP</div>
                <div className="mt-1 font-mono text-sm font-extrabold tabular-nums">Rp {rp(selectedProductModal.totalHpp)}</div>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <div className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">Net Margin</div>
                <div className="mt-1 font-mono text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatRpSigned(selectedProductModal.profit)} ({selectedProductModal.marginPct.toFixed(1)}%)
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setHppSearch(selectedProductModal.prod);
                  setFilterHppZero(false);
                  setFilterPriceZero(false);
                  setSelectedCategoryId('all');
                  setSelectedProductModal(null);
                  setActivePage('hpp');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${th.btnPrimary}`}
              >
                <Tag className="h-3.5 w-3.5" />
                Edit Harga Jual &amp; HPP di Master
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GIVEAWAY VOUCHER CARD POPUP MODAL */}
      {selectedGiveawayCard && (
        <div
          onClick={() => setSelectedGiveawayCard(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-pink-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-6 text-white shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-500/20 text-pink-400">
                  <Gift className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-pink-400">OFFICIAL GIVEAWAY VOUCHER</div>
                  <div className="text-sm font-extrabold">{db.brand?.name || 'Enzio Kids'}</div>
                </div>
              </div>
              <button
                onClick={() => setSelectedGiveawayCard(null)}
                className="rounded-lg bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-5 rounded-xl border border-white/10 bg-white/5 p-4 text-center">
              <div className="text-xs text-slate-300">{selectedGiveawayCard.campaign}</div>
              <div className="mt-1 font-mono text-3xl font-extrabold text-emerald-400 tabular-nums">
                Rp {rp(selectedGiveawayCard.amount)}
              </div>
              <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-dashed border-pink-400/50 bg-pink-500/10 px-3 py-1.5 font-mono text-sm font-bold tracking-wider text-pink-200">
                <span>{selectedGiveawayCard.voucherCode}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(selectedGiveawayCard.voucherCode || '');
                    showToast(`Kode ${selectedGiveawayCard.voucherCode} disalin!`);
                  }}
                  className="text-pink-300 hover:text-white"
                  title="Salin Kode"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Pemenang</span>
                <span className="font-bold text-white">{selectedGiveawayCard.recipientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Akun IG / Sosmed</span>
                <span className="font-bold text-pink-400">{selectedGiveawayCard.igHandle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tanggal</span>
                <span className="font-mono">{selectedGiveawayCard.date}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF DOCUMENT PREVIEW & PRINT MODAL */}
      {pdfPreview && (
        <div
          onClick={() => setPdfPreview(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${th.card}`}
          >
            {/* Modal Action Bar */}
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${th.topbar}`}>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-500" />
                <div>
                  <div className="text-sm font-extrabold">Pratinjau Dokumen PDF</div>
                  <div className={`text-[11px] ${th.muted}`}>
                    Header dapat di-custom kapan saja melalui menu Settings
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPdfPreview(null);
                    setActivePage('settings');
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${th.btnSoft}`}
                >
                  Custom Header PDF
                </button>
                <button
                  type="button"
                  onClick={() => printDocumentAsPdf(pdfPreview)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold ${th.btnPrimary}`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak / Simpan PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPdfPreview(null)}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${th.btnSoft}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* White Paper A4 Visual Preview */}
            <div className="flex-1 overflow-y-auto bg-slate-200/80 p-4 sm:p-6 dark:bg-slate-950/90">
              <div className="mx-auto max-w-4xl rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-lg sm:p-8">
                {/* Custom PDF Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                  <div className="flex items-center gap-3.5">
                    {pdfCfg.showLogo && (pdfPreview.logoUrl || db.brand?.logoUrl) && (
                      <img
                        src={pdfPreview.logoUrl || db.brand?.logoUrl}
                        alt="PDF Logo"
                        className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
                      />
                    )}
                    <div>
                      <h2 className="text-lg font-extrabold tracking-tight text-slate-900">{pdfCfg.headerTitle}</h2>
                      <div className="text-xs font-medium text-slate-600">{pdfCfg.headerSubtitle}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{pdfCfg.headerAddress}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
                      {pdfPreview.reportTitle}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600">
                      Channel: <strong className="text-slate-900">{pdfPreview.channelLabel}</strong>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Dicetak: <strong className="text-slate-900">{pdfPreview.printedAt}</strong>
                    </div>
                  </div>
                </div>

                {/* Body Content */}
                {pdfPreview.type === 'orders' ? (
                  <div className="mt-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-slate-500">Filter Status</div>
                        <div className="mt-0.5 text-xs font-extrabold text-slate-900">{pdfPreview.statusLabel}</div>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-slate-500">Total Pesanan</div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-900">{rp(pdfPreview.orderCount)} Paket</div>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-slate-500">Total Item</div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-900">{rp(pdfPreview.totalQty)} Pcs</div>
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-emerald-700">Total Omzet</div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold text-emerald-700">Rp {rp(pdfPreview.totalRev)}</div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-[11px]">
                        <thead>
                          <tr className="border-b-2 border-slate-300 bg-slate-100 text-slate-700">
                            <th className="px-2 py-2 text-center">No</th>
                            <th className="px-2 py-2">Tanggal</th>
                            <th className="px-2 py-2">Order ID</th>
                            <th className="px-2 py-2 text-center">Status</th>
                            <th className="px-2 py-2">Produk &amp; Variasi</th>
                            <th className="px-2 py-2">Daerah &amp; Kurir</th>
                            <th className="px-2 py-2 text-right">Qty</th>
                            <th className="px-2 py-2 text-right">Total</th>
                            <th className="px-2 py-2 text-center">Cek</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pdfPreview.rows.length === 0 ? (
                            <tr>
                              <td colSpan={9} className="py-6 text-center text-slate-500">
                                Tidak ada pesanan untuk dicetak.
                              </td>
                            </tr>
                          ) : (
                            pdfPreview.rows.map((r, i) => (
                              <tr key={`${r.orderId}-${i}`} className="border-b border-slate-200">
                                <td className="px-2 py-2 text-center font-mono">{i + 1}</td>
                                <td className="px-2 py-2 font-mono whitespace-nowrap">{r.reportDate}</td>
                                <td className="px-2 py-2 font-mono font-bold whitespace-nowrap">{r.orderId}</td>
                                <td className="px-2 py-2 text-center">
                                  <span
                                    className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      r.shipCat === 'need_ship'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {r.status}
                                  </span>
                                </td>
                                <td className="px-2 py-2">
                                  <div className="font-semibold text-slate-900">{r.prod}</div>
                                  <div className="text-[10px] text-slate-500">{r.vari}</div>
                                </td>
                                <td className="px-2 py-2 text-[10.5px] text-slate-600">
                                  {[r.city || r.province, r.courier].filter(Boolean).join(' • ') || '-'}
                                </td>
                                <td className="px-2 py-2 text-right font-mono font-bold">{rp(r.qty)}</td>
                                <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(r.rev)}</td>
                                <td className="px-2 py-2 text-center">
                                  <span className="inline-block h-3.5 w-3.5 rounded-xs border border-slate-400" />
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-slate-500">Total Pesanan</div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-900">
                          {rp(pdfPreview.grandTotals.orders)} Pkt ({rp(pdfPreview.grandTotals.qty)} pcs)
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-slate-500">Total Omzet</div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-900">
                          Rp {rp(pdfPreview.grandTotals.rev)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-slate-500">Total Biaya &amp; HPP</div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-900">
                          Rp {rp(pdfPreview.grandTotals.admin + pdfPreview.grandTotals.pack + pdfPreview.grandTotals.ads + pdfPreview.grandTotals.hpp)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-emerald-700">Total Margin Bersih</div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold text-emerald-700">
                          {formatRpSigned(pdfPreview.grandTotals.profit)}
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-[11px]">
                        <thead>
                          <tr className="border-b-2 border-slate-300 bg-slate-100 text-slate-700">
                            <th className="px-2 py-2">Sales Channel</th>
                            <th className="px-2 py-2 text-right">Admin%</th>
                            <th className="px-2 py-2 text-right">Ord</th>
                            <th className="px-2 py-2 text-right">Qty</th>
                            <th className="px-2 py-2 text-right">Omzet</th>
                            <th className="px-2 py-2 text-right">Admin</th>
                            <th className="px-2 py-2 text-right">Pack</th>
                            <th className="px-2 py-2 text-right">Ads &amp; Vch</th>
                            <th className="px-2 py-2 text-right">HPP</th>
                            <th className="px-2 py-2 text-right">Margin Bersih</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pdfPreview.recapStats.map((st) => (
                            <tr key={st.ch.id} className="border-b border-slate-200">
                              <td className="px-2 py-2 font-bold text-slate-900">{st.ch.name}</td>
                              <td className="px-2 py-2 text-right font-mono">{st.totalPct.toFixed(1)}%</td>
                              <td className="px-2 py-2 text-right font-mono">{rp(st.uniqueOrderCount)}</td>
                              <td className="px-2 py-2 text-right font-mono">{rp(st.qtyTotal)}</td>
                              <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(st.rev)}</td>
                              <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(st.admin)}</td>
                              <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(st.pack)}</td>
                              <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(st.ads)}</td>
                              <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(st.hpp)}</td>
                              <td
                                className={`px-2 py-2 text-right font-mono font-bold whitespace-nowrap ${
                                  st.profit < 0 ? 'text-rose-600' : 'text-emerald-700'
                                }`}
                              >
                                {formatRpSigned(st.profit)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t-2 border-slate-900 bg-slate-50 font-extrabold">
                            <td colSpan={2} className="px-2 py-2">TOTAL KESELURUHAN</td>
                            <td className="px-2 py-2 text-right font-mono">{rp(pdfPreview.grandTotals.orders)}</td>
                            <td className="px-2 py-2 text-right font-mono">{rp(pdfPreview.grandTotals.qty)}</td>
                            <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(pdfPreview.grandTotals.rev)}</td>
                            <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(pdfPreview.grandTotals.admin)}</td>
                            <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(pdfPreview.grandTotals.pack)}</td>
                            <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(pdfPreview.grandTotals.ads)}</td>
                            <td className="px-2 py-2 text-right font-mono whitespace-nowrap">Rp {rp(pdfPreview.grandTotals.hpp)}</td>
                            <td className="px-2 py-2 text-right font-mono whitespace-nowrap">{formatRpSigned(pdfPreview.grandTotals.profit)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {/* Custom PDF Footer */}
                <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-dashed border-slate-300 pt-3 text-[10px] text-slate-500">
                  <span>{pdfCfg.footerNote}</span>
                  <span>Dicetak pada {pdfPreview.printedAt}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATIONS */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/95 px-4 py-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md"
          >
            <CheckCircle2 className={`h-4 w-4 ${t.type === 'warn' ? 'text-amber-400' : 'text-emerald-400'}`} />
            <span>{t.msg}</span>
          </div>
        ))}
      </div>

      {/* =========================================================
          APP INSTALLER WIZARD MODAL (CUSTOM INSTALL LOCATION)
         ========================================================= */}
      {installerOpen && (
        <div
          onClick={() => {
            if (installStep !== 4) setInstallerOpen(false);
          }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl overflow-hidden rounded-3xl border shadow-2xl ${th.card}`}
          >
            {/* Native Window Titlebar */}
            <div className={`flex items-center justify-between border-b px-5 py-3.5 ${th.topbar}`}>
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-rose-500" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-500" />
                </div>
                <span className="ml-2 text-xs font-extrabold tracking-tight">
                  Setup — EnzioKids Admin
                </span>
              </div>
              {installStep !== 4 && (
                <button
                  type="button"
                  onClick={() => setInstallerOpen(false)}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${th.btnSoft}`}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Step Indicator Bar */}
            <div className={`flex items-center justify-between border-b px-6 py-2.5 text-[11px] font-semibold ${th.subCard}`}>
              {[
                { n: 1, label: 'Selamat Datang' },
                { n: 2, label: 'Lisensi' },
                { n: 3, label: 'Lokasi Instalasi' },
                { n: 4, label: 'Memasang' },
                { n: 5, label: 'Selesai' }
              ].map((st) => (
                <div
                  key={st.n}
                  className={`flex items-center gap-1.5 ${
                    installStep === st.n
                      ? 'font-extrabold text-sky-500'
                      : installStep > st.n
                      ? 'text-emerald-500'
                      : th.muted
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                      installStep === st.n
                        ? 'bg-sky-500 text-white'
                        : installStep > st.n
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-500/20'
                    }`}
                  >
                    {installStep > st.n ? '✓' : st.n}
                  </span>
                  <span className="hidden sm:inline">{st.label}</span>
                </div>
              ))}
            </div>

            {/* Wizard Body */}
            <div className="min-h-[310px] p-6">
              {installStep === 1 && (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-12">
                  <div className="flex flex-col items-center justify-center sm:col-span-4">
                    <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border border-white/30 bg-gradient-to-br from-sky-500 to-indigo-600 p-1.5 shadow-xl">
                      {!logoImgError ? (
                        <img src={db.brand?.logoUrl || './assets/icon.png'} alt="Logo EnzioKids Admin" onError={() => setLogoImgError(true)} className="h-full w-full rounded-[20px] object-cover" />
                      ) : (
                        <span className="text-2xl font-black text-white">EK</span>
                      )}
                    </div>
                    <span className="mt-3 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                      Versi 6.3.3 Terbaru
                    </span>
                  </div>
                  <div className="space-y-3 sm:col-span-8">
                    <h2 className="text-lg font-extrabold">Selamat Datang di Installer EnzioKids Admin</h2>
                    <p className={`text-xs leading-relaxed ${th.muted}`}>
                      Wizard ini akan memasang <strong>EnzioKids Admin (adminenziokids)</strong> ke komputer Anda, termasuk modul Profit Multi-Channel, Upload Excel (.xlsx/.xls), Pricing Calculator, dan Cetak PDF.
                    </p>
                    <div className={`space-y-2 rounded-2xl border p-3.5 text-xs ${th.subCard}`}>
                      <div className="flex items-center justify-between">
                        <span className={th.muted}>Target Sistem Operasi</span>
                        <div className="inline-flex rounded-lg border border-slate-500/20 p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleSwitchInstallOs('windows')}
                            className={`rounded-md px-2.5 py-0.5 font-bold ${
                              installOs === 'windows' ? 'bg-sky-500 text-white' : th.muted
                            }`}
                          >
                            Windows
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSwitchInstallOs('macos')}
                            className={`rounded-md px-2.5 py-0.5 font-bold ${
                              installOs === 'macos' ? 'bg-sky-500 text-white' : th.muted
                            }`}
                          >
                            macOS
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className={th.muted}>Ruang Disk Dibutuhkan</span>
                        <span className="font-mono font-bold">48.2 MB</span>
                      </div>
                      <div className="flex justify-between">
                        <span className={th.muted}>Status Verifikasi</span>
                        <span className="font-semibold text-emerald-500">Aman &amp; Terverifikasi</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {installStep === 2 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-extrabold">Perjanjian Lisensi Pengguna</h3>
                    <p className={`text-xs ${th.muted}`}>Harap baca informasi singkat sebelum melanjutkan instalasi.</p>
                  </div>
                  <div className={`h-40 overflow-y-auto rounded-2xl border p-4 font-mono text-[11px] leading-relaxed ${th.subCard}`}>
                    <p className="font-bold">REXORA LEDGER STUDIO — END USER LICENSE AGREEMENT (v6.3)</p>
                    <p className="mt-2">
                      1. Aplikasi ini dirancang untuk pengelolaan keuangan, HPP, iklan, voucher giveaway, dan laporan PDF multi-channel Shopee &amp; TikTok.
                    </p>
                    <p className="mt-1.5">
                      2. Seluruh data transaksi, pengaturan tarif, dan modal HPP disimpan secara lokal di perangkat Anda untuk menjaga privasi bisnis.
                    </p>
                    <p className="mt-1.5">
                      3. Anda bebas memilih folder instalasi custom di drive mana pun (C:, D:, atau direktori khusus).
                    </p>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={installOptions.agreeLicense}
                      onChange={(e) => setInstallOptions((o) => ({ ...o, agreeLicense: e.target.checked }))}
                      className="h-4 w-4 rounded accent-sky-500"
                    />
                    <span>Saya menyetujui ketentuan lisensi di atas</span>
                  </label>
                </div>
              )}

              {installStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-extrabold">Pilih Lokasi Instalasi (Custom Folder)</h3>
                    <p className={`text-xs ${th.muted}`}>
                      Ketik lokasi folder secara manual, pilih preset drive, atau klik <strong>Browse...</strong> untuk memilih direktori tujuan.
                    </p>
                  </div>

                  {/* Custom Destination Path Input + Browse Button */}
                  <div>
                    <label className={`mb-1.5 block text-[11px] font-bold ${th.muted}`}>Folder Tujuan Instalasi</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <FolderOpen className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sky-500" />
                        <input
                          type="text"
                          value={installPath}
                          onChange={(e) => setInstallPath(e.target.value)}
                          placeholder="C:\Program Files\EnzioKids Admin Studio"
                          className={`w-full rounded-xl border py-2 pl-9 pr-3 font-mono text-xs font-semibold outline-none ${th.input}`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setFolderBrowserOpen(true)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${th.btnSoft}`}
                      >
                        <Folder className="h-4 w-4 text-amber-500" />
                        Browse...
                      </button>
                    </div>
                  </div>

                  {/* Quick Location Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[10.5px] font-semibold ${th.muted}`}>Lokasi Cepat:</span>
                    {(installOs === 'macos'
                      ? [
                          '/Applications/EnzioKids Admin.app',
                          '/Users/admin/Documents/EnzioKids Admin',
                          '/Users/admin/Desktop/EnzioKids Admin'
                        ]
                      : [
                          'C:\\Program Files\\EnzioKids Admin Studio',
                          'D:\\Aplikasi\\EnzioKids Admin',
                          'C:\\Users\\Admin\\Desktop\\EnzioKids Admin'
                        ]
                    ).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setInstallPath(preset)}
                        className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold transition ${
                          installPath === preset ? 'border-sky-500 bg-sky-500/15 text-sky-500' : th.btnSoft
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  {/* Disk Space & Extra Checkboxes */}
                  <div className={`grid grid-cols-1 gap-3 rounded-2xl border p-3.5 text-xs sm:grid-cols-2 ${th.subCard}`}>
                    <div className="space-y-2">
                      <label className="flex cursor-pointer items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={installOptions.desktopShortcut}
                          onChange={(e) => setInstallOptions((o) => ({ ...o, desktopShortcut: e.target.checked }))}
                          className="rounded accent-sky-500"
                        />
                        <span>Buat App Icon di Desktop</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={installOptions.startMenu}
                          onChange={(e) => setInstallOptions((o) => ({ ...o, startMenu: e.target.checked }))}
                          className="rounded accent-sky-500"
                        />
                        <span>Tambahkan ke Start Menu / Dock</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={installOptions.portableDb}
                          onChange={(e) => setInstallOptions((o) => ({ ...o, portableDb: e.target.checked }))}
                          className="rounded accent-sky-500"
                        />
                        <span>Simpan database lokal di folder ini</span>
                      </label>
                    </div>
                    <div className="flex flex-col justify-between rounded-xl border border-slate-500/15 bg-black/5 p-3 dark:bg-white/[0.03]">
                      <div className="flex items-center gap-2 font-bold">
                        <HardDrive className="h-4 w-4 text-sky-500" />
                        <span>Informasi Penyimpanan</span>
                      </div>
                      <div className="mt-2 space-y-1 text-[11px]">
                        <div className="flex justify-between">
                          <span className={th.muted}>Dibutuhkan:</span>
                          <span className="font-mono font-bold">48.2 MB</span>
                        </div>
                        <div className="flex justify-between">
                          <span className={th.muted}>Tersedia di Drive:</span>
                          <span className="font-mono font-bold text-emerald-500">124.6 GB</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {installStep === 4 && (
                <div className="space-y-4 py-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold">Sedang Memasang EnzioKids Admin...</h3>
                      <p className={`font-mono text-[11px] ${th.muted}`}>{installPath}</p>
                    </div>
                    <span className="font-mono text-xl font-extrabold text-sky-500 tabular-nums">{installProgress}%</span>
                  </div>

                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-500/20">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-500 transition-all duration-300"
                      style={{ width: `${installProgress}%` }}
                    />
                  </div>

                  <div className={`h-44 overflow-y-auto rounded-2xl border p-3.5 font-mono text-[11px] leading-relaxed ${th.subCard}`}>
                    {installLogs.map((line, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className="text-emerald-500">✓</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {installStep === 5 && (
                <div className="flex flex-col items-center py-2 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500 shadow-lg shadow-emerald-500/15">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-2.5 text-lg font-extrabold">Siap Dipasang di Perangkat Anda!</h3>
                  <p className={`mt-1 max-w-md text-xs ${th.muted}`}>
                    Lokasi tujuan custom sudah tersimpan ke dalam paket installer:
                  </p>
                  <div className={`mt-2 rounded-xl border px-3.5 py-1.5 font-mono text-[11px] font-bold text-sky-500 ${th.subCard}`}>
                    {installPath}
                  </div>

                  {/* Folder Tree Preview inside the Downloadable ZIP */}
                  <div className={`mt-3 w-full rounded-2xl border p-3 text-left font-mono text-[10.5px] ${th.subCard}`}>
                    <div className="mb-1.5 flex items-center justify-between font-sans text-[11px] font-bold">
                      <span className="flex items-center gap-1.5">
                        <FileArchive className="h-3.5 w-3.5 text-amber-500" />
                        Isi Folder: EnzioKids_Ledger_v6.3_Desktop_App.zip
                      </span>
                      <span className="text-emerald-500">12 File Lengkap</span>
                    </div>
                    <div className={`grid grid-cols-1 gap-0.5 sm:grid-cols-2 ${th.muted}`}>
                      <div>├─ electron/main.js (Native Window)</div>
                      <div>├─ INSTALL_WINDOWS.bat (App Icon Win)</div>
                      <div>├─ electron/preload.js</div>
                      <div>├─ INSTALL_MAC.command (.app Bundle)</div>
                      <div>├─ app/index.html &amp; splash.html</div>
                      <div>├─ BUILD_INSTALLER_EXE_DMG.bat (.exe)</div>
                      <div>├─ app/seed_db.json (Data Anda)</div>
                      <div>└─ BUILD_INSTALLER_MAC.command (.dmg)</div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadFullZipPackage}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${th.btnPrimary}`}
                    >
                      <FileArchive className="h-3.5 w-3.5" />
                      Download Folder Lengkap + Installer (.zip)
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadRealInstallerScript}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${th.btnSoft}`}
                    >
                      <Download className="h-3.5 w-3.5 text-emerald-500" />
                      Script Saja ({installOs === 'macos' ? '.command' : '.bat'})
                    </button>
                  </div>

                  <label className="mt-3.5 flex cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={installOptions.launchAfter}
                      onChange={(e) => setInstallOptions((o) => ({ ...o, launchAfter: e.target.checked }))}
                      className="rounded accent-emerald-500"
                    />
                    <span>Jalankan EnzioKids Admin Desktop App sekarang</span>
                  </label>
                </div>
              )}
            </div>

            {/* Wizard Footer Buttons */}
            <div className={`flex items-center justify-between border-t px-6 py-3.5 ${th.topbar}`}>
              <div className={`text-[11px] ${th.muted}`}>EnzioKids Setup Wizard v6.3</div>
              <div className="flex items-center gap-2">
                {installStep > 1 && installStep < 4 && (
                  <button
                    type="button"
                    onClick={() => setInstallStep((s) => s - 1)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${th.btnSoft}`}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Kembali
                  </button>
                )}

                {installStep === 1 && (
                  <button
                    type="button"
                    onClick={() => setInstallStep(2)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${th.btnPrimary}`}
                  >
                    Lanjut <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                {installStep === 2 && (
                  <button
                    type="button"
                    disabled={!installOptions.agreeLicense}
                    onClick={() => setInstallStep(3)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-40 ${th.btnPrimary}`}
                  >
                    Lanjut <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                {installStep === 3 && (
                  <button
                    type="button"
                    disabled={!installPath.trim()}
                    onClick={() => setInstallStep(4)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold transition disabled:opacity-40 ${th.btnPrimary}`}
                  >
                    <Download className="h-3.5 w-3.5" /> Install Sekarang
                  </button>
                )}

                {installStep === 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      setInstallerOpen(false);
                      if (installOptions.launchAfter) handleLaunchDesktopApp();
                      showToast(`EnzioKids Admin aktif (${installPath})`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-500/25 hover:from-emerald-400 hover:to-teal-400"
                  >
                    <Check className="h-4 w-4" /> Selesai {installOptions.launchAfter ? '& Buka Aplikasi' : ''}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          INTERACTIVE FOLDER BROWSER MODAL (BROWSE CUSTOM PATH)
         ========================================================= */}
      {folderBrowserOpen && (
        <div
          onClick={() => setFolderBrowserOpen(false)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl ${th.card}`}
          >
            <div className={`flex items-center justify-between border-b px-4 py-3 ${th.topbar}`}>
              <div className="flex items-center gap-2 text-xs font-extrabold">
                <FolderOpen className="h-4 w-4 text-amber-500" />
                <span>Pilih Folder Tujuan Instalasi</span>
              </div>
              <button
                type="button"
                onClick={() => setFolderBrowserOpen(false)}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${th.btnSoft}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className={`max-h-52 space-y-1 overflow-y-auto rounded-xl border p-2 ${th.subCard}`}>
                {customFolders.map((folder) => {
                  const selected = browserSelectedPath === folder;
                  return (
                    <button
                      key={folder}
                      type="button"
                      onClick={() => setBrowserSelectedPath(folder)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-mono text-xs transition ${
                        selected
                          ? 'bg-sky-500/20 font-bold text-sky-500 ring-1 ring-sky-500/40'
                          : 'hover:bg-white/10'
                      }`}
                    >
                      <Folder className={`h-4 w-4 shrink-0 ${selected ? 'text-sky-500' : 'text-amber-500'}`} />
                      <span className="truncate">{folder}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Buat folder baru di dalam folder terpilih..."
                  className={`flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none ${th.input}`}
                />
                <button
                  type="button"
                  onClick={handleCreateCustomFolder}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${th.btnSoft}`}
                >
                  <FolderPlus className="h-3.5 w-3.5 text-emerald-500" /> Buat
                </button>
              </div>
            </div>

            <div className={`flex items-center justify-between border-t px-4 py-3 ${th.topbar}`}>
              <span className={`max-w-[210px] truncate font-mono text-[10.5px] ${th.muted}`}>
                {browserSelectedPath}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFolderBrowserOpen(false)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${th.btnSoft}`}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sep = browserSelectedPath.includes('/') ? '/' : '\\';
                    const finalPath = browserSelectedPath.toLowerCase().includes('rexora')
                      ? browserSelectedPath
                      : `${browserSelectedPath.replace(/[\\/]+$/, '')}${sep}EnzioKids Admin Studio`;
                    setInstallPath(finalPath);
                    setFolderBrowserOpen(false);
                  }}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold ${th.btnPrimary}`}
                >
                  Pilih Folder Ini
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden File Inputs for Excel/CSV Upload & JSON Restore */}
      {/* Status Information Popup for Long Status Text */}
      {statusInfoPopup && (
        <div
          onClick={() => setStatusInfoPopup(null)}
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${th.card}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className={`text-[11px] font-bold uppercase tracking-wider ${th.muted}`}>
                  Informasi Status Pesanan
                </div>
                <div className="mt-0.5 font-mono text-xs font-bold">
                  {statusInfoPopup.row?.orderId && statusInfoPopup.row.orderId !== '-'
                    ? `Order #${statusInfoPopup.row.orderId}`
                    : 'Detail Status'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStatusInfoPopup(null)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border ${th.btnSoft}`}
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className={`mt-4 rounded-xl border p-3.5 text-xs leading-relaxed ${th.subCard}`}>
              {statusInfoPopup.status}
            </div>

            {statusInfoPopup.row?.prod && (
              <div className={`mt-3 text-[11px] ${th.muted}`}>
                Produk: <span className="font-semibold">{statusInfoPopup.row.prod}</span>
                {statusInfoPopup.row.vari && statusInfoPopup.row.vari !== '-' ? ` (${statusInfoPopup.row.vari})` : ''}
              </div>
            )}

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setStatusInfoPopup(null)}
                className={`rounded-xl px-4 py-2 text-xs font-bold ${th.btnPrimary}`}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={csvInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSpreadsheetUpload(f);
          e.target.value = '';
        }}
      />
      {ghSyncOpen && (
        <GitHubSyncModal
          config={ghSyncConfig}
          syncState={ghSyncState}
          onSaveConfig={handleSaveGhConfig}
          onPullNow={handlePullFromGitHub}
          onPushNow={handlePushToGitHub}
          fbConfig={fbSyncConfig}
          fbSyncState={fbSyncState}
          onSaveFbConfig={handleSaveFbConfig}
          onClearFbConfig={handleClearFbConfig}
          onPullFbNow={handlePullFromFirebase}
          onPushFbNow={handlePushToFirebase}
          onClose={() => setGhSyncOpen(false)}
          darkMode={darkMode}
        />
      )}

      <input
        ref={restoreInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleRestoreJson(f);
          e.target.value = '';
        }}
      />
      <input
        ref={masterExcelInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImportMasterExcel(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}