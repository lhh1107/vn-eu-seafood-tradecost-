import React, { useMemo, useState } from 'react';
import {
  FileText,
  ExternalLink,
  Search,
  Plus,
  Upload,
  Trash2,
  FolderOpen,
  Link2,
  ShieldCheck,
  Plane,
  Scale,
} from 'lucide-react';
import {
  DRIVE_FOLDER_URL,
  DRIVE_INDEX_URL,
  LEGAL_DOCUMENTS,
  type LegalCategory,
  type LegalDocItem,
} from '../data/legalDocuments';
import type { Lang } from '../lib/i18n';
import { cn } from '../lib/utils';
import { Badge, SectionTitle } from './ui/Primitives';
import { MagicCard } from './ui/MagicEffects';

const CUSTOM_DOCS_KEY = 'vnm_eu_custom_legal_docs_v1';

const CATEGORIES: { id: 'all' | LegalCategory; vi: string; en: string }[] = [
  { id: 'all', vi: 'Tất cả', en: 'All' },
  { id: 'eu_iuu', vi: 'EU IUU & CATCH 2026', en: 'EU IUU & CATCH' },
  { id: 'evfta_origin', vi: 'EVFTA & Xuất xứ EUR.1', en: 'EVFTA & Origin' },
  { id: 'sps_bivalve', vi: 'SPS, BCP & Nhuyễn thể', en: 'SPS & Bivalves' },
  { id: 'air_ics2', vi: 'Hàng không Air, ICS2 & ETS', en: 'Air, ICS2 & ETS' },
  { id: 'vietnam', vi: 'Pháp luật Việt Nam', en: 'Vietnam Law' },
  { id: 'third_country', vi: 'Thị trường thứ 3 (Mỹ/Nhật)', en: '3rd Country (US/JP)' },
  { id: 'custom', vi: 'Tài liệu của tôi', en: 'My Uploads & Links' },
];

