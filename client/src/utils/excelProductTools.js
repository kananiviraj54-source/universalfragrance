import ExcelJS from 'exceljs';
import {
  BADGE_PRESETS,
  CATEGORY_LABELS,
  CATEGORY_OPTIONS
} from './format';
import { PRODUCT_THEME_OPTIONS } from './productTheme';

/**
 * Fixed pre-defined bottle/pack sizes per category so Excel users never have
 * to copy-paste rows or type "3 ml / 6 ml / 12 ml / 15 ml" labels manually.
 */
export const CATEGORY_FIXED_SIZES = {
  attar: [
    { key: '3_ml', label: '3 ml', tokens: ['3ml', '3 ml'], defaultPrice: '', defaultStock: 60 },
    { key: '6_ml', label: '6 ml', tokens: ['6ml', '6 ml'], defaultPrice: 70, defaultStock: 80, isPrimary: true },
    { key: '12_ml', label: '12 ml', tokens: ['12ml', '12 ml'], defaultPrice: '', defaultStock: 50 },
    { key: '15_ml', label: '15 ml', tokens: ['15ml', '15 ml'], defaultPrice: '', defaultStock: 40 }
  ],
  perfume: [
    { key: '15_ml', label: '15 ml', tokens: ['15ml', '15 ml'], defaultPrice: 990, defaultStock: 40 },
    { key: '50_ml', label: '50 ml', tokens: ['50ml', '50 ml'], defaultPrice: 2490, defaultStock: 30, isPrimary: true },
    { key: '100_ml', label: '100 ml', tokens: ['100ml', '100 ml'], defaultPrice: 3890, defaultStock: 20 }
  ],
  car_freshener: [
    { key: '8_ml', label: '8 ml', tokens: ['8ml', '8 ml'], defaultPrice: 199, defaultStock: 60 },
    { key: '10_ml', label: '10 ml', tokens: ['10ml', '10 ml'], defaultPrice: 199, defaultStock: 80, isPrimary: true }
  ],
  solid_perfume: [
    { key: '12_gm', label: '12 gm', tokens: ['12gm', '12 gm', '12g'], defaultPrice: 799, defaultStock: 50, isPrimary: true }
  ]
};

export const CATEGORY_TEMPLATE_DEFAULTS = {
  solid_perfume: {
    format_label: 'Concentrated Solid Balm',
    exampleName: 'Example - Solid Amber Balm',
    short_notes: 'Warm amber · sandalwood · vanilla resin',
    description: 'Pocket-friendly beeswax & botanical oil balm crafted for effortless pulse-point touch-ups.',
    top_notes: 'Cardamom spice · sweet orange',
    heart_notes: 'Golden amber · soft rose',
    base_notes: 'Mysore sandalwood · benzoin · skin musk',
    feeling: 'Cozy, skin-close, travel ready',
    occasions: 'Daily Wear, Travel, Gifting',
    variants: [{ label: '12 gm', price: 799, compare_at_price: 999, stock: 50, sku: '' }]
  },
  attar: {
    format_label: 'Alcohol-Free Pure Attar Oil',
    exampleName: 'Example - Blue Water',
    short_notes: 'Sea salt · blue lotus · white musk',
    description: 'Zero-alcohol concentrated roll-on attar crafted for cool aquatic freshness and all-day skin warmth.',
    top_notes: 'Sea salt · crushed bergamot · cool mint',
    heart_notes: 'Blue lotus · marine lavender · jasmine',
    base_notes: 'Driftwood · white musk · soft amber',
    feeling: 'Crisp, soothing, long-lasting',
    occasions: 'Daily Wear, Office Wear, Evening & Date',
    variants: [
      { label: '3 ml', price: 49, compare_at_price: '', stock: 60, sku: '' },
      { label: '6 ml', price: 70, compare_at_price: '', stock: 80, sku: '' },
      { label: '12 ml', price: 140, compare_at_price: '', stock: 50, sku: '' },
      { label: '15 ml', price: 175, compare_at_price: '', stock: 40, sku: '' }
    ]
  },
  perfume: {
    format_label: 'Eau de Parfum',
    exampleName: 'Example - Velvet Citrus EDP',
    short_notes: 'Calabrian bergamot · white tea · cedar',
    description: 'Crisp high-oil Eau de Parfum blended for effortless projection from morning meetings to dinner.',
    top_notes: 'Calabrian bergamot · green mandarin',
    heart_notes: 'White tea · iris petal · neroli',
    base_notes: 'White cedarwood · sheer musk',
    feeling: 'Fresh, clean, luminous',
    occasions: 'Office Wear, Daily Wear, Gifting',
    variants: [
      { label: '15 ml', price: 990, compare_at_price: '', stock: 40, sku: '' },
      { label: '50 ml', price: 2490, compare_at_price: '', stock: 30, sku: '' },
      { label: '100 ml', price: 3890, compare_at_price: '', stock: 20, sku: '' }
    ]
  },
  car_freshener: {
    format_label: 'Car Hanging Diffuser (10 ml)',
    exampleName: 'Example - Alpine Breeze Car Mist',
    short_notes: 'Mountain cedar · sea salt · crisp lime',
    description: 'Spill-safe beechwood cap diffuser crafted with fine French aromatic oils for steady cabin freshness.',
    top_notes: 'Crisp lime zest · eucalyptus leaf',
    heart_notes: 'Sea salt accord · lavender mist',
    base_notes: 'Mountain cedar · clean driftwood',
    feeling: 'Refreshing, crisp, uplifting',
    occasions: 'Daily Drive, Gifting',
    variants: [
      { label: '8 ml', price: 199, compare_at_price: '', stock: 60, sku: '' },
      { label: '10 ml', price: 199, compare_at_price: 249, stock: 80, sku: '' }
    ]
  }
};

// Shared columns used at the start of single-category sheets (no Size Label typing!)
const BASE_INFO_COLUMNS = [
  { key: 'sr_no', header: 'Sr No', width: 8, group: 'info' },
  { key: 'name', header: 'Product Name *', width: 24, group: 'info' },
  { key: 'category', header: 'Category *', width: 15, group: 'info' },
  { key: 'format_label', header: 'Format Label', width: 24, group: 'info' },
  { key: 'badge', header: 'Badge', width: 15, group: 'info' },
  { key: 'short_notes', header: 'Short Notes *', width: 28, group: 'info' },
  { key: 'description', header: 'Description', width: 38, group: 'info' },
  { key: 'top_notes', header: 'Top Notes', width: 25, group: 'info' },
  { key: 'heart_notes', header: 'Heart Notes', width: 25, group: 'info' },
  { key: 'base_notes', header: 'Base Notes', width: 25, group: 'info' },
  { key: 'feeling', header: 'Feeling / Mood', width: 22, group: 'info' },
  { key: 'occasions', header: 'Occasions (comma separated)', width: 26, group: 'info' },
  { key: 'theme_preset', header: 'Theme Preset', width: 17, group: 'info' },
  { key: 'theme_color', header: 'Theme Hex Color', width: 15, group: 'info' },
  { key: 'featured', header: 'Featured (YES/NO)', width: 15, group: 'info' },
  { key: 'is_active', header: 'Active (YES/NO)', width: 14, group: 'info' },
  { key: 'slug', header: 'Existing Slug (Leave blank for new)', width: 27, group: 'info' }
];

