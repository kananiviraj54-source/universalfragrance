import ExcelJS from 'exceljs';
import {
  BADGE_PRESETS,
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  getCategoryLabel
} from './format';
import { PRODUCT_THEME_OPTIONS } from './productTheme';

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
    format_label: 'Pure Attar Oil',
    exampleName: 'Example - Royal Saffron Attar',
    short_notes: 'Kashmiri saffron · damask rose · sandalwood',
    description: 'Zero-alcohol concentrated roll-on attar distilled slowly in traditional style for all-day warmth.',
    top_notes: 'Kashmiri saffron · pink pepper',
    heart_notes: 'Damask rose · jasmine sambac',
    base_notes: 'Aged sandalwood · golden amber',
    feeling: 'Rich, spiritual, long-lasting',
    occasions: 'Wedding, Festive, Evening & Date',
    variants: [
      { label: '6 ml', price: 499, compare_at_price: '', stock: 60, sku: '' },
      { label: '12 ml', price: 899, compare_at_price: '', stock: 45, sku: '' },
      { label: '15 ml', price: 1149, compare_at_price: '', stock: 30, sku: '' }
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
    format_label: 'Car Hanging Diffuser',
    exampleName: 'Example - Alpine Breeze Car Mist',
    short_notes: 'Mountain cedar · sea salt · crisp lime',
    description: 'Spill-safe beechwood cap diffuser crafted with fine French aromatic oils for steady cabin freshness.',
    top_notes: 'Crisp lime zest · eucalyptus leaf',
    heart_notes: 'Sea salt accord · lavender mist',
    base_notes: 'Mountain cedar · clean driftwood',
    feeling: 'Refreshing, crisp, uplifting',
    occasions: 'Daily Drive, Gifting',
    variants: [
      { label: '8 ml', price: 449, compare_at_price: '', stock: 65, sku: '' },
      { label: '10 ml', price: 549, compare_at_price: '', stock: 50, sku: '' }
    ]
  }
};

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
  category = 'solid_perfume',
  mode = 'template',
  existingProducts = []
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Universal Fragrance ERP';
  wb.created = new Date();

  const sheet = wb.addWorksheet('Products', {
    views: [{ state: 'frozen', ySplit: 1 }]
  });

  sheet.columns = BULK_EXCEL_COLUMNS.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width
  }));

  // Style header row cleanly
  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E261B' }
    };
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: 'FFF7F5EF' }
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      bottom: { style: 'medium', color: { argb: 'FFE8412C' } }
    };
  });

  const targetCat = category === 'all' ? 'solid_perfume' : category;
  const catDefaults = CATEGORY_TEMPLATE_DEFAULTS[targetCat] || CATEGORY_TEMPLATE_DEFAULTS.solid_perfume;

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

      sheet.addRow({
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
        photo_1: nonNotesPhotos[0] || '',
        photo_2: nonNotesPhotos[1] || '',
        photo_3: nonNotesPhotos[2] || '',
        photo_4: nonNotesPhotos[3] || '',
        photo_5: notesUrl || 'AUTO',
        featured: p.featured ? 'YES' : 'NO',
        is_active: p.is_active !== false ? 'YES' : 'NO',
        slug: p.slug || ''
      });
    });
  } else {
    // Row 2: Helpful filled example row (skipped automatically unless edited!)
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

    // Rows 3..12: Pre-numbered 1..10 ready-to-fill rows with category & size presets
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

  // Add Excel dropdown validations across rows 2..200
  const catList = `"${CATEGORY_OPTIONS.map((o) => o.value).join(',')}"`;
  const badgeList = `"${BADGE_PRESETS.filter(Boolean).join(',')}"`;
  const themeList = `"${PRODUCT_THEME_OPTIONS.map((o) => o.value).join(',')}"`;
  const yesNoList = '"YES,NO"';

  const maxValidationRow = Math.max(100, sheet.rowCount + 30);
  for (let r = 2; r <= maxValidationRow; r += 1) {
    sheet.getCell(`C${r}`).dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: [catList]
    };
    sheet.getCell(`E${r}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [badgeList]
    };
    sheet.getCell(`M${r}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [themeList]
    };
    sheet.getCell(`AI${r}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [yesNoList]
    };
    sheet.getCell(`AJ${r}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [yesNoList]
    };
  }

  // Guide Sheet (Sheet 2)
  const guide = wb.addWorksheet('Photo & Bulk Guide');
  guide.columns = [
    { header: 'Step', width: 14 },
    { header: 'Instructions (Universal Fragrance Bulk Listing)', width: 92 }
  ];
  guide.getRow(1).font = { bold: true, size: 12 };
  const guideRows = [
    ['1. Fill Products', 'Row 2 ("Example - ...") sirf reference ke liye hai — isse chod kar Row 3 se apna Sr No 1, 2, 3... bharna shuru karein.'],
    ['2. Required Fields', 'Product Name, Category, Short Notes, aur Size 1 Label + Price bharna zaroori hai. Top/Heart/Base Notes bharne se 5th Photo auto-banegi.'],
    ['3. Photo Folder Rule', 'Apne computer me 1 folder banayein aur usme photos is tarah save karein:'],
    ['   Option A (By Name)', 'ProductName_1.jpg, ProductName_2.jpg, ProductName_3.jpg, ProductName_4.jpg (e.g. Royal Oud_1.jpg or royal-oud-1.png)'],
    ['   Option B (By Sr No)', 'SrNo_1.jpg, SrNo_2.jpg, SrNo_3.jpg, SrNo_4.jpg (e.g. 1_1.jpg, 1_2.jpg, 1_3.jpg, 1_4.jpg or 1-1.jpg)'],
    ['   Option C (Custom)', 'Agar alag filename hai to Photo 1..4 column me filename likh dein (e.g. myphoto.jpg) aur folder select karein.'],
    ['4. Photo 5 (Notes)', 'Photo 5 column me AUTO rehne dein (ya blank chodein) — Top, Heart aur Base Notes se high-res Olfactive Notes Chart PNG automatic banega!'],
    ['5. Update Existing', '"Export Existing" sheet me Existing Slug bhara hota hai — wahi re-upload karne par puraane products update honge (duplicate nahi banenge).']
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
  photo2usagesecondary: 'photo_2',
  photo2: 'photo_2',
  photo3detail: 'photo_3',
  photo3: 'photo_3',
  photo4lifestyle: 'photo_4',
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

export function normalizeCategoryValue(raw, fallback = 'solid_perfume') {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return fallback;
  if (s.includes('solid') || s.includes('balm')) return 'solid_perfume';
  if (s.includes('car') || s.includes('diffuser')) return 'car_freshener';
  if (s.includes('attar') || s.includes('oil')) return 'attar';
  if (s.includes('perfume') || s.includes('edp') || s.includes('spray')) return 'perfume';
  if (['perfume', 'attar', 'solid_perfume', 'car_freshener'].includes(s)) return s;
  return fallback;
}

export async function parseProductsExcelFile(arrayBuffer, defaultCategory = 'solid_perfume') {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(arrayBuffer);
  const sheet = wb.getWorksheet('Products') || wb.worksheets[0];
  if (!sheet) {
    throw new Error('No worksheet found inside this Excel file.');
  }

  // Build column index -> canonical key map from row 1
  const colToKey = new Map();
  const keyToCol = new Map();
  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell, colNumber) => {
    const token = normalizeHeaderToken(cellToString(cell.value));
    const mapped = HEADER_ALIASES[token];
    if (mapped) {
      colToKey.set(colNumber, mapped);
      keyToCol.set(mapped, colNumber);
    }
  });

  if (!colToKey.size) {
    // Positional fallback if headers were edited
    BULK_EXCEL_COLUMNS.forEach((col, i) => {
      colToKey.set(i + 1, col.key);
      keyToCol.set(col.key, i + 1);
    });
  }

  // Extract embedded Excel cell images (row -> slot -> File)
  const embeddedByRowCol = new Map();
  try {
    const images = sheet.getImages ? sheet.getImages() : [];
    for (const imgRef of images) {
      const imgData = wb.getImage(imgRef.imageId);
      if (!imgData?.buffer) continue;
      const row1 = Math.floor(imgRef.range?.tl?.nativeRow ?? -1) + 1;
      const col1 = Math.floor(imgRef.range?.tl?.nativeCol ?? -1) + 1;
      const key = colToKey.get(col1);
      if (!row1 || !key || !key.startsWith('photo_')) continue;
      const ext = imgData.extension || 'png';
      const blob = new Blob([imgData.buffer], { type: `image/${ext === 'jpg' ? 'jpeg' : ext}` });
      const file = new File([blob], `excel-r${row1}-${key}.${ext}`, { type: blob.type });
      if (!embeddedByRowCol.has(row1)) embeddedByRowCol.set(row1, {});
      embeddedByRowCol.get(row1)[key] = file;
    }
  } catch {
    // Ignore embedded image extraction errors gracefully
  }

  const parsedRows = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const raw = {};
    colToKey.forEach((key, colNumber) => {
      raw[key] = cellToString(row.getCell(colNumber).value);
    });

    const name = raw.name || '';
    const isEmptyBlankRow =
      !name && !raw.short_notes && !raw.v1_price && !raw.top_notes && !raw.slug;
    if (isEmptyBlankRow) return;

    const category = normalizeCategoryValue(raw.category, defaultCategory === 'all' ? 'solid_perfume' : defaultCategory);
    const catDefaults = CATEGORY_TEMPLATE_DEFAULTS[category] || CATEGORY_TEMPLATE_DEFAULTS.solid_perfume;

    const variants = [];
    for (const idx of [1, 2, 3]) {
      const label = raw[`v${idx}_label`];
      const priceStr = raw[`v${idx}_price`];
      const mrpStr = raw[`v${idx}_mrp`];
      const stockStr = raw[`v${idx}_stock`];
      const skuStr = raw[`v${idx}_sku`] || '';
      if (label || priceStr) {
        const priceNum = Number(String(priceStr || '').replace(/[^0-9.]/g, '')) || 0;
        const mrpNum = Number(String(mrpStr || '').replace(/[^0-9.]/g, '')) || '';
        const stockNum = stockStr !== '' ? Math.max(0, parseInt(String(stockStr).replace(/[^0-9]/g, ''), 10) || 0) : 50;
        variants.push({
          label: label || (idx === 1 ? catDefaults.variants[0]?.label || 'Standard' : `Size ${idx}`),
          price: priceNum,
          compare_at_price: mrpNum || '',
          stock: stockNum,
          sku: skuStr,
          image_url: ''
        });
      }
    }
    if (!variants.length && catDefaults.variants[0]) {
      variants.push({ ...catDefaults.variants[0], price: 0 });
    }

    const rowEmbedded = embeddedByRowCol.get(rowNumber) || {};
    const sanitizePhotoRef = (val) => {
      if (!val) return '';
      if (val.toLowerCase().includes('leave blank to auto-match') || /^name_[234]\.jpg/i.test(val)) {
        return '';
      }
      return val;
    };

    const photoInputs = [
      sanitizePhotoRef(raw.photo_1),
      sanitizePhotoRef(raw.photo_2),
      sanitizePhotoRef(raw.photo_3),
      sanitizePhotoRef(raw.photo_4)
    ];

    const isExampleRow = /^example\s*[-:]/i.test(name);
    const photo5Raw = String(raw.photo_5 || '').trim();
    const isUrlOrPath = (v) => /^(https?:\/\/|\/images\/|\/uploads\/)/i.test(v);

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
      occasions: raw.occasions || 'Daily Wear',
      theme_preset: raw.theme_preset || 'auto',
      theme_color: raw.theme_color || '',
      variants,
      photoInputs,
      photoFiles: [
        rowEmbedded.photo_1 || null,
        rowEmbedded.photo_2 || null,
        rowEmbedded.photo_3 || null,
        rowEmbedded.photo_4 || null
      ],
      photoUrls: [
        isUrlOrPath(photoInputs[0]) ? photoInputs[0] : '',
        isUrlOrPath(photoInputs[1]) ? photoInputs[1] : '',
        isUrlOrPath(photoInputs[2]) ? photoInputs[2] : '',
        isUrlOrPath(photoInputs[3]) ? photoInputs[3] : ''
      ],
      photoPreviewUrls: [
        rowEmbedded.photo_1 ? URL.createObjectURL(rowEmbedded.photo_1) : isUrlOrPath(photoInputs[0]) ? photoInputs[0] : '',
        rowEmbedded.photo_2 ? URL.createObjectURL(rowEmbedded.photo_2) : isUrlOrPath(photoInputs[1]) ? photoInputs[1] : '',
        rowEmbedded.photo_3 ? URL.createObjectURL(rowEmbedded.photo_3) : isUrlOrPath(photoInputs[2]) ? photoInputs[2] : '',
        rowEmbedded.photo_4 ? URL.createObjectURL(rowEmbedded.photo_4) : isUrlOrPath(photoInputs[3]) ? photoInputs[3] : ''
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
 * Matches files from a user-selected folder (`Name_1.jpg`, `Name-2.png`, `1_1.jpg`, `1-2.jpg`, or explicit filename in Excel)
 * cleanly to Photo slots 1..4 of each row.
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

  return rows.map((row) => {
    const nextFiles = [...(row.photoFiles || [null, null, null, null])];
    const nextPreviews = [...(row.photoPreviewUrls || ['', '', '', ''])];

    const nameToken = normalizeToken(row.name);
    const nameCompact = normalizeCompact(row.name);
    const srRaw = String(row.sr_no || '').trim();
    const srDigits = srRaw.replace(/^0+/, '') || srRaw;

    for (let idx = 0; idx < 4; idx += 1) {
      const slot = idx + 1;
      const cellRef = String(row.photoInputs?.[idx] || '').trim();
      let matched = null;

      // 1. Explicit filename match from Excel cell (e.g. "oud-cover.jpg" or "oud-cover")
      if (cellRef && !/^(https?:\/\/|\/images\/|\/uploads\/)/i.test(cellRef)) {
        const refLower = cellRef.toLowerCase();
        const refStem = refLower.replace(/\.[^.]+$/, '');
        matched =
          byFullName.get(refLower) ||
          byStem.get(refLower) ||
          byStem.get(refStem) ||
          null;
      }

      // 2. Smart Product Name + _slot / -slot / space slot matching (e.g. "Royal Oud_1.jpg", "royal-oud-2.png")
      if (!matched && nameToken) {
        const nameRegex = new RegExp(`^${escapeRegExp(nameToken)}\\s+0?${slot}$`);
        const compactRegex = new RegExp(`^${escapeRegExp(nameCompact)}0?${slot}$`);
        matched =
          parsedFiles.find((f) => nameRegex.test(f.stemToken))?.file ||
          parsedFiles.find((f) => compactRegex.test(f.stemCompact))?.file ||
          (slot === 1
            ? parsedFiles.find(
                (f) => f.stemToken === nameToken || f.stemCompact === nameCompact
              )?.file
            : null) ||
          null;
      }

      // 3. Smart Sr No + _slot / -slot matching (e.g. "1_1.jpg", "01-2.png")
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

    return {
      ...row,
      photoFiles: nextFiles,
      photoPreviewUrls: nextPreviews
    };
  });
}

export function createBlankBulkRow(category = 'solid_perfume', srNo = 1) {
  const targetCat = category === 'all' ? 'solid_perfume' : category;
  const defaults = CATEGORY_TEMPLATE_DEFAULTS[targetCat] || CATEGORY_TEMPLATE_DEFAULTS.solid_perfume;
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
    occasions: 'Daily Wear',
    theme_preset: 'auto',
    theme_color: '',
    variants: defaults.variants.map((v) => ({ ...v, price: '' })),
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
