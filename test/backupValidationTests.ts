import { validateBackupPayload } from '../src/lib/backupValidation';
import type { Project } from '../src/types';

let passed = 0;
let failed = 0;
function assert(condition: boolean, name: string) {
  if (condition) { console.log(`  ✓ PASS: ${name}`); passed++; }
  else { console.error(`  ✗ FAIL: ${name}`); failed++; }
}

const project = { id: 'backup-test-1', name: 'Backup Test Project', slots: [], canvasConfig: {}, metadata: {} } as Project;
assert(validateBackupPayload({ projects: [project] }).ok, 'Accepts a structurally valid full backup');
assert(validateBackupPayload(project).ok, 'Accepts a single-project export');
assert(!validateBackupPayload(null).ok, 'Rejects null payload');
assert(!validateBackupPayload({ projects: [] }).ok, 'Rejects empty project lists');
assert(!validateBackupPayload({ projects: [{ id: 'bad', slots: 'not-array' }] }).ok, 'Rejects malformed project shape');
assert(!validateBackupPayload({ projects: [project, project] }).ok, 'Rejects duplicate project IDs');
assert(!validateBackupPayload({ projects: [project], rejections: {} }).ok, 'Rejects malformed rejection history');
assert(!validateBackupPayload({ projects: [project], metrics: { date: 'today', target: 'many' } }).ok, 'Rejects malformed production metrics');

const oversizedSlotProject = {
  ...project,
  slots: [{ ...project.slots[0], svgContent: 'x'.repeat(2_000_001) }]
};
assert(!validateBackupPayload({ projects: [oversizedSlotProject] }).ok, 'Rejects oversized SVG payloads');

console.log(`\nBackup validation: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exitCode = 1;
