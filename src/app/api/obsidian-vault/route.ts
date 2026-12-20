import { NextResponse } from 'next/server';
import { db } from '@/lib/server-store';
import { requireAuth } from '@/lib/auth';
import { getNoteContent, getVaultIndex, parseObsidianNote } from '@/lib/obsidian-vault';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const requestedNote = (searchParams.get('note') || '').trim();
    const forceRefresh = searchParams.get('sync') === '1' || searchParams.get('sync') === 'true';

    const data = await db.getAll();
    const project = data.projects[0];

    const vaultIndex = await getVaultIndex(
      project?.obsidianGithubRepo,
      project?.obsidianBranch || 'main',
      project?.obsidianRootPath || '',
      forceRefresh
    );

    const allFiles = vaultIndex.files;
    const activeFile =
      allFiles.find((f) => f.path === requestedNote) || allFiles[0] || null;

    let rendered = {
      frontmatter: {} as Record<string, string>,
      html: '<p class="text-sm text-slate-500">Pilih catatan di sebelah kiri.</p>',
    };

    if (activeFile) {
      const rawContent = await getNoteContent(
        vaultIndex.repo,
        vaultIndex.branch,
        activeFile.path,
        vaultIndex.source,
        forceRefresh
      );
      rendered = parseObsidianNote(rawContent, allFiles);
    }

    return NextResponse.json({
      vaultIndex,
      activeFile,
      rendered,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Gagal memuat Obsidian Vault' },
      { status: 500 }
    );
  }
}
