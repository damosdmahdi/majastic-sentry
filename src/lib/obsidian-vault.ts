import type { ParsedObsidianNote, VaultFile, VaultIndexResult } from '@/types';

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
| Status | Pemicu di Pull Request | Dampak pada Papan Tugas |
| :--- | :--- | :--- |
| **FAILED** | Menyentuh \`.env\`, \`.env.*\`, \`vendor/\`, \`node_modules/\` | Diblokir masuk kolom \`REVIEW\` |
| **WARNING** | Mengubah \`HandleInertiaRequests.php\`, \`docker-compose.yml\`, \`package.json\` | Muncul badge **AI-Diff Alert** |
| **PASSED** | Hanya mengubah file fitur dalam cakupan tugas | Lolos ke kolom \`REVIEW\` |`,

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

function resolveWikiTarget(rawInner: string, wikiLookup: Map<string, string>) {
  const [rawTarget, rawAlias] = rawInner.split('|', 2);
  const fullTarget = rawTarget.trim();
  const [pagePart, anchorPart] = fullTarget.split('#', 2);
  const cleanPage = pagePart.trim();
  const label = (rawAlias ?? (anchorPart ? `${cleanPage || 'Bagian'} › ${anchorPart}` : fullTarget)).trim();

  const lookupKey = cleanPage.replace(/\.md$/i, '').toLowerCase();
  const matchedPath = cleanPage ? wikiLookup.get(lookupKey) : undefined;

  return { matchedPath, label };
}

