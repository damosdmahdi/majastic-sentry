import { NextResponse } from 'next/server';
import { db } from '@/lib/server-store';
import { requireMentor } from '@/lib/auth';
import { normalizeGithubRepo } from '@/lib/obsidian-vault';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  try {
    const mentorAuth = await requireMentor();
    if (mentorAuth.error) return mentorAuth.error;

    const body = await req.json();
    const projectId = body.projectId || 'proj-1';

    if (body.obsidianGithubRepo !== undefined) {
      const rawRepo = typeof body.obsidianGithubRepo === 'string' ? body.obsidianGithubRepo.trim() : '';
      if (!rawRepo) {
        return NextResponse.json({ error: 'Repo GitHub Vault wajib diisi (contoh: owner/repo)' }, { status: 400 });
      }
      const normalized = normalizeGithubRepo(rawRepo) || rawRepo;
      const branch =
        typeof body.obsidianBranch === 'string' && body.obsidianBranch.trim()
          ? body.obsidianBranch.trim()
          : 'main';
      const rootPath =
        typeof body.obsidianRootPath === 'string'
          ? body.obsidianRootPath.trim().replace(/^\/+|\/+$/g, '')
          : '';

      const updated = await db.updateProjectObsidianConfig(projectId, {
        obsidianGithubRepo: normalized,
        obsidianBranch: branch,
        obsidianRootPath: rootPath,
      });

      return NextResponse.json({
        success: true,
        obsidianConfig: {
          obsidianGithubRepo: normalized,
          obsidianBranch: branch,
          obsidianRootPath: rootPath,
        },
        project: updated,
      });
    }

    if (!Array.isArray(body.protectedFiles)) {
      return NextResponse.json({ error: 'Daftar protectedFiles tidak valid' }, { status: 400 });
    }

    const cleanFiles = body.protectedFiles
      .map((f: unknown) => (typeof f === 'string' ? f.trim() : ''))
      .filter((f: string) => f.length > 0);

    const updated = await db.updateProjectProtectedFiles(projectId, cleanFiles);
    return NextResponse.json({ success: true, protectedFiles: cleanFiles, project: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
