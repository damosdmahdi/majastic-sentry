import { ParsedObsidianNote, VaultFile, VaultIndexResult } from '@/types';

export const DEMO_VAULT_REPO = 'majastic/obsidian-vault-k11';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __obsidianVaultIndexCache: Map<string, CacheEntry<VaultIndexResult>> | undefined;
  // eslint-disable-next-line no-var
  var __obsidianVaultNoteCache: Map<string, CacheEntry<string>> | undefined;
}

function getIndexCache(): Map<string, CacheEntry<VaultIndexResult>> {
  if (!globalThis.__obsidianVaultIndexCache) {
    globalThis.__obsidianVaultIndexCache = new Map();
  }
  return globalThis.__obsidianVaultIndexCache;
}

function getNoteCache(): Map<string, CacheEntry<string>> {
  if (!globalThis.__obsidianVaultNoteCache) {
    globalThis.__obsidianVaultNoteCache = new Map();
  }
  return globalThis.__obsidianVaultNoteCache;
}

export function normalizeGithubRepo(input?: string | null): string | null {
  let raw = (input ?? '').trim();
  if (!raw) return null;

  const urlMatch = raw.match(/github\.com[:/]+([^/\s]+\/[^/\s#?]+)/i);
  if (urlMatch) {
    raw = urlMatch[1];
  }

  raw = raw.replace(/^\/+|\/+$/g, '');
  raw = raw.replace(/\.git$/i, '');

  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(raw)) {
    return null;
  }

  return raw;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getVaultToken(): string | null {
  const token = process.env.OBSIDIAN_GITHUB_PAT || process.env.GITHUB_PAT;
  return token?.trim() || null;
}

function buildGithubHeaders(accept: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    'User-Agent': 'Majastic-Sentry-Obsidian-Reader',
  };
  const token = getVaultToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function buildFileMeta(path: string, relative: string): VaultFile {
  const parts = relative.split('/');
  const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : 'Root';
  const filename = parts[parts.length - 1];
  const title = filename.replace(/\.md$/i, '').replace(/[-_]/g, ' ');
  return { path, relative, folder, filename, title };
}

const DEMO_CONTENTS: Record<string, string> = {
  '00_Start-Here/00-Selamat-Datang.md': `---
type: handbook
scope: Satu Vault untuk Semua Projek
audience: Fullstack, UI/FE, Business & PM
tags: onboarding, bisnis-proses, coding-standard
---
# Buku Panduan Utama Tim Developer Majastic

> [!info] Arsitektur Vault: Satu untuk Semua
> Vault ini berfungsi sebagai **Single Source of Truth** untuk seluruh dokumen pengetahuan, SOP GitHub/PR, standar arsitektur, dan alur kerja tim di Majastic Sentry. Detail teknis endpoint atau use case spesifik tetap berada di tab **Use Case & Bisnis**, sementara Vault ini menjaga **aturan proses bisnis, standar koding, dan panduan kolaborasi tim**.

## Peta Bacaan Wajib
1. Pahami ritme sprint mingguan dan review PR berjenjang di [[01-Aturan-Sprint-dan-PR]].
2. Pelajari alur kerja proses bisnis tim dari analisis sampai rilis di [[01-Alur-Proses-Bisnis-Umum]].
3. Pelajari struktur proyek Laravel & aturan arsitektur bersama di [[01-Peta-Sistem-Laravel]].
4. Ikuti disiplin branch GitHub organisasi di [[01-Aturan-GitHub-Branch-dan-Commit]] serta rambu Guardrail AI di [[02-Aturan-Laravel-dan-Guardrail-AI]].
5. Gunakan format baku serah terima bulanan pada [[01-Template-Log-Estafet-Bulanan]].`,

  '00_Start-Here/01-Aturan-Sprint-dan-PR.md': `---
type: sop
sprint: Weekly Online + Evaluation
status: enforced
---
# Aturan Main Sprint, Review Berjenjang & Pull Request

> [!warning] Ritme Sprint & Quality Gate
> Setiap tugas di Papan Tugas harus jelas konteks Use Case-nya, dilaporkan jika terkena blocker (>48 jam), dan wajib melewati pemeriksaan Pull Request sebelum disetujui PM ke status \`DONE\`.

## Alur Review PR (Anti AI-Zombie)
1. Setiap proyek terhubung ke **1 repositori resmi organisasi GitHub** yang didaftarkan oleh Project Manager (PM).
2. Developer mengambil task dari Papan Tugas, bekerja di branch fitur masing-masing (\`feat/...\`), lalu menautkan **nomor/URL PR resmi proyek**.
3. Sistem **Guardrail PR** memindai daftar file yang berubah pada PR GitHub secara otomatis ([[02-Aturan-Laravel-dan-Guardrail-AI]]).
4. **Project Manager (PM)** melakukan review final sebelum menyetujui kartu ke \`DONE\`.`,

  '01_Proses-Bisnis/01-Alur-Proses-Bisnis-Umum.md': `---
type: business-process
tags: workflow, tefa, sop
---
# Alur Proses Bisnis Umum Eksekusi Proyek

> [!tip] Fokus Kolaborasi Terukur
> Seluruh tim (Business, UI/UX, UI/FE, Fullstack, dan PM) bekerja dalam alur terstruktur: kebutuhan bisnis dipetakan ke Use Case, diselaraskan dengan Figma, lalu dieksekusi bertahap di Sprint.

## Tahapan Siklus Kerja Tim
1. **Penentuan Masalah & Domain Bisnis**: Business & PM menetapkan target bisnis, Use Case, serta acceptance criteria.
2. **Penyelarasan Desain UI & Kontrak API**: Frame Figma ditautkan di Use Case dan daftar endpoint/slicing dipecah menjadi task terukur.
3. **Eksekusi Sprint**: Developer memindahkan kartu \`TODO\` → \`IN_PROGRESS\` dan wajib mencatat kendala ke status \`BLOCKED\` bila terhambat.
4. **Quality Gate & PR Review**: Setiap kode wajib melewati Pull Request resmi dan lolos pemeriksaan Guardrail PR.
5. **Rekap & Evaluasi ke Obsidian**: PM menarik laporan progres Markdown berkala untuk catatan evaluasi tim.`,

  '02_Standar-Coding-Git/01-Aturan-GitHub-Branch-dan-Commit.md': `---
type: coding-standard
vcs: GitHub Organization
---
# Aturan Repositori Resmi GitHub, Branching & Commit

> [!danger] Dilarang Push Langsung ke Branch Main
> Seluruh pekerjaan wajib masuk lewat **Pull Request** pada repositori resmi proyek. Perubahan langsung ke \`main\` berisiko merusak environment tim lain.

## Standar Penamaan Branch & Commit
- **Branch kerja**: gunakan format \`feat/<nama-fitur-singkat>\` atau \`fix/<nama-bug>\` (misal: \`feat/validasi-presensi\`).
- **Conventional Commits**: awali pesan commit dengan \`feat:\`, \`fix:\`, \`refactor:\`, \`style:\`, atau \`docs:\` agar histori proyek mudah dibaca.
- **Ukuran PR**: usahakan 1 task Papan = 1 PR kecil yang fokus agar mudah di-review.`,

  '02_Standar-Coding-Git/01-Peta-Sistem-Laravel.md': `---
type: coding-standard
stack: Laravel Architecture
tags: laravel, inertia, vue, coding-convention
---
# Standar Struktur Kode & Konvensi Laravel + Vue Tim

> [!info] Prinsip Kode Rapi & Mudah Dilanjutkan
> Kode bukan hanya untuk berjalan hari ini, melainkan harus mudah dibaca oleh seluruh anggota tim saat melanjutkan sprint berikutnya.

## Aturan Penulisan Kode di Proyek Laravel + Inertia
1. **Controller Tipis (\`app/Http/Controllers\`)**: Fokus pada validasi input, memanggil Service/Model, dan mengembalikan response Inertia.
2. **Logika Bisnis di Service (\`app/Services\`)**: Query kompleks, integrasi API eksternal, dan perhitungan aturan bisnis diletakkan terpisah agar bisa dipakai ulang.
3. **Konfigurasi via \`config/\`**: Jangan memanggil \`env()\` langsung di controller/service; selalu lewat \`config(...)\`.
4. **Proteksi Mass Assignment**: Pastikan kolom baru di migration selalu didaftarkan dengan tepat pada \`$fillable\` Model.`,

  '02_Standar-Coding-Git/02-Aturan-Laravel-dan-Guardrail-AI.md': `---
type: guardrail
status: enforced
tags: auto-guardrail, github-pr, ai-safety
---
# Aturan Guardrail PR & Penggunaan AI Coding Assistant

> [!warning] Wajib Review Setiap Diff Hasil AI
> Tim boleh memakai asisten AI untuk mempercepat coding, namun bertanggung jawab penuh memahami setiap baris kode yang disetor ke PR.

## Kebijakan Pemeriksaan Guardrail
- **Status \`FAILED\` (Diblokir)**: PR menyentuh \`.env\`, \`.env.*\` (kecuali \`.env.example\`), \`vendor/\`, atau \`node_modules/\`. Wajib dibersihkan sebelum bisa masuk kolom \`REVIEW\`.
- **Status \`WARNING\` (\`AI-Diff Alert\`)**: PR memodifikasi file fondasi arsitektur seperti \`HandleInertiaRequests.php\`, \`bootstrap/app.php\`, \`composer.json\`, \`package.json\`, \`vite.config.js\`, \`docker-compose.yml\`, atau \`.env.example\`.
- **Status \`PASSED\`**: PR bersih, hanya mengubah file fitur dalam cakupan tugas.`,

  '03_Estafet-Progres/01-Template-Log-Estafet-Bulanan.md': `---
type: template
usage: Evaluasi Sprint & Serah Terima
---
# Template Catatan Estafet & Evaluasi Tim

Gunakan poin di bawah ini saat review sprint sebagai bahan serah terima tim:
- **Periode Sprint**: Minggu aktif berjalan
- **Target Bisnis yang Tercapai**: Use Case dan tugas yang sudah lolos ke status \`DONE\`
- **Hambatan & Utang Teknis (*Tech Debt*)**: Blocker aktif, PR dengan \`AI-Diff Alert\`, atau konfigurasi yang perlu perhatian khusus
- **Tindak Lanjut**: Prioritas tugas untuk sprint berikutnya.`,
};

function getDemoFileList(): VaultFile[] {
  return Object.keys(DEMO_CONTENTS).map((path) => buildFileMeta(path, path));
}

export async function getVaultIndex(
  repoInput?: string | null,
  branchInput?: string | null,
  rootPathInput?: string | null,
  forceRefresh = false
): Promise<VaultIndexResult> {
  const defaultVault = process.env.OBSIDIAN_VAULT_REPO || DEMO_VAULT_REPO;
  const repo =
    normalizeGithubRepo(repoInput) ||
    (repoInput ?? '').trim() ||
    normalizeGithubRepo(defaultVault) ||
    defaultVault;
  const branch = (branchInput ?? '').trim() || process.env.OBSIDIAN_VAULT_BRANCH || 'main';
  const rootPath = (rootPathInput ?? '').trim().replace(/^\/+|\/+$/g, '');

  if (
    process.env.PORTFOLIO_DEMO === 'true' ||
    !repo ||
    repo === DEMO_VAULT_REPO
  ) {
    return {
      source: 'demo',
      repo: repo || DEMO_VAULT_REPO,
      branch,
      error: null,
      files: getDemoFileList(),
    };
  }

  const cacheKey = `${repo}|${branch}|${rootPath}`;
  const cache = getIndexCache();

  if (forceRefresh) {
    cache.delete(cacheKey);
  } else {
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }
  }

  const headers = buildGithubHeaders('application/vnd.github.v3+json');
  const hasToken = Boolean(getVaultToken());

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
      {
        headers,
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) {
      const hint =
        res.status === 401 || res.status === 403
          ? 'Akses repo private ditolak. Pastikan GITHUB_PAT atau OBSIDIAN_GITHUB_PAT di Vercel valid dan memiliki izin baca repo tersebut.'
          : res.status === 404 && !hasToken
          ? 'Repo bersifat private atau tidak ditemukan. Pasang GITHUB_PAT (atau OBSIDIAN_GITHUB_PAT) di Vercel agar repo private dapat dibaca.'
          : res.status === 404
          ? `Repo atau branch "${branch}" tidak ditemukan. Pastikan nama repo, branch (main/master), dan izin token mencakup "${repo}".`
          : `HTTP ${res.status}.`;
      return {
        source: 'fallback',
        repo,
        branch,
        error: `Tidak bisa membaca GitHub tree (${repo}@${branch}): ${hint} Menampilkan Vault Standar Bawaan sementara.`,
        files: getDemoFileList(),
      };
    }

    const payload = await res.json();
    const tree: Array<{ path?: string; type?: string }> = payload.tree || [];

    const files: VaultFile[] = [];
    for (const item of tree) {
      if (item.type !== 'blob' || !item.path) continue;
      if (!item.path.toLowerCase().endsWith('.md')) continue;
      if (rootPath !== '' && !item.path.startsWith(`${rootPath}/`)) continue;

      const relative = rootPath !== '' ? item.path.slice(rootPath.length + 1) : item.path;
      files.push(buildFileMeta(item.path, relative));
    }

    files.sort((a, b) => a.relative.localeCompare(b.relative));

    if (files.length === 0) {
      return {
        source: 'fallback',
        repo,
        branch,
        error: `Repository ${repo} tidak memiliki file .md di path tersebut. Menampilkan Vault Standar Bawaan.`,
        files: getDemoFileList(),
      };
    }

    const result: VaultIndexResult = {
      source: 'github',
      repo,
      branch,
      error: null,
      files,
    };

    cache.set(cacheKey, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
    return result;
  } catch (err: any) {
    return {
      source: 'fallback',
      repo,
      branch,
      error: `Koneksi GitHub gagal: ${err?.message || 'Network error'}. Menampilkan Vault Standar Bawaan.`,
      files: getDemoFileList(),
    };
  }
}

export async function getNoteContent(
  repo: string,
  branch: string,
  path: string,
  source: VaultIndexResult['source'],
  forceRefresh = false
): Promise<string> {
  if (source !== 'github') {
    return DEMO_CONTENTS[path] || DEMO_CONTENTS['00_Start-Here/00-Selamat-Datang.md'];
  }

  const cacheKey = `${repo}|${branch}|${path}`;
  const cache = getNoteCache();

  if (forceRefresh) {
    cache.delete(cacheKey);
  } else {
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }
  }

  const token = getVaultToken();
  const encodedPath = path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  // Gunakan GitHub Contents API (raw mode) saat token tersedia agar repo organisasi private terbaca stabil
  const fetchUrl = token
    ? `https://api.github.com/repos/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`
    : `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/${encodedPath}`;
  const headers = buildGithubHeaders(token ? 'application/vnd.github.raw+json' : 'text/plain');

  try {
    const res = await fetch(fetchUrl, {
      headers,
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      const text = await res.text();
      cache.set(cacheKey, { value: text, expiresAt: Date.now() + CACHE_TTL_MS });
      return text;
    }

    return `# Catatan Tidak Ditemukan\n\nGagal memuat file \`${path}\` dari GitHub (HTTP ${res.status}).`;
  } catch (err: any) {
    return `# Gagal Memuat Catatan\n\nKoneksi ke GitHub gagal saat memuat \`${path}\`: ${err?.message || 'Network error'}.`;
  }
}

function renderInline(text: string, wikiLookup: Map<string, string>): string {
  let escaped = escapeHtml(text);

  // Obsidian [[Target|Alias]] or [[Target]]
  escaped = escaped.replace(/\[\[([^\]]+)\]\]/g, (_match, inner: string) => {
    const decoded = inner
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    const [rawTarget, rawAlias] = decoded.split('|', 2);
    const target = rawTarget.trim();
    const label = (rawAlias ?? target).trim();

    const lookupKey = target.replace(/\.md$/i, '').toLowerCase();
    const matchedPath = wikiLookup.get(lookupKey);

    if (matchedPath) {
      return `<button type="button" data-wikilink="${escapeHtml(matchedPath)}" class="inline-flex items-center gap-1 font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-1.5 py-0.5 rounded text-xs transition-colors cursor-pointer">[[${escapeHtml(label)}]]</button>`;
    }

    return `<span class="text-purple-600 font-medium text-xs bg-purple-50/50 px-1 rounded">[[${escapeHtml(label)}]]</span>`;
  });

  // Markdown links [Label](https://...)
  escaped = escaped.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-sky-600 hover:underline font-medium">$1 ↗</a>'
  );

  // Inline code `...`
  escaped = escaped.replace(
    /`([^`]+)`/g,
    '<code class="font-mono text-xs bg-slate-100 text-slate-800 border border-slate-200 px-1.5 py-0.5 rounded">$1</code>'
  );

  // Bold **...**
  escaped = escaped.replace(
    /\*\*([^*]+)\*\*/g,
    '<strong class="font-semibold text-slate-900">$1</strong>'
  );

  // Italic *...*
  escaped = escaped.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  return escaped;
}

export function parseObsidianNote(markdown: string, allFiles: VaultFile[]): ParsedObsidianNote {
  const frontmatter: Record<string, string> = {};
  let body = markdown;

  // Extract YAML frontmatter --- ... ---
  const fmMatch = markdown.match(/^\s*---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (fmMatch) {
    const yamlLines = fmMatch[1].split(/\r?\n/);
    for (const line of yamlLines) {
      const kv = line.trim().match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
      if (kv) {
        frontmatter[kv[1]] = kv[2].replace(/^[\s"'[]+|[\s"'\]]+$/g, '');
      }
    }
    body = fmMatch[2];
  }

  const wikiLookup = new Map<string, string>();
  for (const f of allFiles) {
    const slugName = f.filename.replace(/\.md$/i, '');
    const relativeSlug = f.relative.replace(/\.md$/i, '');
    wikiLookup.set(slugName.toLowerCase(), f.path);
    wikiLookup.set(f.path.toLowerCase(), f.path);
    wikiLookup.set(relativeSlug.toLowerCase(), f.path);
  }

  const lines = body.split(/\r?\n/);
  const htmlParts: string[] = [];

  let inCodeBlock = false;
  let codeLang = '';
  let codeLines: string[] = [];
  let listMode: 'ul' | 'ol' | null = null;
  let inCallout = false;
  let calloutType = 'info';
  let calloutTitle = '';
  let calloutBody: string[] = [];

  const flushList = () => {
    if (listMode === 'ul') {
      htmlParts.push('</ul>');
    } else if (listMode === 'ol') {
      htmlParts.push('</ol>');
    }
    listMode = null;
  };

  const flushCallout = () => {
    if (!inCallout) return;
    const lowerType = calloutType.toLowerCase();
    let colors = 'bg-sky-50 border-sky-300 text-sky-900';
    if (lowerType === 'warning' || lowerType === 'caution') {
      colors = 'bg-amber-50 border-amber-300 text-amber-900';
    } else if (lowerType === 'danger' || lowerType === 'error' || lowerType === 'bug') {
      colors = 'bg-rose-50 border-rose-300 text-rose-900';
    } else if (lowerType === 'tip' || lowerType === 'success' || lowerType === 'check') {
      colors = 'bg-emerald-50 border-emerald-300 text-emerald-900';
    }

    const innerHtml = calloutBody
      .map((l) => renderInline(l, wikiLookup))
      .join('<br>');
    const titleSafe = escapeHtml(calloutTitle || calloutType.toUpperCase());

    htmlParts.push(
      `<div class="rounded-xl border ${colors} p-4 my-4"><div class="font-bold text-xs uppercase tracking-wider mb-1">${titleSafe}</div><div class="text-sm leading-relaxed">${innerHtml}</div></div>`
    );
    inCallout = false;
    calloutBody = [];
  };

  for (const line of lines) {
    // Fenced code blocks ```
    const fenceMatch = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (fenceMatch) {
      flushList();
      flushCallout();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLang = fenceMatch[1] || 'text';
        codeLines = [];
      } else {
        const codeEscaped = escapeHtml(codeLines.join('\n'));
        const langLabel = escapeHtml(codeLang);
        htmlParts.push(
          `<div class="my-4 rounded-xl overflow-hidden border border-slate-800 bg-slate-950"><div class="flex items-center justify-between px-3 py-1.5 bg-slate-900 text-[11px] font-mono text-slate-400 border-b border-slate-800"><span>${langLabel}</span></div><pre class="p-3.5 overflow-x-auto text-xs font-mono text-slate-100 leading-relaxed"><code>${codeEscaped}</code></pre></div>`
        );
        inCodeBlock = false;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    // Obsidian Callouts > [!type] Title
    const calloutMatch = line.match(/^>\s*\[!([a-zA-Z0-9_-]+)\]\s*(.*)$/);
    if (calloutMatch) {
      flushList();
      flushCallout();
      inCallout = true;
      calloutType = calloutMatch[1];
      calloutTitle = calloutMatch[2].trim() || calloutMatch[1].charAt(0).toUpperCase() + calloutMatch[1].slice(1);
      continue;
    }

    if (inCallout) {
      if (line.startsWith('>')) {
        calloutBody.push(line.slice(1).trimStart());
        continue;
      }
      flushCallout();
    }

    const trimmed = line.trim();
    if (trimmed === '') {
      flushList();
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      flushList();
      htmlParts.push('<hr class="my-5 border-slate-200">');
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushList();
      const lvl = headingMatch[1].length;
      const cls =
        lvl === 1
          ? 'text-xl font-bold text-slate-900 mt-2 mb-3 pb-2 border-b border-slate-200'
          : lvl === 2
          ? 'text-base font-bold text-slate-900 mt-6 mb-2'
          : lvl === 3
          ? 'text-sm font-bold text-slate-800 mt-4 mb-1.5'
          : 'text-xs font-bold uppercase tracking-wider text-slate-600 mt-3 mb-1';
      htmlParts.push(`<h${lvl} class="${cls}">${renderInline(headingMatch[2], wikiLookup)}</h${lvl}>`);
      continue;
    }

    // Unordered Lists (- / * / checkboxes)
    const ulMatch = trimmed.match(/^[-*]\s+(\[[ xX]\]\s+)?(.+)$/);
    if (ulMatch) {
      if (listMode !== 'ul') {
        flushList();
        htmlParts.push('<ul class="list-disc pl-5 my-2.5 space-y-1.5 text-sm text-slate-700">');
        listMode = 'ul';
      }
      let checkboxHtml = '';
      if (ulMatch[1]) {
        const checked = ulMatch[1].toLowerCase().includes('x');
        checkboxHtml = checked
          ? '<span class="inline-block mr-1.5 text-emerald-600 font-bold">☑</span>'
          : '<span class="inline-block mr-1.5 text-slate-400">☐</span>';
      }
      htmlParts.push(`<li>${checkboxHtml}${renderInline(ulMatch[2], wikiLookup)}</li>`);
      continue;
    }

    // Ordered Lists (1. ...)
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listMode !== 'ol') {
        flushList();
        htmlParts.push('<ol class="list-decimal pl-5 my-2.5 space-y-1.5 text-sm text-slate-700">');
        listMode = 'ol';
      }
      htmlParts.push(`<li>${renderInline(olMatch[1], wikiLookup)}</li>`);
      continue;
    }

    // Plain blockquote
    if (trimmed.startsWith('>')) {
      flushList();
      const quoteContent = renderInline(trimmed.slice(1).trimStart(), wikiLookup);
      htmlParts.push(
        `<blockquote class="border-l-4 border-slate-300 pl-3 py-1 my-3 text-sm text-slate-600 italic bg-slate-50 rounded-r-lg">${quoteContent}</blockquote>`
      );
      continue;
    }

    flushList();
    htmlParts.push(`<p class="text-sm text-slate-700 leading-relaxed my-2.5">${renderInline(trimmed, wikiLookup)}</p>`);
  }

  flushList();
  flushCallout();

  return {
    frontmatter,
    html: htmlParts.join('\n'),
  };
}
