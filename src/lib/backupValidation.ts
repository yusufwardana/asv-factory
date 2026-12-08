import type { DailyMetrics, Project, RejectionLog } from '../types';

export interface RestorePayload {
  projects: Project[];
  rejections?: RejectionLog[];
  metrics?: DailyMetrics;
}

export type BackupValidationResult =
  | { ok: true; data: RestorePayload }
  | { ok: false; error: string };

const MAX_PROJECTS = 500;
const MAX_SLOTS_PER_PROJECT = 256;
const MAX_SVG_CHARS = 2_000_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isProject(value: unknown): value is Project {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || !value.id.trim()) return false;
  if (typeof value.name !== 'string' || !value.name.trim()) return false;
  if (!Array.isArray(value.slots) || value.slots.length > MAX_SLOTS_PER_PROJECT) return false;
  if (!isRecord(value.canvasConfig) || !isRecord(value.metadata)) return false;

  return value.slots.every((slot) => {
    if (!isRecord(slot)) return false;
    return typeof slot.id === 'string'
      && typeof slot.label === 'string'
      && typeof slot.svgContent === 'string'
      && slot.svgContent.length <= MAX_SVG_CHARS;
  });
}

/** Validate the complete backup envelope before any application state is mutated. */
export function validateBackupPayload(value: unknown): BackupValidationResult {
  if (!isRecord(value)) {
    return { ok: false, error: 'Backup must contain a JSON object.' };
  }

  const rawProjects = Array.isArray(value.projects)
    ? value.projects
    : (typeof value.id === 'string' && Array.isArray(value.slots) ? [value] : null);

  if (!rawProjects || rawProjects.length === 0) {
    return { ok: false, error: 'Backup contains no projects to restore.' };
  }
  if (rawProjects.length > MAX_PROJECTS) {
    return { ok: false, error: `Backup exceeds the ${MAX_PROJECTS}-project limit.` };
  }
  if (!rawProjects.every(isProject)) {
    return { ok: false, error: 'One or more projects have an invalid structure or oversized SVG slot.' };
  }

  const ids = rawProjects.map(project => project.id);
  if (new Set(ids).size !== ids.length) {
    return { ok: false, error: 'Backup contains duplicate project IDs.' };
  }

  if (value.rejections !== undefined) {
    if (!Array.isArray(value.rejections) || value.rejections.some(item =>
      !isRecord(item) || typeof item.id !== 'string' || typeof item.assetName !== 'string'
    )) {
      return { ok: false, error: 'Backup rejection history is malformed.' };
    }
  }

  if (value.metrics !== undefined) {
    if (!isRecord(value.metrics) || typeof value.metrics.date !== 'string') {
      return { ok: false, error: 'Backup production metrics are malformed.' };
    }
    const numericMetrics = ['target', 'started', 'qcPassed', 'ready', 'exported', 'submitted', 'accepted', 'rejected'];
    if (numericMetrics.some(key => typeof value.metrics?.[key] !== 'number' || !Number.isFinite(value.metrics[key] as number))) {
      return { ok: false, error: 'Backup production metrics contain invalid numeric values.' };
    }
  }

  return {
    ok: true,
    data: {
      projects: rawProjects as Project[],
      ...(Array.isArray(value.rejections) ? { rejections: value.rejections as RejectionLog[] } : {}),
      ...(isRecord(value.metrics) ? { metrics: value.metrics as unknown as DailyMetrics } : {})
    }
  };
}