function renderInline(text: string, wikiLookup: Map<string, string>): string {
  // Strip Obsidian inline comments %%...%%
  const withoutComments = text.replace(/%%[\s\S]*?%%/g, '');

  // 1. Protect inline code spans (`...` or ``...``) BEFORE escaping/markdown transforms
  const codeTokens: string[] = [];
  const withCodeTokens = withoutComments.replace(/(``[^`]+``|`[^`\n]+`)/g, (match) => {
    const inner = match.startsWith('``') ? match.slice(2, -2).trim() : match.slice(1, -1);
    const token = `\u0000CODE${codeTokens.length}\u0000`;
    codeTokens.push(
      `<code class="font-mono text-[11px] bg-slate-100 text-slate-800 border border-slate-200 px-1.5 py-0.5 rounded">${escapeHtml(inner)}</code>`
    );
    return token;
  });

  // 2. Protect [[Wikilinks]] & ![[Embeds]] before HTML escaping so & or quotes inside don't break
  const linkTokens: string[] = [];
  let tokenized = withCodeTokens.replace(/(!?)\[\[([^\]]+)\]\]/g, (_match, isEmbed: string, inner: string) => {
    const { matchedPath, label } = resolveWikiTarget(inner, wikiLookup);
    const token = `\u0000LINK${linkTokens.length}\u0000`;

    if (matchedPath) {
      linkTokens.push(
        `<button type="button" data-wikilink="${escapeHtml(matchedPath)}" class="inline-flex items-center gap-1 font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-1.5 py-0.5 rounded text-xs transition-colors cursor-pointer">${isEmbed ? '📎 ' : ''}[[${escapeHtml(label)}]]</button>`
      );
    } else {
      linkTokens.push(
        `<span class="text-purple-600 font-medium text-xs bg-purple-50/50 px-1 rounded">${isEmbed ? '📎 ' : ''}[[${escapeHtml(label)}]]</span>`
      );
    }
    return token;
  });

  // 3. Protect Markdown links [Label](url) and images ![Alt](url)
  tokenized = tokenized.replace(/(!?)\[([^\]]+)\]\(([^)\s]+(?:\([^)]*\)[^)\s]*)*)\)/g, (_m, isImg: string, rawLabel: string, rawUrl: string) => {
    const url = rawUrl.trim();
    const token = `\u0000LINK${linkTokens.length}\u0000`;

    if (isImg && /^https?:\/\//i.test(url)) {
      linkTokens.push(
        `<img src="${escapeHtml(url)}" alt="${escapeHtml(rawLabel)}" class="max-w-full rounded-xl border border-slate-200 my-2" loading="lazy" />`
      );
      return token;
    }

    if (/^https?:\/\//i.test(url)) {
      linkTokens.push(
        `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="text-sky-600 hover:underline font-medium">${escapeHtml(rawLabel)} ↗</a>`
      );
      return token;
    }

    // Relative .md link in vault
    const cleanRel = decodeURIComponent(url.split('#')[0]).replace(/^\.\//, '').replace(/\.md$/i, '').toLowerCase();
    const matched = wikiLookup.get(cleanRel) || wikiLookup.get(cleanRel.split('/').pop() || '');
    if (matched) {
      linkTokens.push(
        `<button type="button" data-wikilink="${escapeHtml(matched)}" class="text-purple-700 hover:underline font-medium cursor-pointer">${escapeHtml(rawLabel)}</button>`
      );
      return token;
    }

    linkTokens.push(escapeHtml(`[${rawLabel}](${url})`));
    return token;
  });

  // 4. Escape remaining HTML safely (handling escaped pipes \| as literal |)
  let escaped = escapeHtml(tokenized.replace(/\\\|/g, '|'));

  // 5. Inline typography transforms
  // Strikethrough ~~...~~
  escaped = escaped.replace(/~~([^~]+)~~/g, '<del class="text-slate-400 line-through">$1</del>');

  // Obsidian Highlight ==...==
  escaped = escaped.replace(/==([^=]+)==/g, '<mark class="bg-amber-100 text-amber-950 px-1 rounded">$1</mark>');

  // Bold **...** and __...__
  escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>');
  escaped = escaped.replace(/(^|[^\w])__([^_]+)__(?=[^\w]|$)/g, '$1<strong class="font-semibold text-slate-900">$2</strong>');

  // Italic *...* and _..._ (avoid breaking snake_case like id_indikator)
  escaped = escaped.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  escaped = escaped.replace(/(^|[^\w])_([^_\n]+)_(?=[^\w]|$)/g, '$1<em>$2</em>');

  // 6. Restore protected tokens
  escaped = escaped.replace(/\u0000LINK(\d+)\u0000/g, (_m, idx) => linkTokens[Number(idx)] ?? '');
  escaped = escaped.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx) => codeTokens[Number(idx)] ?? '');

  return escaped;
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) {
    trimmed = trimmed.slice(1);
  }
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) {
    trimmed = trimmed.slice(0, -1);
  }

  const cells: string[] = [];
  let current = '';
  let inBacktick = false;
  let wikiDepth = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    const next = trimmed[i + 1];

    if (ch === '\\' && next === '|') {
      current += '\\|';
      i++;
      continue;
    }

    if (ch === '`') {
      inBacktick = !inBacktick;
      current += ch;
      continue;
    }

    if (!inBacktick) {
      if (ch === '[' && next === '[') {
        wikiDepth++;
        current += '[[';
        i++;
        continue;
      }
      if (ch === ']' && next === ']' && wikiDepth > 0) {
        wikiDepth--;
        current += ']]';
        i++;
        continue;
      }
      if (ch === '|' && wikiDepth === 0) {
        cells.push(current.trim());
        current = '';
        continue;
      }
    }

    current += ch;
  }

  cells.push(current.trim());
  return cells;
}

function parseTableAlignments(line: string): Array<'left' | 'center' | 'right'> | null {
  if (!line.includes('|')) return null;
  const cells = splitTableRow(line);
  if (cells.length === 0) return null;

  const alignments: Array<'left' | 'center' | 'right'> = [];
  for (const cell of cells) {
    const clean = cell.trim();
    if (!/^:?-{1,}:?$/.test(clean)) {
      return null;
    }
    if (clean.startsWith(':') && clean.endsWith(':')) {
      alignments.push('center');
    } else if (clean.endsWith(':')) {
      alignments.push('right');
    } else {
      alignments.push('left');
    }
  }
  return alignments;
}

