// Single Source of Truth synchronizer for Master "Harga Jual & HPP" (db.hppByChannel)
// Automatically hydrates missing storePrice (Harga Jual Fix) and missing SKUs from:
// 1. Existing uploaded orders in db.filesByChannel (exact SKU match -> clean round price)
// 2. Sibling variations of the same product in db.hppByChannel
// 3. Same-product prices from uploaded orders
// NEVER overwrites any existing non-zero storePrice or hpp set manually or imported from Excel.

function normText(v) {
  return String(v || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function isCleanPrice(p) {
  return p > 0 && (p % 500 === 0 || p % 1000 === 900);
}

function pickBestFromCounter(counter) {
  if (!counter || counter.size === 0) return 0;
  const entries = [...counter.entries()];
  const clean = entries.filter(([price]) => isCleanPrice(price));
  const pool = clean.length > 0 ? clean : entries;
  pool.sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : b[0] - a[0]));
  return pool[0][0] || 0;
}

function isCancelledStatus(status) {
  const s = normText(status);
  return (
    s.includes('batal') ||
    s.includes('cancel') ||
    s.includes('gagal') ||
    s.includes('failed') ||
    s.includes('return')
  );
}

function isJunkProduct(prod) {
  const np = normText(prod);
  return !np || np === 'platform product name.' || np === 'nama produk' || np === 'product name';
}

export function hydrateMasterPricesFromOrders(db) {
  if (!db || typeof db !== 'object' || !db.channels) {
    return { db, changed: false, filledPrices: 0, addedSkus: 0 };
  }

  const channelIds = new Set([
    ...Object.keys(db.channels || {}),
    ...Object.keys(db.hppByChannel || {}),
    ...Object.keys(db.filesByChannel || {})
  ]);

  let changed = false;
  let filledPrices = 0;
  let addedSkus = 0;
  const nextHppByChannel = { ...(db.hppByChannel || {}) };

  for (const chId of channelIds) {
    const origMap = (db.hppByChannel && db.hppByChannel[chId]) || {};
    const files = (db.filesByChannel && db.filesByChannel[chId]) || [];

    // 1. Collect order unit prices per exact SKU and per product name
    const orderPricesBySku = new Map(); // "np|||nv" -> Map<price, count>
    const orderPricesByProd = new Map(); // "np" -> Map<price, count>
    const orderRawMetaBySku = new Map(); // "np|||nv" -> { prod, vari }

    for (const f of files) {
      for (const o of f.orders || []) {
        if (isCancelledStatus(o.status)) continue;
        const prod = String(o.prod || '').trim();
        const vari = String(o.vari || '-').trim() || '-';
        if (isJunkProduct(prod)) continue;
        const qty = Math.max(1, Number(o.qty) || 1);
        const rawUnit = Number(o.unitPrice) > 0 ? Math.round(Number(o.unitPrice)) : Math.round((Number(o.rev) || 0) / qty);
        const np = normText(prod);
        const nv = normText(vari);
        const skuKey = `${np}|||${nv}`;
        if (!orderRawMetaBySku.has(skuKey)) {
          orderRawMetaBySku.set(skuKey, { prod, vari });
        }
        if (rawUnit > 0) {
          if (!orderPricesBySku.has(skuKey)) orderPricesBySku.set(skuKey, new Map());
          const sm = orderPricesBySku.get(skuKey);
          sm.set(rawUnit, (sm.get(rawUnit) || 0) + 1);

          if (!orderPricesByProd.has(np)) orderPricesByProd.set(np, new Map());
          const pm = orderPricesByProd.get(np);
          pm.set(rawUnit, (pm.get(rawUnit) || 0) + 1);
        }
      }
    }

    // 2. Index existing master map by normalized key & collect sibling storePrices / HPPs
    let chChanged = false;
    const chMap = { ...origMap };
    const normToMasterKey = new Map();
    const siblingPriceByProd = new Map();
    const siblingHppByProd = new Map();

    for (const [k, obj] of Object.entries(chMap)) {
      if (!obj || isJunkProduct(obj.prod)) continue;
      const np = normText(obj.prod);
      const nv = normText(obj.vari || '-');
      normToMasterKey.set(`${np}|||${nv}`, k);
      const sp = Number(obj.storePrice) || 0;
      const hp = Number(obj.hpp) || 0;
      if (sp > 0) {
        if (!siblingPriceByProd.has(np)) siblingPriceByProd.set(np, new Map());
        const m = siblingPriceByProd.get(np);
        m.set(sp, (m.get(sp) || 0) + 1);
      }
      if (hp > 0) {
        if (!siblingHppByProd.has(np)) siblingHppByProd.set(np, new Map());
        const m = siblingHppByProd.get(np);
        m.set(hp, (m.get(hp) || 0) + 1);
      }
    }

    // 3. Ensure every order SKU exists in Master "Harga Jual & HPP"
    for (const [skuKey, meta] of orderRawMetaBySku.entries()) {
      if (!normToMasterKey.has(skuKey)) {
        const np = normText(meta.prod);
        const exactPrice = pickBestFromCounter(orderPricesBySku.get(skuKey));
        const prodPrice = pickBestFromCounter(siblingPriceByProd.get(np)) || pickBestFromCounter(orderPricesByProd.get(np));
        const sp = exactPrice || prodPrice || 0;
        const hp = pickBestFromCounter(siblingHppByProd.get(np)) || 0;
        const masterKey = `${meta.prod}|||${meta.vari}`;
        chMap[masterKey] = {
          prod: meta.prod,
          vari: meta.vari,
          storePrice: sp,
          hpp: hp
        };
        normToMasterKey.set(skuKey, masterKey);
        chChanged = true;
        addedSkus++;
        if (sp > 0) {
          filledPrices++;
          if (!siblingPriceByProd.has(np)) siblingPriceByProd.set(np, new Map());
          const m = siblingPriceByProd.get(np);
          m.set(sp, (m.get(sp) || 0) + 1);
        }
      }
    }

    // 4. Fill missing/zero storePrice on existing Master SKUs (without ever overwriting non-zero values)
    for (const [k, obj] of Object.entries(chMap)) {
      if (!obj || isJunkProduct(obj.prod)) continue;
      if (Number(obj.storePrice) > 0) continue;
      const np = normText(obj.prod);
      const nv = normText(obj.vari || '-');
      const skuKey = `${np}|||${nv}`;
      const bestPrice =
        pickBestFromCounter(orderPricesBySku.get(skuKey)) ||
        pickBestFromCounter(siblingPriceByProd.get(np)) ||
        pickBestFromCounter(orderPricesByProd.get(np)) ||
        0;
      if (bestPrice > 0) {
        chMap[k] = {
          ...obj,
          storePrice: bestPrice,
          hpp: Number(obj.hpp) || 0
        };
        chChanged = true;
        filledPrices++;
      }
    }

    if (chChanged) {
      nextHppByChannel[chId] = chMap;
      changed = true;
    }
  }

  if (!changed) {
    return { db, changed: false, filledPrices: 0, addedSkus: 0 };
  }

  return {
    db: { ...db, hppByChannel: nextHppByChannel },
    changed: true,
    filledPrices,
    addedSkus
  };
}
