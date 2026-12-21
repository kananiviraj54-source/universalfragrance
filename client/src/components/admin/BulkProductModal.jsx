import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { CATEGORY_OPTIONS, formatINR, getCategoryLabel } from '../../utils/format';
import {
  createBlankBulkRow,
  downloadProductsExcel,
  matchFolderPhotosToRows,
  parseProductsExcelFile
} from '../../utils/excelProductTools';
import {
  generateNotesChartDataUrl,
  uploadGeneratedNotesChart
} from '../../utils/notesChartGenerator';
import { extractDominantThemeHex, resolveProductTheme } from '../../utils/productTheme';

async function uploadSingleFile(file, token) {
  const fd = new FormData();
  fd.append('image', file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Upload failed for ${file.name}`);
  return data.image_url;
}

export function BulkProductModal({ products = [], token, onClose, onSaved, showToast }) {
  const [selectedCategory, setSelectedCategory] = useState('solid_perfume');
  const [rows, setRows] = useState([]);
  const [folderFiles, setFolderFiles] = useState([]);
  const [excelName, setExcelName] = useState('');
  const [autoNotesGlobal, setAutoNotesGlobal] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, label: '' });
  const [previewChart, setPreviewChart] = useState(null); // { title, dataUrl }
  const [exporting, setExporting] = useState(false);
  const [rowErrors, setRowErrors] = useState({});

  const excelInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const multiFilesInputRef = useRef(null);

  const existingBySlug = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (p.slug) map.set(p.slug, p);
    }
    return map;
  }, [products]);

  const existingCountInCat = useMemo(() => {
    if (selectedCategory === 'all') return products.length;
    return products.filter((p) => p.category === selectedCategory).length;
  }, [products, selectedCategory]);

  const activeSelectedRows = useMemo(
    () => rows.filter((r) => r.selected && String(r.name || '').trim()),
    [rows]
  );

  const handleDownloadTemplate = async (mode) => {
    setExporting(true);
    try {
      await downloadProductsExcel({
        category: selectedCategory,
        mode,
        existingProducts: products
      });
      showToast(
        mode === 'export'
          ? `Exported ${existingCountInCat} product(s) to Excel`
          : `Downloaded ${selectedCategory === 'all' ? 'All' : getCategoryLabel(selectedCategory)} Excel template`
      );
    } catch (err) {
      showToast(err.message || 'Could not generate Excel file');
    } finally {
      setExporting(false);
    }
  };

  const handleExcelFileChange = async (file) => {
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const parsed = await parseProductsExcelFile(buf, selectedCategory);
      if (!parsed.length) {
        showToast('No product rows found in this Excel sheet.');
        return;
      }
      const matched = folderFiles.length ? matchFolderPhotosToRows(parsed, folderFiles) : parsed;
      setRows(matched);
      setExcelName(file.name);
      setRowErrors({});
      showToast(`Loaded ${parsed.length} row(s) from ${file.name}`);
    } catch (err) {
      showToast(err.message || 'Failed to read Excel file');
    }
  };

  const handleFolderSelected = (fileList) => {
    const files = Array.from(fileList || []).filter((f) => {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      return (
        f.type?.startsWith('image/') ||
        ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'heic'].includes(ext)
      );
    });
    if (!files.length) {
      showToast('No image files found in the selected folder.');
      return;
    }
    setFolderFiles(files);
    if (rows.length) {
      setRows((prev) => matchFolderPhotosToRows(prev, files));
    }
    showToast(`Loaded ${files.length} image(s) for auto-matching`);
  };

  const handleAddManualRows = (count = 1) => {
    setRows((prev) => {
      const next = [...prev];
      const startNum = next.length + 1;
      for (let i = 0; i < count; i += 1) {
        next.push(createBlankBulkRow(selectedCategory, startNum + i));
      }
      return folderFiles.length ? matchFolderPhotosToRows(next, folderFiles) : next;
    });
  };

  const updateRow = (rowKey, patch) => {
    setRows((prev) =>
      prev.map((r) => (r.rowKey === rowKey ? { ...r, ...patch } : r))
    );
  };

  const attachPhotoToSlot = (rowKey, slotIdx, file) => {
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowKey !== rowKey) return r;
        const nextFiles = [...r.photoFiles];
        const nextPreviews = [...r.photoPreviewUrls];
        nextFiles[slotIdx] = file;
        nextPreviews[slotIdx] = preview;
        return { ...r, photoFiles: nextFiles, photoPreviewUrls: nextPreviews };
      })
    );
  };

  const handlePreviewNotesChart = async (row) => {
    try {
      const coverSrc = row.photoPreviewUrls?.[0] || row.photoUrls?.[0] || '';
      let themeHex = row.theme_color || '';
      if ((row.theme_preset || 'auto') === 'auto' && !themeHex && coverSrc) {
        const res = await extractDominantThemeHex(coverSrc).catch(() => null);
        if (res?.hex) themeHex = res.hex;
      }
      const theme = resolveProductTheme({ ...row, theme_color: themeHex }, themeHex);
      const dataUrl = await generateNotesChartDataUrl(row, theme);
      setPreviewChart({ title: row.name || 'Olfactive Notes Chart Preview', dataUrl });
    } catch (err) {
      showToast(err.message || 'Could not generate preview');
    }
  };

  const handlePublishAll = async () => {
    if (!activeSelectedRows.length) {
      showToast('Select at least one filled product row to publish.');
      return;
    }

    // Validate before starting uploads
    const errors = {};
    for (const r of activeSelectedRows) {
      const firstVar = r.variants?.[0];
      if (!String(r.name || '').trim()) {
        errors[r.rowKey] = 'Product Name is required';
      } else if (!firstVar?.label || !Number(firstVar?.price)) {
        errors[r.rowKey] = 'Size 1 Label & Price (> 0) required';
      }
    }
    if (Object.keys(errors).length > 0) {
      setRowErrors(errors);
      showToast(`Please fix ${Object.keys(errors).length} row(s) highlighted in red.`);
      return;
    }

    setRowErrors({});
    setPublishing(true);
    setProgress({ current: 0, total: activeSelectedRows.length, label: 'Starting...' });

    let createdCount = 0;
    let updatedCount = 0;
    const failedErrors = {};

    try {
      for (let i = 0; i < activeSelectedRows.length; i += 1) {
        const row = activeSelectedRows[i];
        setProgress({
          current: i + 1,
          total: activeSelectedRows.length,
          label: `${row.name} (${i + 1}/${activeSelectedRows.length})`
        });

        try {
          // 1. Resolve & upload Photos 1..4
          const resolvedGallery = [];
          for (let slotIdx = 0; slotIdx < 4; slotIdx += 1) {
            const localFile = row.photoFiles?.[slotIdx];
            const existingUrl = row.photoUrls?.[slotIdx];
            if (localFile) {
              const uploaded = await uploadSingleFile(localFile, token);
              resolvedGallery.push(uploaded);
            } else if (existingUrl) {
              resolvedGallery.push(existingUrl);
            }
          }

          // 2. Match cover theme hex if auto
          const coverUrl = resolvedGallery[0] || '/images/serein.jpg';
          let resolvedThemeHex = row.theme_color || '';
          if ((row.theme_preset || 'auto') === 'auto' && !resolvedThemeHex && coverUrl) {
            try {
              const sampled = await extractDominantThemeHex(coverUrl);
              if (sampled?.hex) resolvedThemeHex = sampled.hex;
            } catch {
              // fallback silently
            }
          }
          const resolvedTheme = resolveProductTheme(
            { ...row, theme_color: resolvedThemeHex },
            resolvedThemeHex
          );

          // 3. Auto-generate 5th Photo (HD Olfactive Notes Chart PNG)
          let notesImageUrl = row.photo_5_url || '';
          if (autoNotesGlobal && row.autoGenerateNotesPhoto) {
            notesImageUrl = await uploadGeneratedNotesChart({
              product: {
                ...row,
                short_notes:
                  row.short_notes ||
                  [row.top_notes, row.base_notes].filter(Boolean).join(' · ') ||
                  'Artisanal fragrance accord'
              },
              theme: resolvedTheme,
              token
            });
          }

          const finalGallery = [...resolvedGallery];
          if (notesImageUrl && !finalGallery.includes(notesImageUrl)) {
            finalGallery.push(notesImageUrl);
          }
          const mainImage = finalGallery[0] || '/images/serein.jpg';

          // 4. Clean variants
          const cleanVariants = (row.variants || [])
            .filter((v) => String(v.label || '').trim() && Number(v.price) > 0)
            .map((v) => ({
              label: String(v.label).trim(),
              price: Number(v.price) || 0,
              compare_at_price: v.compare_at_price ? Number(v.compare_at_price) : null,
              stock: Number(v.stock) || 0,
              sku: String(v.sku || '').trim(),
              image_url: v.image_url || ''
            }));

          const existingMatch = row.slug ? existingBySlug.get(row.slug) : null;
          const payload = {
            name: String(row.name).trim(),
            slug: row.slug || undefined,
            category: row.category || 'solid_perfume',
            short_notes:
              String(row.short_notes || '').trim() ||
              [row.top_notes, row.heart_notes].filter(Boolean).join(' · ') ||
              'Artisanal Fragrance Blend',
            description: String(row.description || '').trim(),
            top_notes: String(row.top_notes || '').trim(),
            heart_notes: String(row.heart_notes || '').trim(),
            base_notes: String(row.base_notes || '').trim(),
            feeling: String(row.feeling || '').trim(),
            format_label: String(row.format_label || '').trim(),
            badge: String(row.badge || '').trim(),
            occasions: String(row.occasions || '').trim(),
            notes_image_url: notesImageUrl,
            image_url: mainImage,
            gallery: finalGallery.slice(0, 6),
            video_url: '',
            theme_preset: row.theme_preset || 'auto',
            theme_color: resolvedThemeHex,
            featured: Boolean(row.featured),
            is_active: row.is_active !== false,
            variants: cleanVariants
          };

          const url = existingMatch
            ? `/api/admin/products/${existingMatch.id}`
            : '/api/admin/products';
          const res = await fetch(url, {
            method: existingMatch ? 'PUT' : 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Save failed');

          if (existingMatch) updatedCount += 1;
          else createdCount += 1;

          // Mark completed row unselected so user sees remaining errors cleanly if any
          updateRow(row.rowKey, { selected: false });
        } catch (err) {
          failedErrors[row.rowKey] = err.message || 'Failed to save product';
        }
      }

      setRowErrors(failedErrors);
      await onSaved();

      const failCount = Object.keys(failedErrors).length;
      if (failCount === 0) {
        showToast(
          `Done! Created ${createdCount}, updated ${updatedCount} product(s) with Notes Charts.`
        );
        onClose();
      } else {
        showToast(
          `Saved ${createdCount + updatedCount}, ${failCount} row(s) had errors — review highlighted rows.`
        );
      }
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1E261B]/60 backdrop-blur-xs">
      <div className="w-full max-w-6xl rounded-3xl border border-[#D5DEC9] bg-[#FCFBF7] shadow-2xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-7 border-b border-[#D5DEC9] bg-white">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E7EDE0] text-[#E8412C] text-[10.5px] font-bold uppercase tracking-wider mb-1">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Bulk Product Studio
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1E261B]">
              Upload Multiple Products via Excel + Photo Folder
            </h2>
            <p className="text-xs text-[#53604E] mt-0.5">
              Download a category Excel sheet, name your folder photos{' '}
              <code className="px-1 py-0.5 rounded bg-[#F7F5EF] font-semibold">ProductName_1.jpg.._4.jpg</code>{' '}
              or <code className="px-1 py-0.5 rounded bg-[#F7F5EF] font-semibold">1_1.jpg.._4.jpg</code>, and Photo 5 (Notes Chart) auto-generates from your notes.
            </p>
          </div>
          <button
            type="button"
            disabled={publishing}
            onClick={onClose}
            className="p-2 rounded-full text-[#53604E] hover:text-[#1E261B] hover:bg-[#F7F5EF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Step 1: Category & Excel Download */}
          <div className="rounded-2xl border border-[#D5DEC9] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E261B]">
                  Step 1 · Select Category &amp; Download Excel Sheet
                </p>
                <p className="text-[11px] text-[#53604E]">
                  Includes pre-set bottle/balm sizes, dropdown validations, and update support for existing listings.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleDownloadTemplate('template')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E261B] hover:bg-[#E8412C] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {selectedCategory === 'all' ? 'Bulk' : getCategoryLabel(selectedCategory)} Excel (.xlsx)
                </button>
                <button
                  type="button"
                  disabled={exporting || existingCountInCat === 0}
                  onClick={() => handleDownloadTemplate('export')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D5DEC9] bg-[#F7F5EF] hover:border-[#E8412C] text-[#1E261B] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45"
                  title="Download existing products to fill missing notes/photos in bulk"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#E8412C]" />
                  Export Existing ({existingCountInCat})
                </button>
                <button
                  type="button"
                  onClick={() => handleAddManualRows(1)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-[#D5DEC9] bg-white hover:border-[#E8412C] text-[#1E261B] text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#E8412C]" />
                  Add Row in Grid
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[...CATEGORY_OPTIONS, { value: 'all', label: 'All Categories' }].map((opt) => {
                const active = selectedCategory === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedCategory(opt.value)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E8412C] border-[#E8412C] text-white'
                        : 'bg-[#F7F5EF] border-[#D5DEC9] text-[#1E261B] hover:border-[#E8412C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Upload Filled Excel + Photo Folder */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Excel Uploader */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer?.files?.[0];
                if (file) handleExcelFileChange(file);
              }}
              className="rounded-2xl border-2 border-dashed border-[#D5DEC9] hover:border-[#E8412C] bg-white p-4 flex flex-col justify-between gap-3 transition-colors"
            >
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E261B]">
                  Step 2A · Upload Filled Excel Sheet (.xlsx)
                </p>
                <p className="text-[11px] text-[#53604E] mt-1">
                  {excelName ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Loaded: {excelName} ({rows.length} rows)
                    </span>
                  ) : (
                    'Drop your filled .xlsx sheet here or click below to browse.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleExcelFileChange(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => excelInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E8412C] hover:bg-[#C93320] text-white text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {excelName ? 'Replace Excel (.xlsx)' : 'Upload Excel (.xlsx)'}
                </button>
              </div>
            </div>

            {/* Folder Photo Uploader */}
            <div className="rounded-2xl border-2 border-dashed border-[#D5DEC9] hover:border-[#E8412C] bg-white p-4 flex flex-col justify-between gap-3 transition-colors">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E261B]">
                  Step 2B · Attach Product Photos Folder
                </p>
                <p className="text-[11px] text-[#53604E] mt-1">
                  {folderFiles.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {folderFiles.length} image(s) ready — auto-matched to Photo 1–4 slots!
                    </span>
                  ) : (
                    'Auto-detects Name_1..4, Name-1..4, or SrNo_1..4 (plus exact filenames typed in Excel).'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={folderInputRef}
                  type="file"
                  webkitdirectory=""
                  directory=""
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    handleFolderSelected(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <input
                  ref={multiFilesInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    handleFolderSelected(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => folderInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E261B] hover:bg-[#E8412C] text-white text-xs font-semibold cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Select Photo Folder
                </button>
                <button
                  type="button"
                  onClick={() => multiFilesInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D5DEC9] bg-[#F7F5EF] hover:border-[#E8412C] text-[#1E261B] text-xs font-semibold cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#E8412C]" />
                  Select Photo Files
                </button>
              </div>
            </div>
          </div>

          {/* Step 3: Options + Editable Live Preview Table */}
          {rows.length > 0 && (
            <div className="rounded-2xl border border-[#D5DEC9] bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#F7F5EF] border-b border-[#D5DEC9]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-extrabold text-[#1E261B]">
                    Preview &amp; Edit Queue ({activeSelectedRows.length} selected of {rows.length})
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E261B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoNotesGlobal}
                      onChange={(e) => setAutoNotesGlobal(e.target.checked)}
                      className="accent-[#E8412C]"
                    />
                    <Sparkles className="w-3.5 h-3.5 text-[#E8412C]" />
                    Auto-generate 5th Photo (Notes Chart PNG)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRows((prev) =>
                        prev.map((r) => ({ ...r, selected: Boolean(String(r.name || '').trim()) }))
                      )
                    }
                    className="text-[11px] font-semibold text-[#53604E] hover:text-[#1E261B] underline cursor-pointer"
                  >
                    Select All Named
                  </button>
                  <button
                    type="button"
                    onClick={() => setRows((prev) => matchFolderPhotosToRows(prev, folderFiles))}
                    disabled={!folderFiles.length}
                    className="text-[11px] font-semibold text-[#E8412C] hover:underline disabled:opacity-40 cursor-pointer"
                  >
                    Re-Match Folder Photos
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FCFBF7] border-b border-[#D5DEC9] text-[11px] font-bold text-[#53604E]">
                      <th className="py-2.5 pl-3 pr-2 w-8">Publish</th>
                      <th className="py-2.5 px-2 w-12">Sr#</th>
                      <th className="py-2.5 px-2 min-w-[180px]">Product &amp; Category</th>
                      <th className="py-2.5 px-2 min-w-[200px]">Top / Heart / Base Notes</th>
                      <th className="py-2.5 px-2 min-w-[130px]">Size 1 Price / Stock</th>
                      <th className="py-2.5 px-2 min-w-[215px]">Photos 1–4 (Click to Attach)</th>
                      <th className="py-2.5 px-2 min-w-[125px]">Photo 5 (Notes)</th>
                      <th className="py-2.5 pr-3 pl-2 w-10 text-right">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8DA]">
                    {rows.map((row) => {
                      const err = rowErrors[row.rowKey];
                      const isUpdate = Boolean(row.slug && existingBySlug.has(row.slug));
                      const firstVar = row.variants?.[0] || { label: '', price: '', stock: 0 };
                      return (
                        <tr
                          key={row.rowKey}
                          className={
                            err
                              ? 'bg-red-50/70'
                              : row.selected
                              ? 'hover:bg-[#F7F5EF]/50'
                              : 'opacity-55 bg-stone-50/50'
                          }
                        >
                          <td className="py-2.5 pl-3 pr-2 align-top">
                            <input
                              type="checkbox"
                              checked={Boolean(row.selected)}
                              onChange={(e) => updateRow(row.rowKey, { selected: e.target.checked })}
                              className="accent-[#E8412C] mt-1.5"
                            />
                          </td>
                          <td className="py-2.5 px-2 align-top">
                            <input
                              value={row.sr_no}
                              onChange={(e) => updateRow(row.rowKey, { sr_no: e.target.value })}
                              className="w-11 px-1.5 py-1 rounded border border-[#D5DEC9] bg-white text-center font-bold"
                            />
                            <div className="mt-1">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                  row.isExampleRow
                                    ? 'bg-amber-100 text-amber-800'
                                    : isUpdate
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {row.isExampleRow ? 'Sample' : isUpdate ? 'Update' : 'New'}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 align-top space-y-1.5">
                            <input
                              value={row.name}
                              onChange={(e) => updateRow(row.rowKey, { name: e.target.value })}
                              placeholder="Product Name *"
                              className="w-full px-2 py-1 rounded border border-[#D5DEC9] bg-white font-bold text-[#1E261B]"
                            />
                            <div className="flex gap-1.5">
                              <select
                                value={row.category}
                                onChange={(e) => updateRow(row.rowKey, { category: e.target.value })}
                                className="flex-1 px-2 py-1 rounded border border-[#D5DEC9] bg-white text-[11px]"
                              >
                                {CATEGORY_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <input
                              value={row.short_notes}
                              onChange={(e) => updateRow(row.rowKey, { short_notes: e.target.value })}
                              placeholder="Short notes tagline..."
                              className="w-full px-2 py-1 rounded border border-[#D5DEC9] bg-white text-[11px]"
                            />
                            {err && <p className="text-[10.5px] font-bold text-red-600">{err}</p>}
                          </td>
                          <td className="py-2.5 px-2 align-top space-y-1">
                            <input
                              value={row.top_notes}
                              onChange={(e) => updateRow(row.rowKey, { top_notes: e.target.value })}
                              placeholder="Top notes..."
                              className="w-full px-2 py-1 rounded border border-[#D5DEC9] bg-white text-[11px]"
                            />
                            <input
                              value={row.heart_notes}
                              onChange={(e) => updateRow(row.rowKey, { heart_notes: e.target.value })}
                              placeholder="Heart / Mid notes..."
                              className="w-full px-2 py-1 rounded border border-[#D5DEC9] bg-white text-[11px]"
                            />
                            <input
                              value={row.base_notes}
                              onChange={(e) => updateRow(row.rowKey, { base_notes: e.target.value })}
                              placeholder="Base notes..."
                              className="w-full px-2 py-1 rounded border border-[#D5DEC9] bg-white text-[11px]"
                            />
                          </td>
                          <td className="py-2.5 px-2 align-top space-y-1">
                            <div className="flex items-center gap-1">
                              <input
                                value={firstVar.label || ''}
                                onChange={(e) => {
                                  const next = [...(row.variants || [])];
                                  next[0] = { ...firstVar, label: e.target.value };
                                  updateRow(row.rowKey, { variants: next });
                                }}
                                placeholder="Size"
                                className="w-14 px-1.5 py-1 rounded border border-[#D5DEC9] bg-white text-[11px]"
                              />
                              <input
                                type="number"
                                value={firstVar.price ?? ''}
                                onChange={(e) => {
                                  const next = [...(row.variants || [])];
                                  next[0] = { ...firstVar, price: Number(e.target.value) || 0 };
                                  updateRow(row.rowKey, { variants: next });
                                }}
                                placeholder="₹ Price"
                                className="w-16 px-1.5 py-1 rounded border border-[#D5DEC9] bg-white text-[11px] font-bold"
                              />
                            </div>
                            <div className="flex items-center gap-1 text-[10.5px] text-[#53604E]">
                              <span>Stock:</span>
                              <input
                                type="number"
                                value={firstVar.stock ?? 50}
                                onChange={(e) => {
                                  const next = [...(row.variants || [])];
                                  next[0] = { ...firstVar, stock: Number(e.target.value) || 0 };
                                  updateRow(row.rowKey, { variants: next });
                                }}
                                className="w-14 px-1.5 py-0.5 rounded border border-[#D5DEC9] bg-white text-[11px]"
                              />
                            </div>
                            {row.variants?.length > 1 && (
                              <p className="text-[10px] font-semibold text-[#E8412C]">
                                +{row.variants.length - 1} more size(s) ({row.variants.slice(1).map((v) => `${v.label} ${formatINR(v.price)}`).join(', ')})
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-2 align-top">
                            <div className="grid grid-cols-4 gap-1.5">
                              {[0, 1, 2, 3].map((slotIdx) => {
                                const thumb = row.photoPreviewUrls?.[slotIdx] || '';
                                return (
                                  <label
                                    key={slotIdx}
                                    className={`relative h-14 rounded-lg border overflow-hidden flex flex-col items-center justify-center cursor-pointer transition-colors ${
                                      thumb
                                        ? slotIdx === 0
                                          ? 'border-[#E8412C] ring-1 ring-[#E8412C]'
                                          : 'border-[#D5DEC9]'
                                        : 'border-dashed border-[#D5DEC9] bg-[#F7F5EF] hover:border-[#E8412C]'
                                    }`}
                                    title={`Click to choose Photo ${slotIdx + 1}`}
                                  >
                                    {thumb ? (
                                      <img
                                        src={thumb}
                                        alt={`Photo ${slotIdx + 1}`}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <span className="text-[9px] font-bold text-[#53604E]">
                                        {slotIdx === 0 ? 'Cover' : `P${slotIdx + 1}`}
                                      </span>
                                    )}
                                    <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#1E261B]/75 text-white text-[8px] font-bold">
                                      {slotIdx + 1}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) attachPhotoToSlot(row.rowKey, slotIdx, f);
                                        e.target.value = '';
                                      }}
                                      className="hidden"
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 align-top space-y-1.5">
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(autoNotesGlobal && row.autoGenerateNotesPhoto)}
                                disabled={!autoNotesGlobal}
                                onChange={(e) =>
                                  updateRow(row.rowKey, { autoGenerateNotesPhoto: e.target.checked })
                                }
                                className="accent-[#E8412C]"
                              />
                              <span className="px-1.5 py-0.5 rounded bg-[#E7EDE0] text-[#E8412C] text-[10px] font-bold">
                                AUTO 5th
                              </span>
                            </label>
                            <div>
                              <button
                                type="button"
                                onClick={() => handlePreviewNotesChart(row)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#D5DEC9] bg-[#F7F5EF] hover:border-[#E8412C] text-[10.5px] font-semibold text-[#1E261B] cursor-pointer"
                              >
                                <Eye className="w-3 h-3 text-[#E8412C]" />
                                Preview Card
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 pl-2 align-top text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setRows((prev) => prev.filter((r) => r.rowKey !== row.rowKey))
                              }
                              className="p-1.5 rounded-full text-[#53604E] hover:text-red-600 cursor-pointer"
                              aria-label="Remove row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="px-5 py-3.5 sm:px-7 border-t border-[#D5DEC9] bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#53604E]">
            {publishing ? (
              <span className="inline-flex items-center gap-2 font-bold text-[#E8412C]">
                <Loader2 className="w-4 h-4 animate-spin" />
                Publishing {progress.label}…
              </span>
            ) : (
              <span>
                <strong>{activeSelectedRows.length}</strong> product(s) ready to save
                {autoNotesGlobal ? ' + auto 5th Notes Chart PNG' : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={publishing}
              onClick={onClose}
              className="px-5 py-2 rounded-full border border-[#D5DEC9] bg-white text-xs font-semibold text-[#1E261B] hover:bg-[#F7F5EF] cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={publishing || activeSelectedRows.length === 0}
              onClick={handlePublishAll}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#E8412C] hover:bg-[#C93320] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {publishing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Uploading ({progress.current}/{progress.total})
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Publish All Products ({activeSelectedRows.length})
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Generated 5th Notes Chart Preview Lightbox */}
      {previewChart && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          onClick={() => setPreviewChart(null)}
        >
          <div
            className="max-w-sm w-full rounded-3xl bg-white p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#1E261B] truncate">
                5th Photo · {previewChart.title}
              </p>
              <button
                type="button"
                onClick={() => setPreviewChart(null)}
                className="p-1 rounded-full hover:bg-[#F7F5EF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewChart.dataUrl}
              alt={previewChart.title}
              className="w-full rounded-2xl border border-[#D5DEC9]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