function parseYamlFrontmatter(markdown: string): { frontmatter: Record<string, string>; body: string } {
  const frontmatter: Record<string, string> = {};
  const fmMatch = markdown.match(/^\s*---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!fmMatch) {
    return { frontmatter, body: markdown };
  }

  const yamlLines = fmMatch[1].split(/\r?\n/);
  let currentArrayKey: string | null = null;
  const arrayValues: Record<string, string[]> = {};

  for (const rawLine of yamlLines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const listItemMatch = rawLine.match(/^\s+-\s+(.+)$/);
    if (listItemMatch && currentArrayKey) {
      if (!arrayValues[currentArrayKey]) arrayValues[currentArrayKey] = [];
      arrayValues[currentArrayKey].push(listItemMatch[1].replace(/^[\s"']+|[\s"']+$/g, ''));
      continue;
    }

    const kv = trimmed.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (kv) {
      const key = kv[1];
      const val = kv[2].trim();
      if (val === '' || val === '[]') {
        currentArrayKey = key;
        if (!arrayValues[key]) arrayValues[key] = [];
      } else {
        currentArrayKey = null;
        frontmatter[key] = val.replace(/^[\s"'[]+|[\s"'\]]+$/g, '');
      }
    }
  }

  for (const [k, vals] of Object.entries(arrayValues)) {
    if (vals.length > 0 && !frontmatter[k]) {
      frontmatter[k] = vals.join(', ');
    }
  }

  return { frontmatter, body: fmMatch[2] };
}

export function parseObsidianNote(markdown: string, allFiles: VaultFile[]): ParsedObsidianNote {
  // Strip multi-line Obsidian comments %%...%%
  const strippedComments = markdown.replace(/%%[\s\S]*?%%/g, '');
  const { frontmatter, body } = parseYamlFrontmatter(strippedComments);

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
  let codeFenceMarker = '```';
  let codeLang = '';
  let codeLines: string[] = [];

  const listStack: Array<{ type: 'ul' | 'ol'; indent: number }> = [];

  let inCallout = false;
  let calloutType = 'info';
  let calloutTitle = '';
  let calloutBody: string[] = [];

  const closeAllLists = (targetIndent = -1) => {
    while (listStack.length > 0 && listStack[listStack.length - 1].indent > targetIndent) {
      const popped = listStack.pop()!;
      htmlParts.push(popped.type === 'ul' ? '</ul>' : '</ol>');
    }
  };

  const flushCallout = () => {
    if (!inCallout) return;
    const lowerType = calloutType.toLowerCase();
    let colors = 'bg-sky-50 border-sky-300 text-sky-900';
    if (['warning', 'caution', 'attention'].includes(lowerType)) {
      colors = 'bg-amber-50 border-amber-300 text-amber-900';
    } else if (['danger', 'error', 'bug', 'fail', 'failure'].includes(lowerType)) {
      colors = 'bg-rose-50 border-rose-300 text-rose-900';
    } else if (['tip', 'hint', 'success', 'check', 'done'].includes(lowerType)) {
      colors = 'bg-emerald-50 border-emerald-300 text-emerald-900';
    } else if (['example', 'abstract', 'summary', 'tldr'].includes(lowerType)) {
      colors = 'bg-purple-50 border-purple-300 text-purple-900';
    } else if (['quote', 'cite'].includes(lowerType)) {
      colors = 'bg-slate-50 border-slate-300 text-slate-800';
    }

    const innerHtml = calloutBody
      .map((l) => (l.trim() === '' ? '<div class="h-2"></div>' : `<div>${renderInline(l, wikiLookup)}</div>`))
      .join('');
    const titleSafe = escapeHtml(calloutTitle || calloutType.toUpperCase());

    htmlParts.push(
      `<div class="rounded-xl border ${colors} p-4 my-4"><div class="font-bold text-xs uppercase tracking-wider mb-1.5">${titleSafe}</div><div class="text-sm leading-relaxed space-y-1">${innerHtml}</div></div>`
    );
    inCallout = false;
    calloutBody = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 1. Fenced code blocks (``` or ~~~)
    if (!inCodeBlock) {
      const fenceOpen = line.match(/^(`{3,}|~{3,})([a-zA-Z0-9_+-]*)\s*$/);
      if (fenceOpen) {
        closeAllLists();
        flushCallout();
        inCodeBlock = true;
        codeFenceMarker = fenceOpen[1];
        codeLang = fenceOpen[2] || 'text';
        codeLines = [];
        continue;
      }
    } else {
      const fenceCloseRegex = new RegExp(`^${codeFenceMarker[0]}{${codeFenceMarker.length},}\\s*$`);
      if (fenceCloseRegex.test(line)) {
        const codeEscaped = escapeHtml(codeLines.join('\n'));
        const langLabel = escapeHtml(codeLang);
        htmlParts.push(
          `<div class="my-4 rounded-xl overflow-hidden border border-slate-800 bg-slate-950"><div class="flex items-center justify-between px-3 py-1.5 bg-slate-900 text-[11px] font-mono text-slate-400 border-b border-slate-800"><span>${langLabel}</span></div><pre class="p-3.5 overflow-x-auto text-xs font-mono text-slate-100 leading-relaxed"><code>${codeEscaped}</code></pre></div>`
        );
        inCodeBlock = false;
        continue;
      }
      codeLines.push(line);
      continue;
    }

    // 2. Obsidian Callouts > [!type]+/- Title
    const calloutMatch = line.match(/^>\s*\[!([a-zA-Z0-9_-]+)\][+-]?\s*(.*)$/);
    if (calloutMatch) {
      closeAllLists();
      flushCallout();
      inCallout = true;
      calloutType = calloutMatch[1];
      calloutTitle = calloutMatch[2].trim() || calloutMatch[1].charAt(0).toUpperCase() + calloutMatch[1].slice(1);
      continue;
    }

    if (inCallout) {
      if (line.startsWith('>')) {
        calloutBody.push(line.replace(/^>\s?/, ''));
        continue;
      }
      flushCallout();
    }

    const trimmed = line.trim();
    if (trimmed === '') {
      closeAllLists();
      continue;
    }

    // 3. Markdown Tables (Header line with | + Delimiter line :--- | ---)
    if (trimmed.includes('|') && i + 1 < lines.length) {
      const alignments = parseTableAlignments(lines[i + 1]);
      if (alignments) {
        closeAllLists();
        const headerCells = splitTableRow(line);
        const colCount = Math.max(headerCells.length, alignments.length);
        const bodyRows: string[][] = [];

        let rowIdx = i + 2;
        while (rowIdx < lines.length) {
          const rowLine = lines[rowIdx].trim();
          if (!rowLine || !rowLine.includes('|')) break;
          // Stop if another delimiter or heading starts
          if (/^#{1,6}\s+/.test(rowLine)) break;
          bodyRows.push(splitTableRow(lines[rowIdx]));
          rowIdx++;
        }

        const alignClass = (idx: number) => {
          const align = alignments[idx] || 'left';
          if (align === 'center') return 'text-center';
          if (align === 'right') return 'text-right';
          return 'text-left';
        };

        const thHtml = Array.from({ length: colCount }, (_, idx) => {
          const content = renderInline(headerCells[idx] ?? '', wikiLookup);
          return `<th scope="col" class="px-3.5 py-2.5 font-semibold text-slate-800 whitespace-nowrap ${alignClass(idx)}">${content}</th>`;
        }).join('');

        const tbodyHtml = bodyRows
          .map((cells) => {
            const tds = Array.from({ length: colCount }, (_, idx) => {
              const content = renderInline(cells[idx] ?? '', wikiLookup);
              return `<td class="px-3.5 py-2.5 text-slate-700 align-top ${alignClass(idx)}">${content}</td>`;
            }).join('');
            return `<tr class="hover:bg-slate-50/80 transition-colors">${tds}</tr>`;
          })
          .join('');

        htmlParts.push(
          `<div class="my-4 overflow-x-auto rounded-xl border border-slate-200 shadow-xs"><table class="min-w-full divide-y divide-slate-200 text-xs sm:text-sm"><thead class="bg-slate-50/90"><tr>${thHtml}</tr></thead><tbody class="bg-white divide-y divide-slate-100">${tbodyHtml}</tbody></table></div>`
        );

        i = rowIdx - 1;
        continue;
      }
    }

    // 4. Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      closeAllLists();
      htmlParts.push('<hr class="my-5 border-slate-200">');
      continue;
    }

    // 5. Headings (# .. ######)
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      closeAllLists();
      const lvl = headingMatch[1].length;
      const cls =
        lvl === 1
          ? 'text-xl font-bold text-slate-900 mt-2 mb-3 pb-2 border-b border-slate-200'
          : lvl === 2
          ? 'text-base font-bold text-slate-900 mt-6 mb-2'
          : lvl === 3
          ? 'text-sm font-bold text-slate-800 mt-4 mb-1.5'
          : lvl === 4
          ? 'text-xs font-bold uppercase tracking-wider text-slate-700 mt-3.5 mb-1'
          : 'text-xs font-semibold text-slate-600 mt-3 mb-1';
      htmlParts.push(`<h${lvl} class="${cls}">${renderInline(headingMatch[2], wikiLookup)}</h${lvl}>`);
      continue;
    }

    // 6. Unordered / Task Lists (supports indentation + optional space after [ ])
    const leadingWs = line.match(/^(\s*)/)?.[1].replace(/\t/g, '  ').length ?? 0;
    const ulMatch = trimmed.match(/^[-*+]\s+(\[[ xX]\]\s*)?(.+)$/);
    if (ulMatch) {
      while (listStack.length > 0 && listStack[listStack.length - 1].indent > leadingWs) {
        const popped = listStack.pop()!;
        htmlParts.push(popped.type === 'ul' ? '</ul>' : '</ol>');
      }
      if (listStack.length > 0 && listStack[listStack.length - 1].indent === leadingWs && listStack[listStack.length - 1].type !== 'ul') {
        const popped = listStack.pop()!;
        htmlParts.push(popped.type === 'ul' ? '</ul>' : '</ol>');
      }
      if (listStack.length === 0 || listStack[listStack.length - 1].indent < leadingWs) {
        const isNested = listStack.length > 0;
        htmlParts.push(
          `<ul class="list-disc pl-5 ${isNested ? 'my-1' : 'my-2.5'} space-y-1.5 text-sm text-slate-700">`
        );
        listStack.push({ type: 'ul', indent: leadingWs });
      }

      if (ulMatch[1]) {
        const checked = ulMatch[1].toLowerCase().includes('x');
        const box = checked
          ? '<span class="inline-flex items-center justify-center w-4 h-4 rounded bg-emerald-100 text-emerald-700 border border-emerald-300 text-[11px] font-bold shrink-0 mt-0.5">✓</span>'
          : '<span class="inline-flex items-center justify-center w-4 h-4 rounded bg-white text-transparent border border-slate-300 text-[11px] shrink-0 mt-0.5">&nbsp;</span>';
        htmlParts.push(
          `<li class="list-none -ml-4 flex items-start gap-2">${box}<span class="${checked ? 'line-through text-slate-400' : ''}">${renderInline(ulMatch[2], wikiLookup)}</span></li>`
        );
      } else {
        htmlParts.push(`<li>${renderInline(ulMatch[2], wikiLookup)}</li>`);
      }
      continue;
    }

    // 7. Ordered Lists (1. ...)
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      while (listStack.length > 0 && listStack[listStack.length - 1].indent > leadingWs) {
        const popped = listStack.pop()!;
        htmlParts.push(popped.type === 'ul' ? '</ul>' : '</ol>');
      }
      if (listStack.length > 0 && listStack[listStack.length - 1].indent === leadingWs && listStack[listStack.length - 1].type !== 'ol') {
        const popped = listStack.pop()!;
        htmlParts.push(popped.type === 'ul' ? '</ul>' : '</ol>');
      }
      if (listStack.length === 0 || listStack[listStack.length - 1].indent < leadingWs) {
        const isNested = listStack.length > 0;
        htmlParts.push(
          `<ol class="list-decimal pl-5 ${isNested ? 'my-1' : 'my-2.5'} space-y-1.5 text-sm text-slate-700">`
        );
        listStack.push({ type: 'ol', indent: leadingWs });
      }
      htmlParts.push(`<li>${renderInline(olMatch[1], wikiLookup)}</li>`);
      continue;
    }

    // 8. Plain blockquote
    if (trimmed.startsWith('>')) {
      closeAllLists();
      const quoteContent = renderInline(trimmed.replace(/^>\s?/, ''), wikiLookup);
      htmlParts.push(
        `<blockquote class="border-l-4 border-slate-300 pl-3 py-1 my-3 text-sm text-slate-600 italic bg-slate-50 rounded-r-lg">${quoteContent}</blockquote>`
      );
      continue;
    }

    closeAllLists();
    htmlParts.push(`<p class="text-sm text-slate-700 leading-relaxed my-2.5">${renderInline(trimmed, wikiLookup)}</p>`);
  }

  closeAllLists();
  flushCallout();

  return {
    frontmatter,
    html: htmlParts.join('\n'),
  };
}