const SHARED_GALLERY_COLUMNS = [
  { key: 'photo_2', header: 'Photo 2 (Usage - Shared)', width: 23, group: 'shared_photo' },
  { key: 'photo_3', header: 'Photo 3 (Detail - Shared)', width: 23, group: 'shared_photo' },
  { key: 'photo_4', header: 'Photo 4 (Lifestyle - Shared)', width: 24, group: 'shared_photo' },
  { key: 'photo_5', header: 'Photo 5 (AUTO Notes Chart)', width: 25, group: 'shared_photo' }
];

const SIZE_HEADER_COLORS = ['FF2C3E50', 'FF9A3412', 'FF115E59', 'FF581C87'];

function buildSizeColumnsForCategory(category) {
  const sizes = CATEGORY_FIXED_SIZES[category] || CATEGORY_FIXED_SIZES.attar;
  const cols = [];
  sizes.forEach((sz, idx) => {
    const color = SIZE_HEADER_COLORS[idx % SIZE_HEADER_COLORS.length];
    cols.push(
      { key: `sz_${sz.key}_photo`, header: `${sz.label} Cover Photo`, width: 24, group: 'size', headerColor: color },
      { key: `sz_${sz.key}_price`, header: `${sz.label} Price (₹)`, width: 14, group: 'size', headerColor: color },
      { key: `sz_${sz.key}_mrp`, header: `${sz.label} MRP`, width: 12, group: 'size', headerColor: color },
      { key: `sz_${sz.key}_stock`, header: `${sz.label} Stock`, width: 12, group: 'size', headerColor: color }
    );
  });
  return cols;
}

// Legacy / All-Categories unified fallback column definition
export const BULK_EXCEL_COLUMNS = [
  { key: 'sr_no', header: 'Sr No', width: 8 },
  { key: 'name', header: 'Product Name *', width: 26 },
  { key: 'category', header: 'Category *', width: 16 },
  { key: 'format_label', header: 'Format Label', width: 22 },
  { key: 'badge', header: 'Badge', width: 16 },
  { key: 'short_notes', header: 'Short Notes *', width: 28 },
  { key: 'description', header: 'Description', width: 38 },
  { key: 'top_notes', header: 'Top Notes', width: 26 },
  { key: 'heart_notes', header: 'Heart Notes', width: 26 },
  { key: 'base_notes', header: 'Base Notes', width: 26 },
  { key: 'feeling', header: 'Feeling / Mood', width: 22 },
  { key: 'occasions', header: 'Occasions (comma separated)', width: 26 },
  { key: 'theme_preset', header: 'Theme Preset', width: 18 },
  { key: 'theme_color', header: 'Theme Hex Color', width: 15 },
  { key: 'v1_label', header: 'Size 1 Label *', width: 13 },
  { key: 'v1_price', header: 'Size 1 Price *', width: 13 },
  { key: 'v1_mrp', header: 'Size 1 MRP', width: 12 },
  { key: 'v1_stock', header: 'Size 1 Stock', width: 12 },
  { key: 'v1_sku', header: 'Size 1 SKU', width: 15 },
  { key: 'v2_label', header: 'Size 2 Label', width: 13 },
  { key: 'v2_price', header: 'Size 2 Price', width: 13 },
  { key: 'v2_mrp', header: 'Size 2 MRP', width: 12 },
  { key: 'v2_stock', header: 'Size 2 Stock', width: 12 },
  { key: 'v2_sku', header: 'Size 2 SKU', width: 15 },
  { key: 'v3_label', header: 'Size 3 Label', width: 13 },
  { key: 'v3_price', header: 'Size 3 Price', width: 13 },
  { key: 'v3_mrp', header: 'Size 3 MRP', width: 12 },
  { key: 'v3_stock', header: 'Size 3 Stock', width: 12 },
  { key: 'v3_sku', header: 'Size 3 SKU', width: 15 },
  { key: 'photo_1', header: 'Photo 1 (Cover)', width: 22 },
  { key: 'photo_2', header: 'Photo 2 (Usage)', width: 22 },
  { key: 'photo_3', header: 'Photo 3 (Detail)', width: 22 },
  { key: 'photo_4', header: 'Photo 4 (Lifestyle)', width: 22 },
  { key: 'photo_5', header: 'Photo 5 (AUTO Notes Chart)', width: 26 },
  { key: 'featured', header: 'Featured (YES/NO)', width: 16 },
  { key: 'is_active', header: 'Active (YES/NO)', width: 15 },
  { key: 'slug', header: 'Existing Slug (Leave blank for new)', width: 28 }
];