export function LegalLibrary({ lang }: { lang: Lang }) {
  const [activeCat, setActiveCat] = useState<'all' | LegalCategory>('all');
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [customDocs, setCustomDocs] = useState<LegalDocItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_DOCS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [uploadedBlobs, setUploadedBlobs] = useState<Record<string, string>>({});
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newAuthority, setNewAuthority] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newScope, setNewScope] = useState('');
  const [newCat, setNewCat] = useState<LegalCategory>('custom');

  const persistCustom = (next: LegalDocItem[]) => {
    setCustomDocs(next);
    try {
      localStorage.setItem(CUSTOM_DOCS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota
    }
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    const item: LegalDocItem = {
      id: `custom-${Date.now()}`,
      code: newCode.trim() || 'CUSTOM DOC',
      titleVi: newTitle.trim(),
      titleEn: newTitle.trim(),
      authority: newAuthority.trim() || (lang === 'vi' ? 'Tài liệu nội bộ / Bổ sung' : 'User Reference'),
      category: newCat,
      scopeVi: newScope.trim() || (lang === 'vi' ? 'Văn bản / đường dẫn tham khảo do người dùng thêm.' : 'User-added compliance document or link.'),
      scopeEn: newScope.trim() || 'User-added compliance document or reference link.',
      officialUrl: newUrl.trim().startsWith('http') ? newUrl.trim() : `https://${newUrl.trim()}`,
      appliesTo: ['Custom'],
      isCustom: true,
    };
    persistCustom([item, ...customDocs]);
    setNewCode('');
    setNewTitle('');
    setNewAuthority('');
    setNewUrl('');
    setNewScope('');
    setShowAddForm(false);
  };

  const handleUploadLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    const id = `upload-${Date.now()}`;
    setUploadedBlobs((prev) => ({ ...prev, [id]: blobUrl }));
    const item: LegalDocItem = {
      id,
      code: file.name.split('.').pop()?.toUpperCase() || 'PDF',
      titleVi: file.name,
      titleEn: file.name,
      authority: lang === 'vi' ? 'File tải lên cục bộ (phiên làm việc)' : 'Local Uploaded File (session)',
      category: 'custom',
      scopeVi: `Dung lượng ${(file.size / 1024).toFixed(0)} KB — mở xem trực tiếp trên trình duyệt (không gửi lên máy chủ).`,
      scopeEn: `Size ${(file.size / 1024).toFixed(0)} KB — opened locally in browser (100% private).`,
      officialUrl: blobUrl,
      appliesTo: ['Local Upload'],
      isCustom: true,
    };
    persistCustom([item, ...customDocs]);
    setActiveCat('custom');
    e.target.value = '';
  };

  const handleDeleteCustom = (id: string) => {
    persistCustom(customDocs.filter((d) => d.id !== id));
  };

  const allDocs = useMemo(() => [...customDocs, ...LEGAL_DOCUMENTS], [customDocs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allDocs.filter((d) => {
      if (activeCat !== 'all' && d.category !== activeCat) return false;
      if (!q) return true;
      return (
        d.code.toLowerCase().includes(q) ||
        d.titleVi.toLowerCase().includes(q) ||
        d.titleEn.toLowerCase().includes(q) ||
        d.scopeVi.toLowerCase().includes(q) ||
        d.scopeEn.toLowerCase().includes(q) ||
        d.authority.toLowerCase().includes(q)
      );
    });
  }, [allDocs, activeCat, query]);

  return (
    <div className="space-y-6">
      <MagicCard className="p-5 sm:p-6">
        <div className="space-y-4">
          <SectionTitle
            eyebrow={lang === 'vi' ? 'Thư viện Pháp lý & Tuân thủ' : 'Legal & Regulatory Repository'}
            title={
              lang === 'vi'
                ? 'Văn bản Pháp lý Xuất khẩu Thủy sản sang EU (24 PDF Google Drive + Mở rộng)'
                : 'EU Seafood Export Legal Library (24 Google Drive PDFs + Extended Rules)'
            }
            subtitle={
              lang === 'vi'
                ? 'Toàn bộ 24 văn bản pháp lý gốc từ nghiên cứu Ver4 đã gắn liên kết trực tiếp tới Google Drive, bổ sung quy định cho nhuyễn thể hai mảnh vỏ, kim loại nặng/RASFF và tuyến hàng không (IATA PCR, ICS2, 4h CATCH).'
                : 'All 24 original Ver4 legal PDFs linked directly to Google Drive, supplemented with bivalve SPS, heavy-metal limits, and air cargo (IATA PCR, ICS2, 4h CATCH) regulations.'
            }
            right={
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={DRIVE_FOLDER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-teal)] text-white px-3.5 py-2 text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  {lang === 'vi' ? 'Kho Google Drive (24 PDF)' : 'Google Drive Folder'}
                </a>
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--brand-signal)] transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[var(--brand-signal)]" />
                  {lang === 'vi' ? 'Upload PDF' : 'Upload PDF'}
                  <input type="file" accept=".pdf,.doc,.docx,.md,.txt" onChange={handleUploadLocalFile} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-ink)] text-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {lang === 'vi' ? 'Thêm Link' : 'Add Link'}
                </button>
              </div>
            }
          />

          {/* Quick Sea vs Air vs Extended HS strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div className="editorial-subtle rounded-xl p-3 flex items-start gap-2.5 text-xs">
              <ShieldCheck className="w-4 h-4 text-[var(--brand-teal)] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[var(--text-main)]">
                  {lang === 'vi' ? 'Đường biển (Sea Reefer)' : 'Maritime Sea Reefer'}
                </div>
                <p className="text-[var(--text-muted)] mt-0.5">
                  {lang === 'vi'
                    ? 'Nộp CATCH trước 72 giờ (3 ngày làm việc); EU ETS 100% (2026); ICS2 Release 3.'
                    : '72h pre-arrival CATCH filing; 100% EU ETS phase-in (2026); ICS2 Release 3.'}
                </p>
              </div>
            </div>
            <div className="editorial-subtle rounded-xl p-3 flex items-start gap-2.5 text-xs">
              <Plane className="w-4 h-4 text-[var(--brand-signal)] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[var(--text-main)]">
                  {lang === 'vi' ? 'Đường hàng không (AMS / FRA / CDG)' : 'Air Freight (AMS / FRA / CDG)'}
                </div>
                <p className="text-[var(--text-muted)] mt-0.5">
                  {lang === 'vi'
                    ? 'Nộp CATCH trước 4 giờ hạ cánh (Điều 16.1); bắt buộc ICS2 PLACI & đóng gói IATA PCR.'
                    : '4h pre-arrival CATCH (Art. 16.1); mandatory ICS2 PLACI & IATA PCR thermal packaging.'}
                </p>
              </div>
            </div>
            <div className="editorial-subtle rounded-xl p-3 flex items-start gap-2.5 text-xs">
              <Scale className="w-4 h-4 text-[var(--brand-brass)] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[var(--text-main)]">
                  {lang === 'vi' ? 'Danh mục tổng hợp (Index)' : 'Master Document Index'}
                </div>
                <p className="text-[var(--text-muted)] mt-0.5">
                  <a
                    href={DRIVE_INDEX_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--brand-signal)] font-semibold hover:underline"
                  >
                    00_INDEX_Legal_Documents.md ↗
                  </a>{' '}
                  {lang === 'vi' ? '— đối chiếu đầy đủ 28 nguồn pháp lý.' : '— complete 28-source legal index.'}
                </p>
              </div>
            </div>
          </div>

          {showAddForm && (
            <form onSubmit={handleAddLink} className="editorial-subtle rounded-xl p-4 space-y-3 border border-[var(--brand-signal)]/40">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--brand-signal)]">
                {lang === 'vi' ? 'Gắn thêm đường dẫn văn bản / SOP của doanh nghiệp (lưu trên máy này)' : 'Add Custom Legal URL / Internal SOP (saved locally)'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input
                  type="text"
                  placeholder={lang === 'vi' ? 'Ký hiệu (vd: SOP-2026)' : 'Code (e.g. SOP-2026)'}
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="editorial-input rounded-lg px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder={lang === 'vi' ? 'Tên văn bản / tài liệu *' : 'Document Title *'}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="editorial-input rounded-lg px-3 py-2 sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder={lang === 'vi' ? 'Cơ quan ban hành / Nguồn' : 'Authority / Source'}
                  value={newAuthority}
                  onChange={(e) => setNewAuthority(e.target.value)}
                  className="editorial-input rounded-lg px-3 py-2"
                />
                <input
                  type="url"
                  required
                  placeholder="https://drive.google.com/..."
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="editorial-input rounded-lg px-3 py-2 sm:col-span-2"
                />
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as LegalCategory)}
                  className="editorial-input cursor-pointer rounded-lg px-3 py-2"
                >
                  {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'vi' ? c.vi : c.en}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder={lang === 'vi' ? 'Ghi chú phạm vi áp dụng...' : 'Scope / applicability notes...'}
                  value={newScope}
                  onChange={(e) => setNewScope(e.target.value)}
                  className="editorial-input rounded-lg px-3 py-2 sm:col-span-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="cursor-pointer rounded-lg px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-main)]"
                >
                  {lang === 'vi' ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg bg-[var(--brand-signal)] text-white px-4 py-1.5 text-xs font-semibold"
                >
                  {lang === 'vi' ? 'Lưu vào thư viện' : 'Save to Library'}
                </button>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-soft)]">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCat(c.id)}
                  className={cn(
                    'cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-all',
                    activeCat === c.id
                      ? 'bg-[var(--brand-ink)] text-[var(--bg-card)] border-transparent'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-soft)] hover:border-[var(--border-strong)]'
                  )}
                >
                  {lang === 'vi' ? c.vi : c.en}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'vi' ? 'Tìm văn bản (vd: 1005, CATCH, ICS2...)' : 'Search (e.g. 1005, CATCH, ICS2...)'}
                className="editorial-input w-full rounded-xl pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>
      </MagicCard>

      {/* Document Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((doc) => {
          const primaryHref = doc.driveUrl || uploadedBlobs[doc.id];
          return (
            <MagicCard key={doc.id} className="p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={doc.isCustom ? 'signal' : doc.driveUrl ? 'teal' : 'ink'}>
                      {doc.code}
                    </Badge>
                    {doc.appliesTo.map((tag) => (
                      <Badge key={tag} tone="stone" className="text-[10px]">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  {doc.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(doc.id)}
                      className="cursor-pointer text-[var(--text-muted)] hover:text-[var(--brand-crimson)] p-1"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <h3 className="font-editorial text-base font-semibold text-[var(--text-main)] leading-snug">
                  {lang === 'vi' ? doc.titleVi : doc.titleEn}
                </h3>
                <div className="text-[11px] font-medium text-[var(--text-muted)]">{doc.authority}</div>
                <p className="text-xs text-[var(--text-sub)] leading-relaxed">
                  {lang === 'vi' ? doc.scopeVi : doc.scopeEn}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-soft)]">
                <div className="flex flex-wrap items-center gap-2">
                  {primaryHref && (
                    <a
                      href={primaryHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-teal)] text-white px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {doc.driveUrl
                        ? lang === 'vi'
                          ? 'Mở PDF (Google Drive)'
                          : 'Open PDF (Drive)'
                        : lang === 'vi'
                          ? 'Mở file tải lên'
                          : 'Open Uploaded File'}
                    </a>
                  )}
                  {(!doc.isCustom || !uploadedBlobs[doc.id]) && (
                    <a
                      href={doc.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--brand-signal)] transition-colors"
                    >
                      {doc.isCustom ? <Link2 className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
                      {lang === 'vi' ? 'Cổng chính thức' : 'Official Portal'}
                    </a>
                  )}
                </div>
                {doc.driveUrl && (
                  <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                    Google Drive PDF
                  </span>
                )}
              </div>
            </MagicCard>
          );
        })}
      </div>
    </div>
  );
}
