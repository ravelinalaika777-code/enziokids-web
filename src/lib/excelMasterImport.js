// Smart Excel / CSV Master Importer for Harga Jual Fix (storePrice) & Modal HPP Fix (hpp)
// Supports:
// 1. Multi-sheet marketplace profit workbooks (e.g. KEUNTUNGAN_SETIAP_MARKETPLACE_2026.xlsx)
//    with SHOPEE ENZIO / KIWARI / TIKTOK / MEIJIA sections & thousands-decimal notation (59.9 -> 59900)
// 2. Single-sheet Shopee / TikTok order exports (.xlsx / .xls / .csv)
// 3. Simple custom Harga Jual & HPP spreadsheets (Nama Produk, Variasi, Harga Jual / Pendapatan, Modal / HPP)

function normText(v) {
  return String(v || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function isCleanPrice(p) {
  return p > 0 && (p % 500 === 0 || p % 1000 === 900);
}

/**
 * Parse Rupiah value from Excel cell (handles JS numbers like 59.9 -> 59900,
 * full numbers like 59900, or formatted strings like "Rp 59.900" / "59,900").
 */
export function parseMasterMoney(raw) {
  if (raw === null || raw === undefined || raw === '') return 0;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    // Profit spreadsheets frequently store Rp thousands as decimals (e.g., 59.9 = 59900, 34.383 = 34383)
    if (raw < 1000) return Math.round(raw * 1000);
    return Math.round(raw);
  }
  const s = String(raw).trim();
  if (!s) return 0;
  // Detect pure decimal-thousands format like "59.9" or "34.383" or "89.90"
  if (/^\d{1,3}\.\d{1,3}$/.test(s)) {
    const f = parseFloat(s);
    if (Number.isFinite(f) && f > 0 && f < 1000) {
      return Math.round(f * 1000);
    }
  }
  // Detect Indonesian currency string like "Rp 59.900" or "59.900,00"
  const noPrefix = s.replace(/^rp\.?\s*/i, '').trim();
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(noPrefix)) {
    const cleaned = noPrefix.replace(/\./g, '').replace(/,\d+$/, '');
    return Math.max(0, Math.round(Number(cleaned) || 0));
  }
  // Detect US/CSV format like "59,900.00" or "59900.00"
  if (/^\d+(,\d{3})+(\.\d+)?$/.test(noPrefix)) {
    return Math.max(0, Math.round(parseFloat(noPrefix.replace(/,/g, '')) || 0));
  }
  const numeric = parseFloat(noPrefix.replace(/[^\d.]/g, ''));
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  if (numeric < 1000 && noPrefix.includes('.')) return Math.round(numeric * 1000);
  return Math.round(numeric);
}

function detectChannelMarker(cellA, hasProdCell) {
  if (hasProdCell) return null;
  const a = String(cellA || '').trim().toUpperCase();
  if (!a) return null;
  if (a === 'KIWARI' || (a.includes('KIWARI') && !a.includes('TOTAL KEUNTUNGAN'))) return 'shopee_kiwari';
  if (a === 'TIKTOK' || (a.includes('TIKTOK') && !a.includes('TOTAL KEUNTUNGAN'))) return 'tiktok_enzio';
  if (a === 'MEIJIA' || (a.includes('MEIJIA') && !a.includes('TOTAL KEUNTUNGAN'))) return 'shopee_meijia';
  if (a.includes('TOTAL PENDAPATAN SHOPEE') || a === 'SHOPEE ENZIO KIDS' || a === 'SHOPEE ENZIO') {
    return 'shopee_enzio';
  }
  return null;
}