export function normalizeSizeLabelKey(label) {
  const m = String(label || '')
    .toLowerCase()
    .trim()
    .match(/^(\d+(?:\.\d+)?)\s*(ml|gm|g|oz)$/i);
  if (!m) {
    return String(label || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }
  const unit = m[2] === 'g' ? 'gm' : m[2];
  return `${m[1]}_${unit}`;
}

export function normalizeSizeDisplayLabel(keyOrLabel) {
  const m = String(keyOrLabel || '')
    .toLowerCase()
    .trim()
    .match(/^(\d+(?:\.\d+)?)[_\s]*(ml|gm|g|oz)$/i);
  if (!m) return String(keyOrLabel || '').trim();
  const unit = m[2] === 'g' ? 'gm' : m[2];
  return `${m[1]} ${unit}`;
}

export function buildSizeSlotsForCategory(category = 'attar', seedDefaults = true) {
  const list = CATEGORY_FIXED_SIZES[category] || CATEGORY_FIXED_SIZES.attar;
  return list.map((sz) => ({
    sizeKey: sz.key,
    label: sz.label,
    tokens: sz.tokens || [sz.label.toLowerCase().replace(/\s+/g, '')],
    isPrimary: Boolean(sz.isPrimary),
    photoInput: '',
    photoFile: null,
    photoUrl: '',
    photoPreviewUrl: '',
    price: seedDefaults ? sz.defaultPrice : '',
    compare_at_price: '',
    stock: sz.defaultStock ?? 50,
    sku: '',
    hasPhoto: false,
    hasExplicitPrice: false,
    manualOverride: null,
    active: false
  }));
}

export function recomputeSizeSlotsAndVariants(sizeSlots = [], fallbackVariants = []) {
  const updatedSlots = (sizeSlots || []).map((slot) => {
    const hasPhoto = Boolean(
      slot.photoFile ||
      slot.photoUrl ||
      (slot.photoInput && !isInstructionPlaceholder(slot.photoInput))
    );
    return { ...slot, hasPhoto };
  });

  const anyPhotoPresent = updatedSlots.some((s) => s.hasPhoto);
  const finalSlots = updatedSlots.map((slot) => {
    let active;
    if (slot.manualOverride === true) {
      active = true;
    } else if (slot.manualOverride === false) {
      active = false;
    } else if (anyPhotoPresent) {
      // Auto-detect ONLY sizes that have a photo attached; blank slots stay skipped!
      active = slot.hasPhoto;
    } else {
      active = Boolean(slot.hasExplicitPrice);
    }
    return { ...slot, active };
  });

  let variants = finalSlots
    .filter((s) => s.active)
    .map((s) => ({
      sizeKey: s.sizeKey,
      label: s.label,
      price: Number(s.price) || 0,
      compare_at_price: s.compare_at_price ? Number(s.compare_at_price) : '',
      stock: s.stock !== '' && s.stock !== null && s.stock !== undefined ? Number(s.stock) || 0 : 50,
      sku: s.sku || '',
      image_url: s.photoUrl || ''
    }));

  if (!variants.length && !finalSlots.length && fallbackVariants?.length) {
    variants = fallbackVariants;
  }

  return { sizeSlots: finalSlots, variants };
}

function getColumnLetter(colIndex1Based) {
  let num = colIndex1Based;
  let letters = '';
  while (num > 0) {
    const mod = (num - 1) % 26;
    letters = String.fromCharCode(65 + mod) + letters;
    num = Math.floor((num - mod) / 26);
  }
  return letters;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function downloadProductsExcel({
  category = 'attar',
  mode = 'template',
  existingProducts = []
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Universal Fragrance ERP';
  wb.created = new Date();

  const sheet = wb.addWorksheet('Products', {
    views: [{ state: 'frozen', ySplit: 1, xSplit: 2 }]
  });

  const useSizeMatrix = category !== 'all' && Boolean(CATEGORY_FIXED_SIZES[category]);
  const activeCols = useSizeMatrix
    ? [...BASE_INFO_COLUMNS, ...SHARED_GALLERY_COLUMNS, ...buildSizeColumnsForCategory(category)]
    : BULK_EXCEL_COLUMNS;

  sheet.columns = activeCols.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width
  }));

  // Style header row cleanly with visual section bands
  const headerRow = sheet.getRow(1);
  headerRow.height = 30;
  headerRow.eachCell((cell, colNumber) => {
    const colDef = activeCols[colNumber - 1];
    const fgHex =
      colDef?.headerColor ||
      (colDef?.group === 'shared_photo' ? 'FF3B5446' : 'FF1E261B');
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: fgHex }
    };
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: 'FFF7F5EF' }
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      bottom: { style: 'medium', color: { argb: 'FFE8412C' } },
      right: { style: 'thin', color: { argb: 'FF42513C' } }
    };
  });

  const targetCat = category === 'all' ? 'solid_perfume' : category;
  const catDefaults = CATEGORY_TEMPLATE_DEFAULTS[targetCat] || CATEGORY_TEMPLATE_DEFAULTS.attar;

  if (mode === 'export') {
    const filtered =
      category === 'all'
        ? existingProducts
        : existingProducts.filter((p) => p.category === category);

    filtered.forEach((p, idx) => {
      const vars = p.variants || [];
      const rawGallery = Array.isArray(p.gallery) && p.gallery.length
        ? p.gallery
        : p.image_url
        ? [p.image_url]
        : [];
      const notesUrl = p.notes_image_url || '';
      const nonNotesPhotos = rawGallery.filter((u) => !notesUrl || u !== notesUrl);

      const rowObj = {
        sr_no: idx + 1,
        name: p.name || '',
        category: p.category || targetCat,
        format_label: p.format_label || '',
        badge: p.badge || '',
        short_notes: p.short_notes || '',
        description: p.description || '',
        top_notes: p.top_notes || '',
        heart_notes: p.heart_notes || '',
        base_notes: p.base_notes || '',
        feeling: p.feeling || '',
        occasions: p.occasions || '',
        theme_preset: p.theme_preset || 'auto',
        theme_color: p.theme_color || '',
        photo_2: nonNotesPhotos[1] || '',
        photo_3: nonNotesPhotos[2] || '',
        photo_4: nonNotesPhotos[3] || '',
        photo_5: notesUrl || 'AUTO',
        featured: p.featured ? 'YES' : 'NO',
        is_active: p.is_active !== false ? 'YES' : 'NO',
        slug: p.slug || ''
      };

      if (useSizeMatrix) {
        const varByKey = new Map();
        for (const v of vars) {
          varByKey.set(normalizeSizeLabelKey(v.label), v);
        }
        const fixedSizes = CATEGORY_FIXED_SIZES[targetCat] || [];
        fixedSizes.forEach((sz) => {
          const matchedVar = varByKey.get(sz.key);
          if (matchedVar) {
            const coverImg =
              matchedVar.image_url ||
              (vars.length === 1 || sz.isPrimary ? p.image_url || nonNotesPhotos[0] || '' : '');
            rowObj[`sz_${sz.key}_photo`] = coverImg;
            rowObj[`sz_${sz.key}_price`] = matchedVar.price ?? '';
            rowObj[`sz_${sz.key}_mrp`] = matchedVar.compare_at_price ?? '';
            rowObj[`sz_${sz.key}_stock`] = matchedVar.stock ?? '';
          } else {
            rowObj[`sz_${sz.key}_photo`] = '';
            rowObj[`sz_${sz.key}_price`] = '';
            rowObj[`sz_${sz.key}_mrp`] = '';
            rowObj[`sz_${sz.key}_stock`] = '';
          }
        });
      } else {
        Object.assign(rowObj, {
          v1_label: vars[0]?.label || '',
          v1_price: vars[0]?.price ?? '',
          v1_mrp: vars[0]?.compare_at_price ?? '',
          v1_stock: vars[0]?.stock ?? '',
          v1_sku: vars[0]?.sku || '',
          v2_label: vars[1]?.label || '',
          v2_price: vars[1]?.price ?? '',
          v2_mrp: vars[1]?.compare_at_price ?? '',
          v2_stock: vars[1]?.stock ?? '',
          v2_sku: vars[1]?.sku || '',
          v3_label: vars[2]?.label || '',
          v3_price: vars[2]?.price ?? '',
          v3_mrp: vars[2]?.compare_at_price ?? '',
          v3_stock: vars[2]?.stock ?? '',
          v3_sku: vars[2]?.sku || '',
          photo_1: nonNotesPhotos[0] || ''
        });
      }

      sheet.addRow(rowObj);
    });
  } else if (useSizeMatrix) {
    const fixedSizes = CATEGORY_FIXED_SIZES[targetCat] || [];
    const exObj = {
      sr_no: 1,
      name: catDefaults.exampleName,
      category: targetCat,
      format_label: catDefaults.format_label,
      badge: 'New Arrival',
      short_notes: catDefaults.short_notes,
      description: catDefaults.description,
      top_notes: catDefaults.top_notes,
      heart_notes: catDefaults.heart_notes,
      base_notes: catDefaults.base_notes,
      feeling: catDefaults.feeling,
      occasions: catDefaults.occasions,
      theme_preset: 'auto',
      theme_color: '',
      featured: 'YES',
      is_active: 'YES',
      slug: '',
      photo_2: 'Name_2.jpg or 1_2.jpg',
      photo_3: 'Name_3.jpg or 1_3.jpg',
      photo_4: 'Name_4.jpg or 1_4.jpg',
      photo_5: 'AUTO'
    };

    fixedSizes.forEach((sz, sIdx) => {
      const exVar = catDefaults.variants?.[sIdx];
      const tokenNoSpace = sz.label.replace(/\s+/g, '');
      const isLastOptional = fixedSizes.length >= 4 && sIdx === fixedSizes.length - 1;
      exObj[`sz_${sz.key}_photo`] = isLastOptional
        ? `(Leave blank to SKIP ${sz.label})`
        : `Name_${tokenNoSpace}.jpg or 1_${tokenNoSpace}.jpg`;
      exObj[`sz_${sz.key}_price`] = isLastOptional ? '' : (exVar?.price ?? sz.defaultPrice ?? '');
      exObj[`sz_${sz.key}_mrp`] = exVar?.compare_at_price || '';
      exObj[`sz_${sz.key}_stock`] = sz.defaultStock ?? 50;
    });

    const exRow = sheet.addRow(exObj);
    exRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFFF7ED' }
      };
      cell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF7C2D12' } };
    });

    // Rows 3..12: Pre-numbered 1..10 ready-to-fill rows (no size label typing required!)
    for (let i = 1; i <= 10; i += 1) {
      const blankRow = {
        sr_no: i,
        name: '',
        category: targetCat,
        format_label: catDefaults.format_label,
        badge: '',
        short_notes: '',
        description: '',
        top_notes: '',
        heart_notes: '',
        base_notes: '',
        feeling: '',
        occasions: targetCat === 'car_freshener' ? 'Daily Drive, Gifting' : 'Daily Wear',
        theme_preset: 'auto',
        theme_color: '',
        featured: 'YES',
        is_active: 'YES',
        slug: '',
        photo_2: '',
        photo_3: '',
        photo_4: '',
        photo_5: 'AUTO'
      };
      fixedSizes.forEach((sz) => {
        blankRow[`sz_${sz.key}_photo`] = '';
        blankRow[`sz_${sz.key}_price`] = sz.defaultPrice !== '' ? sz.defaultPrice : '';
        blankRow[`sz_${sz.key}_mrp`] = '';
        blankRow[`sz_${sz.key}_stock`] = sz.defaultStock ?? 50;
      });
      sheet.addRow(blankRow);
    }
  } else {
    // Legacy All-Categories template
    const exVars = catDefaults.variants;
    const exRow = sheet.addRow({
      sr_no: 1,
      name: catDefaults.exampleName,
      category: targetCat,
      format_label: catDefaults.format_label,
      badge: 'New Arrival',
      short_notes: catDefaults.short_notes,
      description: catDefaults.description,
      top_notes: catDefaults.top_notes,
      heart_notes: catDefaults.heart_notes,
      base_notes: catDefaults.base_notes,
      feeling: catDefaults.feeling,
      occasions: catDefaults.occasions,
      theme_preset: 'auto',
      theme_color: '',
      v1_label: exVars[0]?.label || '',
      v1_price: exVars[0]?.price || '',
      v1_mrp: exVars[0]?.compare_at_price || '',
      v1_stock: exVars[0]?.stock || 50,
      v1_sku: '',
      v2_label: exVars[1]?.label || '',
      v2_price: exVars[1]?.price || '',
      v2_mrp: exVars[1]?.compare_at_price || '',
      v2_stock: exVars[1]?.stock || '',
      v2_sku: '',
      v3_label: exVars[2]?.label || '',
      v3_price: exVars[2]?.price || '',
      v3_mrp: exVars[2]?.compare_at_price || '',
      v3_stock: exVars[2]?.stock || '',
      v3_sku: '',
      photo_1: 'Leave blank to auto-match from folder (e.g. Name_1.jpg or 1_1.jpg)',
      photo_2: 'Name_2.jpg or 1_2.jpg',
      photo_3: 'Name_3.jpg or 1_3.jpg',
      photo_4: 'Name_4.jpg or 1_4.jpg',
      photo_5: 'AUTO',
      featured: 'YES',
      is_active: 'YES',
      slug: ''
    });
    exRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFFF7ED' }
      };
      cell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF7C2D12' } };
    });

    for (let i = 1; i <= 10; i += 1) {
      sheet.addRow({
        sr_no: i,
        name: '',
        category: targetCat,
        format_label: catDefaults.format_label,
        badge: '',
        short_notes: '',
        description: '',
        top_notes: '',
        heart_notes: '',
        base_notes: '',
        feeling: '',
        occasions: 'Daily Wear',
        theme_preset: 'auto',
        theme_color: '',
        v1_label: exVars[0]?.label || '',
        v1_price: '',
        v1_mrp: '',
        v1_stock: exVars[0]?.stock || 50,
        v1_sku: '',
        v2_label: exVars[1]?.label || '',
        v2_price: '',
        v2_mrp: '',
        v2_stock: exVars[1] ? exVars[1].stock : '',
        v2_sku: '',
        v3_label: exVars[2]?.label || '',
        v3_price: '',
        v3_mrp: '',
        v3_stock: exVars[2] ? exVars[2].stock : '',
        v3_sku: '',
        photo_1: '',
        photo_2: '',
        photo_3: '',
        photo_4: '',
        photo_5: 'AUTO',
        featured: 'YES',
        is_active: 'YES',
        slug: ''
      });
    }
  }

  // Dynamic Excel dropdown validations looked up by column key
  const colIndexByKey = new Map();
  activeCols.forEach((c, i) => colIndexByKey.set(c.key, getColumnLetter(i + 1)));

  const catList = `"${CATEGORY_OPTIONS.map((o) => o.value).join(',')}"`;
  const badgeList = `"${BADGE_PRESETS.filter(Boolean).join(',')}"`;
  const themeList = `"${PRODUCT_THEME_OPTIONS.map((o) => o.value).join(',')}"`;
  const yesNoList = '"YES,NO"';

  const maxValidationRow = Math.max(100, sheet.rowCount + 30);
  const catCol = colIndexByKey.get('category');
  const badgeCol = colIndexByKey.get('badge');
  const themeCol = colIndexByKey.get('theme_preset');
  const featCol = colIndexByKey.get('featured');
  const activeCol = colIndexByKey.get('is_active');

  for (let r = 2; r <= maxValidationRow; r += 1) {
    if (catCol) sheet.getCell(`${catCol}${r}`).dataValidation = { type: 'list', allowBlank: false, formulae: [catList] };
    if (badgeCol) sheet.getCell(`${badgeCol}${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [badgeList] };
    if (themeCol) sheet.getCell(`${themeCol}${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [themeList] };
    if (featCol) sheet.getCell(`${featCol}${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [yesNoList] };
    if (activeCol) sheet.getCell(`${activeCol}${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [yesNoList] };
  }

  // Guide Sheet (Sheet 2)
  const guide = wb.addWorksheet('Photo & Bulk Guide');
  guide.columns = [
    { header: 'Step', width: 18 },
    { header: 'Instructions (Universal Fragrance Smart Size-Photo Listing)', width: 96 }
  ];
  guide.getRow(1).font = { bold: true, size: 12 };
  const guideRows = [
    ['1. Fill Once Per Scent', 'Row 2 ("Example - ...") sirf reference ke liye hai — Row 3 se apna product ek hi baar bharein (copy-paste karne ki zaroorat nahi).'],
    ['2. Smart Size Photo Rule', 'End me 3 ml / 6 ml / 12 ml / 15 ml ke alag Photo columns hain. Jis size me photo milega sirf wahi size website par list hoga; jo blank chhoda (e.g. 15 ml) wo automatic skip ho jayega!'],
    ['3. Shared Photos 2–5', 'Photo 2 (Usage), Photo 3 (Detail), Photo 4 (Lifestyle) ek hi baar dalein — wo sabhi active sizes me common rahengi. Photo 5 (Notes Chart) AUTO banega.'],
    ['4. Folder Naming (Zero Typing)', 'Photo folder me images is tarah save karein:'],
    ['   Size Cover Photos', 'Blue Water_3ml.jpg, Blue Water_6ml.jpg, Blue Water_12ml.jpg (ya 1_3ml.jpg, 1_6ml.jpg, 1_12ml.jpg).'],
    ['   Shared Photos 2–4', 'Blue Water_2.jpg, Blue Water_3.jpg, Blue Water_4.jpg (ya 1_2.jpg, 1_3.jpg, 1_4.jpg).'],
    ['5. Direct Excel Photos', 'Aap chahein toh seedha Excel ke size Photo cell me image paste/insert kar dein ya exact filename likh dein.'],
    ['6. Update Existing', '"Export Existing" sheet me Existing Slug bhara hota hai — naye size photos bhar kar re-upload karne par puraane products bina duplicate bane update honge.']
  ];
  guideRows.forEach((gr) => guide.addRow(gr));

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const catSlug = (CATEGORY_LABELS[category] || category || 'all')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const fileName =
    mode === 'export'
      ? `universal-fragrance-existing-${catSlug}-${new Date().toISOString().slice(0, 10)}.xlsx`
      : `universal-fragrance-${catSlug}-bulk-template.xlsx`;
  triggerBlobDownload(blob, fileName);
}

function cellToString(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    if (val.text !== undefined) return String(val.text).trim();
    if (Array.isArray(val.richText)) return val.richText.map((r) => r.text).join('').trim();
    if (val.result !== undefined) return String(val.result).trim();
    return '';
  }
  return String(val).trim();
}

