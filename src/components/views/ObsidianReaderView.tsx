'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ParsedObsidianNote, Project, VaultFile, VaultIndexResult } from '@/types';
import {
  BookOpen,
  ExternalLink,
  Folder,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Settings2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface ObsidianReaderViewProps {
  project: Project;
  isMentor: boolean;
  onSaveObsidianConfig: (config: {
    obsidianGithubRepo: string;
    obsidianBranch: string;
    obsidianRootPath: string;
  }) => Promise<void>;
}

export const ObsidianReaderView: React.FC<ObsidianReaderViewProps> = ({
  project,
  isMentor,
  onSaveObsidianConfig,
}) => {
  const [vaultIndex, setVaultIndex] = useState<VaultIndexResult | null>(null);
  const [activeFile, setActiveFile] = useState<VaultFile | null>(null);
  const [rendered, setRendered] = useState<ParsedObsidianNote | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Config Panel State (PM / Mentor only)
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [repoInput, setRepoInput] = useState(project.obsidianGithubRepo || '');
  const [branchInput, setBranchInput] = useState(project.obsidianBranch || 'main');
  const [rootPathInput, setRootPathInput] = useState(project.obsidianRootPath || '');
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configNotice, setConfigNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setRepoInput(project.obsidianGithubRepo || '');
    setBranchInput(project.obsidianBranch || 'main');
    setRootPathInput(project.obsidianRootPath || '');
  }, [project.obsidianGithubRepo, project.obsidianBranch, project.obsidianRootPath]);

  const loadVault = useCallback(async (notePath?: string, forceSync = false) => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams();
      if (notePath) params.set('note', notePath);
      if (forceSync) params.set('sync', '1');
      const queryString = params.toString();
      const res = await fetch(`/api/obsidian-vault${queryString ? `?${queryString}` : ''}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat Vault Obsidian');
      }
      setVaultIndex(data.vaultIndex);
      setActiveFile(data.activeFile);
      setRendered(data.rendered);
    } catch (err: any) {
      setFetchError(err?.message || 'Gagal memuat Vault Obsidian');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVault();
  }, [loadVault]);

  const folders = useMemo(() => {
    const files = vaultIndex?.files || [];
    const q = search.trim().toLowerCase();
    const filtered = !q
      ? files
      : files.filter(
          (f) =>
            f.title.toLowerCase().includes(q) ||
            f.relative.toLowerCase().includes(q)
        );

    const grouped: Record<string, VaultFile[]> = {};
    for (const file of filtered) {
      if (!grouped[file.folder]) grouped[file.folder] = [];
      grouped[file.folder].push(file);
    }
    return grouped;
  }, [vaultIndex?.files, search]);

  const handleSelectNote = (path: string) => {
    loadVault(path, false);
  };

  const handleArticleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-wikilink]');
    if (!target) return;
    const notePath = target.getAttribute('data-wikilink');
    if (notePath) {
      loadVault(notePath, false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim()) return;
    setIsSavingConfig(true);
    setConfigNotice(null);
    try {
      await onSaveObsidianConfig({
        obsidianGithubRepo: repoInput.trim(),
        obsidianBranch: branchInput.trim() || 'main',
        obsidianRootPath: rootPathInput.trim().replace(/^\/+|\/+$/g, ''),
      });
      setConfigNotice({
        type: 'success',
        text: `Vault Obsidian berhasil dihubungkan ke "${repoInput.trim()}".`,
      });
      setIsConfigOpen(false);
      await loadVault(undefined, true);
    } catch (err: any) {
      setConfigNotice({
        type: 'error',
        text: err?.message || 'Gagal menyimpan konfigurasi Vault Obsidian.',
      });
    } finally {
      setIsSavingConfig(false);
    }
  };

  const folderEntries = Object.entries(folders);
  const frontmatterEntries = Object.entries(rendered?.frontmatter || {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* HEADER */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                <BookOpen className="w-3 h-3" />
                <span>OBSIDIAN VAULT READER</span>
              </span>
              {vaultIndex && (
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded-md border ${
                    vaultIndex.source === 'github'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {vaultIndex.source === 'github'
                    ? `Live GitHub: ${vaultIndex.repo}`
                    : `Vault Standar (${vaultIndex.repo})`}
                </span>
              )}
              <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">
                Read-Only
              </span>
            </div>
            <h1 className="text-base font-bold text-slate-900 mt-1.5">
              Vault Pengetahuan Standar — Proses Bisnis &amp; Aturan Koding
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Arsitektur <strong>Single Source of Truth</strong> berisi file dokumentasi <code className="font-mono text-[11px] bg-slate-100 px-1 rounded">.md</code> (SOP proses bisnis, alur Git/PR, standar koding, dan panduan tim).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadVault(activeFile?.path, true)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-purple-600' : ''}`} />
              <span>Sync dari GitHub</span>
            </button>

            {isMentor && (
              <button
                type="button"
                onClick={() => setIsConfigOpen(!isConfigOpen)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Atur Repo GitHub Vault</span>
              </button>
            )}
          </div>
        </div>

        {vaultIndex?.error && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2 rounded-xl flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{vaultIndex.error}</span>
          </div>
        )}

        {fetchError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-3 py-2 rounded-xl flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{fetchError}</span>
          </div>
        )}

        {configNotice && (
          <div
            className={`text-xs px-3 py-2 rounded-xl border flex items-center gap-2 ${
              configNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {configNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{configNotice.text}</span>
          </div>
        )}

        {/* PM-Only Repo Configuration Form */}
        {isMentor && isConfigOpen && (
          <form
            onSubmit={handleSaveConfig}
            className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
          >
            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Repo GitHub Vault (owner/repo atau URL)
              </label>
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="contoh: TefaMajastic/e-pklKL"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-mono focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Branch</label>
              <input
                type="text"
                value={branchInput}
                onChange={(e) => setBranchInput(e.target.value)}
                placeholder="main"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-mono focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subfolder Vault (Opsional)</label>
              <input
                type="text"
                value={rootPathInput}
                onChange={(e) => setRootPathInput(e.target.value)}
                placeholder="misal: docs/sop"
                className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-mono focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isSavingConfig}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white text-xs font-semibold py-2 rounded-xl transition-colors cursor-pointer"
              >
                {isSavingConfig ? 'Menyimpan...' : 'Hubungkan'}
              </button>
            </div>
            <p className="md:col-span-12 text-[11px] text-slate-500">
              Untuk repo <strong>private</strong> organisasi GitHub, pastikan <code className="font-mono bg-slate-100 px-1 rounded">GITHUB_PAT</code> (atau <code className="font-mono bg-slate-100 px-1 rounded">OBSIDIAN_GITHUB_PAT</code>) di environment Vercel memiliki izin baca (<code className="font-mono bg-slate-100 px-1 rounded">Contents: Read-only</code> / scope <code className="font-mono bg-slate-100 px-1 rounded">repo</code>) ke repositori Vault ini.
            </p>
          </form>
        )}
      </div>

      {/* READER SPLIT LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Sidebar: Search + Folder File Tree */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3 lg:sticky lg:top-20">
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari catatan .md..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white"
              />
            </div>
            {search !== '' && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
            {isLoading && !vaultIndex ? (
              <div className="py-8 flex flex-col items-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                <span>Memuat daftar catatan...</span>
              </div>
            ) : folderEntries.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center">Catatan tidak ditemukan.</div>
            ) : (
              folderEntries.map(([folderName, items]) => (
                <div key={folderName}>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1 flex items-center gap-1.5">
                    <Folder className="w-3 h-3 shrink-0 text-amber-500" />
                    <span className="truncate">{folderName}</span>
                  </div>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const isActive = activeFile?.path === item.path;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => handleSelectNote(item.path)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
                            isActive
                              ? 'bg-purple-50 text-purple-800 font-semibold border border-purple-200'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                          }`}
                        >
                          <FileText className={`w-3 h-3 shrink-0 ${isActive ? 'text-purple-600' : 'text-slate-400'}`} />
                          <span className="truncate">{item.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Content: Rendered Markdown Article */}
        <article className="lg:col-span-8 xl:col-span-9 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-xs min-h-[520px] relative">
          {isLoading && (
            <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-full">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Memuat...</span>
            </div>
          )}

          {activeFile ? (
            <>
              <div className="pb-4 mb-5 border-b border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] text-slate-400 font-mono pr-20">
                  <span className="break-all">{activeFile.path}</span>
                  {vaultIndex?.source === 'github' && (
                    <a
                      href={`https://github.com/${vaultIndex.repo}/blob/${vaultIndex.branch}/${activeFile.path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sky-600 hover:underline font-sans font-medium"
                    >
                      <span>Lihat di GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {frontmatterEntries.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {frontmatterEntries.map(([key, val]) => (
                      <span
                        key={key}
                        className="inline-flex items-center gap-1 text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md"
                      >
                        <span className="text-slate-400">{key}:</span>
                        <span className="font-semibold">{val}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div
                onClick={handleArticleClick}
                className="obsidian-prose"
                dangerouslySetInnerHTML={{ __html: rendered?.html || '' }}
              />
            </>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              {isLoading ? 'Memuat Vault Obsidian...' : 'Pilih catatan .md di panel sebelah kiri.'}
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