function findColumnIndices(headerRow) {
  const cols = headerRow.map((h) => normText(h));
  const findFirst = (patterns) => {
    for (const pat of patterns) {
      const idx = cols.findIndex((c) => c === pat || c.includes(pat));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const prodIdx = findFirst(['nama produk', 'product name', 'nama barang', 'produk']);
  if (prodIdx === -1) return null;

  const variIdx = findFirst(['nama variasi', 'variation', 'variasi', 'sku variation']);
  const qtyIdx = findFirst(['jumlah', 'quantity', 'qty']);

  // Priority order for Harga Jual: explicit master / Pendapatan column first, then order selling price
  const priceIdx = findFirst([
    'harga jual fix',
    'harga jual',
    'harga toko fix',
    'harga toko',
    'pendapatan',
    'harga setelah diskon',
    'sku subtotal after discount',
    'subtotal pesanan',
    'total harga produk',
    'subtotal produk',
    'harga satuan',
    'harga awal',
    'sku unit original price'
  ]);

  const priceIsTotal =
    priceIdx !== -1 &&
    (cols[priceIdx].includes('pendapatan') ||
      cols[priceIdx].includes('subtotal') ||
      cols[priceIdx].includes('total harga'));

  const hppIdx = findFirst([
    'modal enzio',
    'modal meijia',
    'modal hpp fix',
    'modal hpp',
    'modal satuan',
    'harga modal',
    'modal',
    'hpp'
  ]);

  const hppIsTotal =
    hppIdx !== -1 &&
    (cols[hppIdx].includes('modal enzio') ||
      cols[hppIdx].includes('modal meijia') ||
      cols[hppIdx].includes('total modal'));

  const channelIdx = findFirst(['channel', 'toko', 'marketplace']);

  return { prodIdx, variIdx, qtyIdx, priceIdx, priceIsTotal, hppIdx, hppIsTotal, channelIdx };
}

function resolveChannelFromCell(val, fallbackChannel, availableChannelIds) {
  const s = normText(val);
  if (!s) return fallbackChannel;
  if (s.includes('kiwari') && availableChannelIds.includes('shopee_kiwari')) return 'shopee_kiwari';
  if (s.includes('meijia') && availableChannelIds.includes('shopee_meijia')) return 'shopee_meijia';
  if (s.includes('tiktok') && availableChannelIds.includes('tiktok_enzio')) return 'tiktok_enzio';
  if (s.includes('shopee') && s.includes('enzio') && availableChannelIds.includes('shopee_enzio')) {
    return 'shopee_enzio';
  }
  return fallbackChannel;
}

/**
 * Extracts master Harga Jual Fix (storePrice) & Modal HPP Fix (hpp) from an array of sheets:
 * sheets = [{ name: string, rows: Array<Array<any>> }]
 */
export function extractMasterFromSheets(sheets, activeChannel, availableChannelIds = []) {
  const validSheets = sheets.filter((s) => {
    const up = String(s.name || '').trim().toUpperCase();
    return up !== 'REKAP' && up !== 'SUMMARY';
  });

  const recentCutoff = Math.max(0, validSheets.length - 16);
  const bucketMap = new Map();
  let detectedMultiChannel = false;
  const touchedChannels = new Set();

  validSheets.forEach((sheet, sIdx) => {
    const isRecent = sIdx >= recentCutoff;
    const rows = Array.isArray(sheet.rows) ? sheet.rows : [];
    let curChannel = activeChannel;
    let colMap = null;

    // Detect if this sheet has multi-store sections (KIWARI / TIKTOK / MEIJIA / SHOPEE)
    const hasStoreMarkers = rows.some((r) => detectChannelMarker(r?.[0], Boolean(String(r?.[2] || '').trim())) !== null);
    if (hasStoreMarkers && availableChannelIds.includes('shopee_enzio')) {
      curChannel = 'shopee_enzio';
      detectedMultiChannel = true;
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!Array.isArray(row) || row.length === 0) continue;

      const cellA = row[0];
      const cellC = colMap ? row[colMap.prodIdx] : row[2];
      const marker = detectChannelMarker(cellA, Boolean(String(cellC || '').trim()));
      if (marker && availableChannelIds.includes(marker)) {
        curChannel = marker;
        detectedMultiChannel = true;
        continue;
      }

      // Check if this row is a header row
      const maybeHeader = findColumnIndices(row);
      if (maybeHeader && (maybeHeader.priceIdx !== -1 || maybeHeader.hppIdx !== -1)) {
        colMap = maybeHeader;
        continue;
      }

      if (!colMap) continue;

      const prod = String(row[colMap.prodIdx] || '').trim();
      const vari = colMap.variIdx !== -1 ? String(row[colMap.variIdx] || '-').trim() || '-' : '-';
      if (!prod) continue;
      const prodLow = prod.toLowerCase();
      if (
        prodLow === 'nama produk' ||
        prodLow === 'product name' ||
        prodLow === 'nama barang' ||
        prodLow === 'platform product name.'
      ) {
        continue;
      }

      const rowChannel =
        colMap.channelIdx !== -1
          ? resolveChannelFromCell(row[colMap.channelIdx], curChannel, availableChannelIds)
          : curChannel;

      let qty = 1;
      if (colMap.qtyIdx !== -1) {
        const qNum = Number(row[colMap.qtyIdx]);
        if (Number.isFinite(qNum) && qNum >= 1) qty = Math.round(qNum);
      }

      let unitPrice = 0;
      if (colMap.priceIdx !== -1) {
        const rawP = parseMasterMoney(row[colMap.priceIdx]);
        unitPrice = rawP > 0 ? (colMap.priceIsTotal && qty > 1 ? Math.round(rawP / qty) : rawP) : 0;
      }

      let unitHpp = 0;
      if (colMap.hppIdx !== -1) {
        const rawH = parseMasterMoney(row[colMap.hppIdx]);
        unitHpp = rawH > 0 ? (colMap.hppIsTotal && qty > 1 ? Math.round(rawH / qty) : rawH) : 0;
      }

      if (unitPrice <= 0 && unitHpp <= 0) continue;

      touchedChannels.add(rowChannel);
      const bk = `${rowChannel}::${normText(prod)}::${normText(vari)}`;
      let rec = bucketMap.get(bk);
      if (!rec) {
        rec = {
          channelId: rowChannel,
          prod,
          vari,
          recentRound: new Map(),
          allRound: new Map(),
          allPrices: new Map(),
          lastPrice: 0,
          hpps: new Map(),
          lastHpp: 0
        };
        bucketMap.set(bk, rec);
      }
      rec.prod = prod;
      rec.vari = vari;

      if (unitPrice > 0) {
        rec.lastPrice = unitPrice;
        rec.allPrices.set(unitPrice, (rec.allPrices.get(unitPrice) || 0) + 1);
        if (unitPrice % 100 === 0) {
          rec.allRound.set(unitPrice, (rec.allRound.get(unitPrice) || 0) + 1);
          if (isRecent) {
            rec.recentRound.set(unitPrice, (rec.recentRound.get(unitPrice) || 0) + 1);
          }
        }
      }
      if (unitHpp > 0) {
        rec.lastHpp = unitHpp;
        rec.hpps.set(unitHpp, (rec.hpps.get(unitHpp) || 0) + 1);
      }
    }
  });

  const pickBestPrice = (rec) => {
    for (const m of [rec.recentRound, rec.allRound, rec.allPrices]) {
      if (m.size > 0) {
        const sorted = [...m.entries()].sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : b[0] - a[0]));
        return sorted[0][0];
      }
    }
    return rec.lastPrice || 0;
  };

  const pickBestHpp = (rec) => {
    if (rec.hpps.size > 0) {
      const sorted = [...rec.hpps.entries()].sort((a, b) => b[1] - a[1]);
      return sorted[0][0];
    }
    return rec.lastHpp || 0;
  };

  // Build final results per channel + snap voucher-skewed prices to clean sibling store prices
  const byChannel = {};
  for (const rec of bucketMap.values()) {
    const ch = rec.channelId;
    if (!byChannel[ch]) byChannel[ch] = [];
    byChannel[ch].push({
      prod: rec.prod,
      vari: rec.vari,
      storePrice: pickBestPrice(rec),
      hpp: pickBestHpp(rec)
    });
  }

  for (const ch of Object.keys(byChannel)) {
    const cleanByProd = new Map();
    for (const item of byChannel[ch]) {
      if (isCleanPrice(item.storePrice)) {
        const np = normText(item.prod);
        if (!cleanByProd.has(np)) cleanByProd.set(np, new Map());
        const cm = cleanByProd.get(np);
        cm.set(item.storePrice, (cm.get(item.storePrice) || 0) + 1);
      }
    }
    for (const item of byChannel[ch]) {
      if (item.storePrice === 0 || !isCleanPrice(item.storePrice)) {
        const cm = cleanByProd.get(normText(item.prod));
        if (cm && cm.size > 0) {
          const best = [...cm.entries()].sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : b[0] - a[0]))[0][0];
          if (item.storePrice === 0 || (item.storePrice >= best * 0.75 && item.storePrice <= best * 1.05)) {
            item.storePrice = best;
          }
        }
      }
    }
  }

  return {
    byChannel,
    detectedMultiChannel,
    channelsCount: touchedChannels.size,
    totalSkus: bucketMap.size
  };
}