function parseBoolYesNo(val, fallback = true) {
  const s = cellToString(val).toUpperCase();
  if (!s) return fallback;
  if (['NO', 'FALSE', '0', 'N', 'HIDDEN'].includes(s)) return false;
  if (['YES', 'TRUE', '1', 'Y', 'ACTIVE'].includes(s)) return true;
  return fallback;
}

function normalizeHeaderToken(h) {
  return String(h || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const HEADER_ALIASES = {
  srno: 'sr_no',
  productname: 'name',
  name: 'name',
  category: 'category',
  producttype: 'category',
  formatlabel: 'format_label',
  format: 'format_label',
  badge: 'badge',
  shortnotes: 'short_notes',
  scentfamily: 'short_notes',
  description: 'description',
  shortdescription: 'description',
  topnotes: 'top_notes',
  heartnotes: 'heart_notes',
  midnotes: 'heart_notes',
  basenotes: 'base_notes',
  feelingmood: 'feeling',
  feeling: 'feeling',
  occasionscommaseparated: 'occasions',
  occasions: 'occasions',
  themepreset: 'theme_preset',
  themehexcolor: 'theme_color',
  themecolor: 'theme_color',
  size1label: 'v1_label',
  size1price: 'v1_price',
  size1priceinr: 'v1_price',
  size1mrp: 'v1_mrp',
  size1mrpinr: 'v1_mrp',
  size1stock: 'v1_stock',
  size1sku: 'v1_sku',
  size2label: 'v2_label',
  size2price: 'v2_price',
  size2priceinr: 'v2_price',
  size2mrp: 'v2_mrp',
  size2mrpinr: 'v2_mrp',
  size2stock: 'v2_stock',
  size2sku: 'v2_sku',
  size3label: 'v3_label',
  size3price: 'v3_price',
  size3priceinr: 'v3_price',
  size3mrp: 'v3_mrp',
  size3mrpinr: 'v3_mrp',
  size3stock: 'v3_stock',
  size3sku: 'v3_sku',
  photo1cover: 'photo_1',
  photo1: 'photo_1',
  photo2usage: 'photo_2',
  photo2usageshared: 'photo_2',
  photo2usagesecondary: 'photo_2',
  photo2: 'photo_2',
  photo3detail: 'photo_3',
  photo3detailshared: 'photo_3',
  photo3: 'photo_3',
  photo4lifestyle: 'photo_4',
  photo4lifestyleshared: 'photo_4',
  photo4lifestylepack: 'photo_4',
  photo4: 'photo_4',
  photo5autonoteschart: 'photo_5',
  photo5: 'photo_5',
  featuredyesno: 'featured',
  featured: 'featured',
  activeyesno: 'is_active',
  active: 'is_active',
  existingslugleaveblankfornew: 'slug',
  slugupdatekey: 'slug',
  slug: 'slug'
};

/**
 * Matches dynamic fixed-size headers like:
 *   "3 ml Cover Photo" -> { sizeKey: "3_ml", label: "3 ml", field: "photo" }
 *   "12 ml Price (₹)"  -> { sizeKey: "12_ml", label: "12 ml", field: "price" }
 *   "15 ml MRP"        -> { sizeKey: "15_ml", label: "15 ml", field: "mrp" }
 *   "6 ml Stock"       -> { sizeKey: "6_ml", label: "6 ml", field: "stock" }
 */
function parseFixedSizeHeader(headerText) {
  const m = String(headerText || '')
    .trim()
    .match(/^(\d+(?:\.\d+)?)\s*(ml|gm|g|oz)\s+(.+)$/i);
  if (!m) return null;
  const sizeKey = normalizeSizeLabelKey(`${m[1]} ${m[2]}`);
  const label = normalizeSizeDisplayLabel(sizeKey);
  const tail = m[3].toLowerCase().replace(/[^a-z0-9]+/g, '');
  let field = '';
  if (tail.includes('photo') || tail.includes('cover') || tail.includes('image')) field = 'photo';
  else if (tail.includes('price')) field = 'price';
  else if (tail.includes('mrp') || tail.includes('compare')) field = 'mrp';
  else if (tail.includes('stock') || tail.includes('qty')) field = 'stock';
  else if (tail.includes('sku')) field = 'sku';
  if (!field) return null;
  return { sizeKey, label, field };
}

function isInstructionPlaceholder(val) {
  const low = String(val || '').trim().toLowerCase();
  if (!low) return true;
  return (
    low.includes('leave blank') ||
    low.startsWith('(leave blank') ||
    low.includes('auto-match from folder') ||
    /^name_[234]\.jpg/i.test(low) ||
    /^name_\d+(ml|gm)\./i.test(low)
  );
}

export function normalizeCategoryValue(raw, fallback = 'attar') {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return fallback;
  if (s.includes('solid') || s.includes('balm')) return 'solid_perfume';
  if (s.includes('car') || s.includes('diffuser')) return 'car_freshener';
  if (s.includes('attar') || s.includes('oil')) return 'attar';
  if (s.includes('perfume') || s.includes('edp') || s.includes('spray')) return 'perfume';
  if (['perfume', 'attar', 'solid_perfume', 'car_freshener'].includes(s)) return s;
  return fallback;
}

export async function parseProductsExcelFile(arrayBuffer, defaultCategory = 'attar') {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(arrayBuffer);
  const sheet = wb.getWorksheet('Products') || wb.worksheets[0];
  if (!sheet) {
    throw new Error('No worksheet found inside this Excel file.');
  }

  const colToKey = new Map();
  const dynamicSizeCols = new Map(); // colNumber -> { sizeKey, label, field }
  const discoveredFixedSizes = [];
  const seenSizeKeys = new Set();

  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell, colNumber) => {
    const headerText = cellToString(cell.value);
    const szMeta = parseFixedSizeHeader(headerText);
    if (szMeta) {
      const key = `sz_${szMeta.sizeKey}_${szMeta.field}`;
      colToKey.set(colNumber, key);
      dynamicSizeCols.set(colNumber, szMeta);
      if (!seenSizeKeys.has(szMeta.sizeKey)) {
        seenSizeKeys.add(szMeta.sizeKey);
        discoveredFixedSizes.push({ sizeKey: szMeta.sizeKey, label: szMeta.label });
      }
      return;
    }
    const token = normalizeHeaderToken(headerText);
    const mapped = HEADER_ALIASES[token];
    if (mapped) {
      colToKey.set(colNumber, mapped);
    }
  });

  if (!colToKey.size) {
    BULK_EXCEL_COLUMNS.forEach((col, i) => {
      colToKey.set(i + 1, col.key);
    });
  }

  const hasFixedSizeMatrixColumns = discoveredFixedSizes.length > 0;

  // Extract embedded Excel cell images (row -> key -> File) for BOTH photo_* and sz_*_photo
  const embeddedByRowCol = new Map();
  try {
    const images = sheet.getImages ? sheet.getImages() : [];
    for (const imgRef of images) {
      const imgData = wb.getImage(imgRef.imageId);
      if (!imgData?.buffer) continue;
      const row1 = Math.floor(imgRef.range?.tl?.nativeRow ?? -1) + 1;
      const col1 = Math.floor(imgRef.range?.tl?.nativeCol ?? -1) + 1;
      const key = colToKey.get(col1);
      if (!row1 || !key || (!key.startsWith('photo_') && !key.endsWith('_photo'))) continue;
      const ext = imgData.extension || 'png';
      const blob = new Blob([imgData.buffer], { type: `image/${ext === 'jpg' ? 'jpeg' : ext}` });
      const file = new File([blob], `excel-r${row1}-${key}.${ext}`, { type: blob.type });
      if (!embeddedByRowCol.has(row1)) embeddedByRowCol.set(row1, {});
      embeddedByRowCol.get(row1)[key] = file;
    }
  } catch {
    // Ignore embedded image extraction errors gracefully
  }

  const isUrlOrPath = (v) => /^(https?:\/\/|\/images\/|\/uploads\/)/i.test(String(v || '').trim());
  const sanitizePhotoRef = (val) => (isInstructionPlaceholder(val) ? '' : String(val || '').trim());

  const parsedRows = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const raw = {};
    colToKey.forEach((key, colNumber) => {
      raw[key] = cellToString(row.getCell(colNumber).value);
    });

    const rowEmbedded = embeddedByRowCol.get(rowNumber) || {};
    const name = raw.name || '';
    const hasEmbeddedAny = Object.keys(rowEmbedded).length > 0;
    const hasMatrixPhotoText = discoveredFixedSizes.some(
      (sz) => Boolean(sanitizePhotoRef(raw[`sz_${sz.sizeKey}_photo`]))
    );
    const isEmptyBlankRow =
      !name &&
      !raw.short_notes &&
      !raw.v1_price &&
      !raw.top_notes &&
      !raw.slug &&
      !hasEmbeddedAny &&
      !hasMatrixPhotoText;
    if (isEmptyBlankRow) return;

    const category = normalizeCategoryValue(
      raw.category,
      defaultCategory === 'all' ? 'attar' : defaultCategory
    );
    const catDefaults = CATEGORY_TEMPLATE_DEFAULTS[category] || CATEGORY_TEMPLATE_DEFAULTS.attar;

    const sharedPhotoInputs = [
      sanitizePhotoRef(raw.photo_1),
      sanitizePhotoRef(raw.photo_2),
      sanitizePhotoRef(raw.photo_3),
      sanitizePhotoRef(raw.photo_4)
    ];

    let rawSizeSlots = [];
    let legacyVariants = [];

    if (hasFixedSizeMatrixColumns) {
      // Combine category preset sizes with any custom ML columns discovered in the header
      const presetSlots = CATEGORY_FIXED_SIZES[category] || [];
      const combinedOrder = [];
      const addedKeys = new Set();

      presetSlots.forEach((ps) => {
        if (!addedKeys.has(ps.key)) {
          addedKeys.add(ps.key);
          combinedOrder.push({
            sizeKey: ps.key,
            label: ps.label,
            tokens: ps.tokens,
            isPrimary: Boolean(ps.isPrimary),
            defaultStock: ps.defaultStock ?? 50
          });
        }
      });
      discoveredFixedSizes.forEach((ds) => {
        if (!addedKeys.has(ds.sizeKey)) {
          addedKeys.add(ds.sizeKey);
          combinedOrder.push({
            sizeKey: ds.sizeKey,
            label: ds.label,
            tokens: [ds.label.toLowerCase().replace(/\s+/g, ''), ds.label.toLowerCase()],
            isPrimary: false,
            defaultStock: 50
          });
        }
      });

      rawSizeSlots = combinedOrder.map((sz) => {
        const photoRaw = sanitizePhotoRef(raw[`sz_${sz.sizeKey}_photo`]);
        const embeddedFile = rowEmbedded[`sz_${sz.sizeKey}_photo`] || null;
        const priceStr = raw[`sz_${sz.sizeKey}_price`];
        const mrpStr = raw[`sz_${sz.sizeKey}_mrp`];
        const stockStr = raw[`sz_${sz.sizeKey}_stock`];
        const skuStr = raw[`sz_${sz.sizeKey}_sku`] || '';

        const priceNum = priceStr !== '' && priceStr !== undefined
          ? Number(String(priceStr).replace(/[^0-9.]/g, '')) || 0
          : '';
        const mrpNum = mrpStr !== '' && mrpStr !== undefined
          ? Number(String(mrpStr).replace(/[^0-9.]/g, '')) || ''
          : '';
        const stockNum =
          stockStr !== '' && stockStr !== undefined
            ? Math.max(0, parseInt(String(stockStr).replace(/[^0-9]/g, ''), 10) || 0)
            : sz.defaultStock;

        const photoUrl = isUrlOrPath(photoRaw) ? photoRaw : '';
        const photoPreviewUrl = embeddedFile
          ? URL.createObjectURL(embeddedFile)
          : photoUrl;

        return {
          sizeKey: sz.sizeKey,
          label: sz.label,
          tokens: sz.tokens,
          isPrimary: sz.isPrimary,
          photoInput: photoRaw,
          photoFile: embeddedFile,
          photoUrl,
          photoPreviewUrl,
          price: priceNum,
          compare_at_price: mrpNum,
          stock: stockNum,
          sku: skuStr,
          hasExplicitPrice: Number(priceNum) > 0
        };
      });
    } else {
      // Legacy Size 1..3 sheet (e.g. All Categories mode) — also promote into sizeSlots when possible
      for (const idx of [1, 2, 3]) {
        const label = raw[`v${idx}_label`];
        const priceStr = raw[`v${idx}_price`];
        const mrpStr = raw[`v${idx}_mrp`];
        const stockStr = raw[`v${idx}_stock`];
        const skuStr = raw[`v${idx}_sku`] || '';
        if (label || priceStr) {
          const priceNum = Number(String(priceStr || '').replace(/[^0-9.]/g, '')) || 0;
          const mrpNum = Number(String(mrpStr || '').replace(/[^0-9.]/g, '')) || '';
          const stockNum =
            stockStr !== '' ? Math.max(0, parseInt(String(stockStr).replace(/[^0-9]/g, ''), 10) || 0) : 50;
          legacyVariants.push({
            label: label || (idx === 1 ? catDefaults.variants[0]?.label || 'Standard' : `Size ${idx}`),
            price: priceNum,
            compare_at_price: mrpNum || '',
            stock: stockNum,
            sku: skuStr,
            image_url: ''
          });
        }
      }
      if (!legacyVariants.length && catDefaults.variants[0]) {
        legacyVariants.push({ ...catDefaults.variants[0], price: 0 });
      }
      const baseSlots = buildSizeSlotsForCategory(category, false);
      const byKey = new Map(legacyVariants.map((lv) => [normalizeSizeLabelKey(lv.label), lv]));
      rawSizeSlots = baseSlots.map((slot, sIdx) => {
        const matchedLv = byKey.get(slot.sizeKey);
        const embeddedCover = sIdx === 0 || slot.isPrimary ? rowEmbedded.photo_1 || null : null;
        const legacyCoverInput = sIdx === 0 || slot.isPrimary ? sharedPhotoInputs[0] : '';
        const photoUrl = isUrlOrPath(legacyCoverInput) ? legacyCoverInput : '';
        return {
          ...slot,
          photoInput: legacyCoverInput,
          photoFile: embeddedCover,
          photoUrl,
          photoPreviewUrl: embeddedCover ? URL.createObjectURL(embeddedCover) : photoUrl,
          price: matchedLv ? matchedLv.price : '',
          compare_at_price: matchedLv ? matchedLv.compare_at_price : '',
          stock: matchedLv ? matchedLv.stock : slot.stock,
          sku: matchedLv ? matchedLv.sku : '',
          hasExplicitPrice: Boolean(matchedLv && Number(matchedLv.price) > 0)
        };
      });
    }

    const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSizeSlots, legacyVariants);
    const isExampleRow = /^example\s*[-:]/i.test(name);
    const photo5Raw = String(raw.photo_5 || '').trim();

    parsedRows.push({
      rowKey: `row-${rowNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      excelRowNumber: rowNumber,
      sr_no: raw.sr_no || String(parsedRows.length + 1),
      slug: raw.slug || '',
      name,
      category,
      format_label: raw.format_label || catDefaults.format_label,
      badge: raw.badge || '',
      short_notes: raw.short_notes || '',
      description: raw.description || '',
      top_notes: raw.top_notes || '',
      heart_notes: raw.heart_notes || '',
      base_notes: raw.base_notes || '',
      feeling: raw.feeling || '',
      occasions: raw.occasions || (category === 'car_freshener' ? 'Daily Drive, Gifting' : 'Daily Wear'),
      theme_preset: raw.theme_preset || 'auto',
      theme_color: raw.theme_color || '',
      hasSizeMatrix: true,
      sizeSlots,
      variants,
      photoInputs: sharedPhotoInputs,
      photoFiles: [
        rowEmbedded.photo_1 || null,
        rowEmbedded.photo_2 || null,
        rowEmbedded.photo_3 || null,
        rowEmbedded.photo_4 || null
      ],
      photoUrls: [
        isUrlOrPath(sharedPhotoInputs[0]) ? sharedPhotoInputs[0] : '',
        isUrlOrPath(sharedPhotoInputs[1]) ? sharedPhotoInputs[1] : '',
        isUrlOrPath(sharedPhotoInputs[2]) ? sharedPhotoInputs[2] : '',
        isUrlOrPath(sharedPhotoInputs[3]) ? sharedPhotoInputs[3] : ''
      ],
      photoPreviewUrls: [
        rowEmbedded.photo_1 ? URL.createObjectURL(rowEmbedded.photo_1) : isUrlOrPath(sharedPhotoInputs[0]) ? sharedPhotoInputs[0] : '',
        rowEmbedded.photo_2 ? URL.createObjectURL(rowEmbedded.photo_2) : isUrlOrPath(sharedPhotoInputs[1]) ? sharedPhotoInputs[1] : '',
        rowEmbedded.photo_3 ? URL.createObjectURL(rowEmbedded.photo_3) : isUrlOrPath(sharedPhotoInputs[2]) ? sharedPhotoInputs[2] : '',
        rowEmbedded.photo_4 ? URL.createObjectURL(rowEmbedded.photo_4) : isUrlOrPath(sharedPhotoInputs[3]) ? sharedPhotoInputs[3] : ''
      ],
      photo_5_url: isUrlOrPath(photo5Raw) ? photo5Raw : '',
      autoGenerateNotesPhoto: photo5Raw.toUpperCase() !== 'NONE' && photo5Raw.toUpperCase() !== 'SKIP',
      featured: parseBoolYesNo(raw.featured, true),
      is_active: parseBoolYesNo(raw.is_active, true),
      selected: !isExampleRow,
      isExampleRow
    });
  });

  return parsedRows;
}

function normalizeToken(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeCompact(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[^a-z0-9]+/g, '');
}

function escapeRegExp(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Matches folder images cleanly to:
 *  - Size-specific cover photo slots (`Blue Water_3ml.jpg`, `Blue Water_6ml.jpg`, `1_12ml.png`, or filename typed in Excel)
 *  - Shared gallery Photos 2..4 (`Blue Water_2.jpg`, `1_2.jpg`, ... or filename typed in Excel)
 *  - Generic `Blue Water_1.jpg` / `Blue Water.jpg` fallback onto primary size if no `_ml` photos exist
 * Automatically re-evaluates which sizes should be active vs skipped!
 */
export function matchFolderPhotosToRows(rows = [], folderFiles = []) {
  if (!folderFiles.length) return rows;

  const imageFiles = folderFiles.filter((f) => {
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    return (
      f.type?.startsWith('image/') ||
      ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'heic'].includes(ext)
    );
  });

  if (!imageFiles.length) return rows;

  const byFullName = new Map();
  const byStem = new Map();
  const parsedFiles = imageFiles.map((file) => {
    const lowerName = file.name.toLowerCase();
    const stemRaw = lowerName.replace(/\.[^.]+$/, '');
    const stemToken = normalizeToken(stemRaw);
    const stemCompact = normalizeCompact(stemRaw);
    byFullName.set(lowerName, file);
    if (!byStem.has(stemRaw)) byStem.set(stemRaw, file);
    return { file, lowerName, stemRaw, stemToken, stemCompact };
  });

  const findExplicitRef = (cellRef) => {
    const ref = String(cellRef || '').trim();
    if (!ref || /^(https?:\/\/|\/images\/|\/uploads\/)/i.test(ref)) return null;
    const refLower = ref.toLowerCase();
    const refStem = refLower.replace(/\.[^.]+$/, '');
    return byFullName.get(refLower) || byStem.get(refLower) || byStem.get(refStem) || null;
  };

  return rows.map((row) => {
    const nextFiles = [...(row.photoFiles || [null, null, null, null])];
    const nextPreviews = [...(row.photoPreviewUrls || ['', '', '', ''])];

    const nameToken = normalizeToken(row.name);
    const nameCompact = normalizeCompact(row.name);
    const srRaw = String(row.sr_no || '').trim();
    const srDigits = srRaw.replace(/^0+/, '') || srRaw;

    // 1. Match shared slots (Photo 1 generic + Photo 2..4)
    for (let idx = 0; idx < 4; idx += 1) {
      const slot = idx + 1;
      let matched = findExplicitRef(row.photoInputs?.[idx]);

      if (!matched && nameToken) {
        const nameRegex = new RegExp(`^${escapeRegExp(nameToken)}\\s+0?${slot}$`);
        const compactRegex = new RegExp(`^${escapeRegExp(nameCompact)}0?${slot}$`);
        matched =
          parsedFiles.find((f) => nameRegex.test(f.stemToken))?.file ||
          parsedFiles.find((f) => compactRegex.test(f.stemCompact))?.file ||
          (slot === 1
            ? parsedFiles.find((f) => f.stemToken === nameToken || f.stemCompact === nameCompact)?.file
            : null) ||
          null;
      }

      if (!matched && srDigits) {
        const srRegex = new RegExp(`^0*${escapeRegExp(srDigits)}[_\\s-]+0?${slot}$`);
        matched =
          parsedFiles.find((f) => srRegex.test(f.stemRaw))?.file ||
          parsedFiles.find((f) => new RegExp(`^0*${escapeRegExp(srDigits)}\\s+0?${slot}$`).test(f.stemToken))?.file ||
          null;
      }

      if (matched) {
        nextFiles[idx] = matched;
        nextPreviews[idx] = URL.createObjectURL(matched);
      }
    }

    // 2. Match per-size cover photo slots (`Blue Water_3ml.jpg`, `Blue Water_6ml.jpg`, `1_12ml.jpg`, etc.)
    let matchedAnySizeSpecific = false;
    const rawSizeSlots = (row.sizeSlots || []).map((sz) => {
      let matched = findExplicitRef(sz.photoInput);

      const compactUnit = normalizeCompact(sz.label); // e.g. "3ml", "12ml", "12gm"
      const spacedUnit = normalizeToken(sz.label); // e.g. "3 ml", "12 ml"

      if (!matched && nameToken && compactUnit) {
        const compactPatterns = [
          new RegExp(`^${escapeRegExp(nameCompact)}${escapeRegExp(compactUnit)}(?:_?1)?$`),
          new RegExp(`^${escapeRegExp(compactUnit)}${escapeRegExp(nameCompact)}$`)
        ];
        const tokenPatterns = [
          new RegExp(`^${escapeRegExp(nameToken)}\\s+(?:${escapeRegExp(compactUnit)}|${escapeRegExp(spacedUnit)})(?:\\s+1)?$`),
          new RegExp(`^(?:${escapeRegExp(compactUnit)}|${escapeRegExp(spacedUnit)})\\s+${escapeRegExp(nameToken)}$`)
        ];
        matched =
          parsedFiles.find((f) => tokenPatterns.some((rx) => rx.test(f.stemToken)))?.file ||
          parsedFiles.find((f) => compactPatterns.some((rx) => rx.test(f.stemCompact)))?.file ||
          null;
      }

      if (!matched && srDigits && compactUnit) {
        const srSizePatterns = [
          new RegExp(`^0*${escapeRegExp(srDigits)}[_\\s-]+${escapeRegExp(compactUnit)}(?:[_\\s-]+1)?$`),
          new RegExp(`^0*${escapeRegExp(srDigits)}[_\\s-]+${escapeRegExp(spacedUnit)}$`)
        ];
        matched =
          parsedFiles.find((f) => srSizePatterns.some((rx) => rx.test(f.stemRaw)))?.file ||
          parsedFiles.find((f) => new RegExp(`^0*${escapeRegExp(srDigits)}\\s+(?:${escapeRegExp(compactUnit)}|${escapeRegExp(spacedUnit)})$`).test(f.stemToken))?.file ||
          null;
      }

      if (matched) {
        matchedAnySizeSpecific = true;
        return {
          ...sz,
          photoFile: matched,
          photoPreviewUrl: URL.createObjectURL(matched)
        };
      }
      return sz;
    });

    // If user only supplied generic `Name_1.jpg` / `Name.jpg` with NO `_ml` photos anywhere on the row,
    // bind that cover cleanly onto the category's primary size (or first size).
    const anyExistingSlotPhoto = rawSizeSlots.some(
      (s) => s.photoFile || s.photoUrl || (s.photoInput && !isInstructionPlaceholder(s.photoInput))
    );
    if (!matchedAnySizeSpecific && !anyExistingSlotPhoto && nextFiles[0] && rawSizeSlots.length > 0) {
      const targetIdx = Math.max(0, rawSizeSlots.findIndex((s) => s.isPrimary));
      rawSizeSlots[targetIdx] = {
        ...rawSizeSlots[targetIdx],
        photoFile: nextFiles[0],
        photoPreviewUrl: nextPreviews[0]
      };
    }

    const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSizeSlots, row.variants);

    return {
      ...row,
      sizeSlots,
      variants,
      photoFiles: nextFiles,
      photoPreviewUrls: nextPreviews
    };
  });
}

export function attachSizeSlotPhotoInRow(row, sizeKey, file) {
  const preview = URL.createObjectURL(file);
  const rawSlots = (row.sizeSlots || []).map((s) =>
    s.sizeKey === sizeKey
      ? { ...s, photoFile: file, photoPreviewUrl: preview, manualOverride: true }
      : s
  );
  const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSlots, row.variants);
  return { ...row, sizeSlots, variants };
}

export function clearSizeSlotPhotoInRow(row, sizeKey) {
  const rawSlots = (row.sizeSlots || []).map((s) =>
    s.sizeKey === sizeKey
      ? { ...s, photoFile: null, photoUrl: '', photoInput: '', photoPreviewUrl: '', manualOverride: false }
      : s
  );
  const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSlots, row.variants);
  return { ...row, sizeSlots, variants };
}

export function toggleSizeSlotInRow(row, sizeKey, forceActive) {
  const rawSlots = (row.sizeSlots || []).map((s) => {
    if (s.sizeKey !== sizeKey) return s;
    const nextState = typeof forceActive === 'boolean' ? forceActive : !s.active;
    return { ...s, manualOverride: nextState };
  });
  const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSlots, row.variants);
  return { ...row, sizeSlots, variants };
}

export function updateSizeSlotFieldInRow(row, sizeKey, field, value) {
  const rawSlots = (row.sizeSlots || []).map((s) => {
    if (s.sizeKey !== sizeKey) return s;
    const updated = { ...s, [field]: value };
    if (field === 'price') {
      updated.hasExplicitPrice = Number(value) > 0;
    }
    return updated;
  });
  const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSlots, row.variants);
  return { ...row, sizeSlots, variants };
}

export function switchRowCategoryWithSlots(row, nextCategory) {
  const catDefaults = CATEGORY_TEMPLATE_DEFAULTS[nextCategory] || CATEGORY_TEMPLATE_DEFAULTS.attar;
  const rawSlots = buildSizeSlotsForCategory(nextCategory, true).map((s) => ({
    ...s,
    hasExplicitPrice: Number(s.price) > 0
  }));
  const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSlots, []);
  return {
    ...row,
    category: nextCategory,
    format_label: row.format_label || catDefaults.format_label,
    sizeSlots,
    variants
  };
}

export function applyQuickPricesToRows(rows = [], priceMap = {}, stockMap = {}) {
  return rows.map((row) => {
    if (!row.selected || !row.sizeSlots?.length) return row;
    const rawSlots = row.sizeSlots.map((slot) => {
      if (!slot.active) return slot;
      const pVal = priceMap[slot.sizeKey];
      const sVal = stockMap[slot.sizeKey];
      return {
        ...slot,
        price: pVal !== undefined && pVal !== '' ? Number(pVal) || 0 : slot.price,
        hasExplicitPrice: pVal !== undefined && pVal !== '' ? Number(pVal) > 0 : slot.hasExplicitPrice,
        stock: sVal !== undefined && sVal !== '' ? Math.max(0, Number(sVal) || 0) : slot.stock
      };
    });
    const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSlots, row.variants);
    return { ...row, sizeSlots, variants };
  });
}

export function createBlankBulkRow(category = 'attar', srNo = 1) {
  const targetCat = category === 'all' ? 'attar' : category;
  const defaults = CATEGORY_TEMPLATE_DEFAULTS[targetCat] || CATEGORY_TEMPLATE_DEFAULTS.attar;
  const rawSlots = buildSizeSlotsForCategory(targetCat, true).map((s) => ({
    ...s,
    hasExplicitPrice: Number(s.price) > 0
  }));
  const { sizeSlots, variants } = recomputeSizeSlotsAndVariants(rawSlots, []);
  return {
    rowKey: `manual-${Date.now()}-${srNo}-${Math.random().toString(36).slice(2, 6)}`,
    excelRowNumber: null,
    sr_no: String(srNo),
    slug: '',
    name: '',
    category: targetCat,
    format_label: defaults.format_label,
    badge: '',
    short_notes: '',
    description: '',
    top_notes: '',
    heart_notes: '',
    base_notes: '',
    feeling: '',
    occasions: targetCat === 'car_freshener' ? 'Daily Drive, Gifting' : 'Daily Wear',
    theme_preset: 'auto',
    theme_color: '',
    hasSizeMatrix: true,
    sizeSlots,
    variants,
    photoInputs: ['', '', '', ''],
    photoFiles: [null, null, null, null],
    photoUrls: ['', '', '', ''],
    photoPreviewUrls: ['', '', '', ''],
    photo_5_url: '',
    autoGenerateNotesPhoto: true,
    featured: true,
    is_active: true,
    selected: true,
    isExampleRow: false
  };
}
