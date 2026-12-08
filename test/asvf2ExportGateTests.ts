import { evaluateExportGate, ExportGateInput } from '../src/lib/exportGate';
import { createDefaultProject, getStoredProjects, saveProject } from '../src/lib/storage';
import { checkProjectSimilarityFromDB } from '../src/lib/similarityGuard';
import { computeSha256 } from '../src/lib/domUtils';
import { runAdobeStockPreflight } from '../src/lib/preflightEngine';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
(globalThis as any).localStorage = { store: {} as Record<string, string>, getItem(key: string) { return this.store[key] ?? null; }, setItem(key: string, value: string) { this.store[key] = value; }, removeItem(key: string) { delete this.store[key]; } };


let passed = 0;
let failed = 0;
function assert(condition: boolean, name: string) {
  if (condition) { console.log(`  ✓ PASS: ${name}`); passed++; }
  else { console.error(`  ✗ FAIL: ${name}`); failed++; }
}

const valid: ExportGateInput = {
  preflightFailCount: 0,
  verificationState: 'passed',
  verificationValid: true,
  similarityState: 'passed',
  highRiskSimilarity: false,
  similarityOverrideAcknowledged: false,
  hasLiveText: false,
  assetType: 'icon-sheet',
  humanReviewed: true,
  approvedForExport: true
};

console.log('\n--- ASVF 2.0 Export Gate Regression Tests ---');
assert(evaluateExportGate(valid).allowed, 'Allows a fully verified and approved project');
assert(!evaluateExportGate({ ...valid, preflightFailCount: 1 }).allowed, 'Blocks preflight failures');
assert(!evaluateExportGate({ ...valid, verificationState: 'pending' }).allowed, 'Fails closed while verification is pending');
assert(!evaluateExportGate({ ...valid, verificationState: 'failed' }).allowed, 'Blocks failed export verification');
assert(!evaluateExportGate({ ...valid, verificationValid: false }).allowed, 'Blocks invalid verification result');
assert(!evaluateExportGate({ ...valid, similarityState: 'pending' }).allowed, 'Fails closed while similarity scan is pending');
assert(!evaluateExportGate({ ...valid, similarityState: 'failed' }).allowed, 'Blocks unavailable similarity scan');
assert(!evaluateExportGate({ ...valid, highRiskSimilarity: true }).allowed, 'Blocks unacknowledged high-risk similarity');
assert(evaluateExportGate({ ...valid, highRiskSimilarity: true, similarityOverrideAcknowledged: true }).allowed, 'Allows explicitly acknowledged similarity review');
assert(!evaluateExportGate({ ...valid, hasLiveText: true }).allowed, 'Blocks live text in icon sheets');
assert(evaluateExportGate({ ...valid, hasLiveText: true, assetType: 'single-icon' }).allowed, 'Does not apply icon-sheet live-text rule to other asset types');
assert(!evaluateExportGate({ ...valid, humanReviewed: false }).allowed, 'Requires human review');
assert(!evaluateExportGate({ ...valid, approvedForExport: false }).allowed, 'Requires explicit export approval');
assert(!evaluateExportGate({ ...valid, preflightFailCount: 1, verificationState: 'pending', similarityState: 'failed', humanReviewed: false, approvedForExport: false }).allowed, 'Accumulates multiple blocking reasons');

const starter = createDefaultProject();
assert(starter.status === 'ASSEMBLY', 'Starter project begins in ASSEMBLY');
const malformedProject = { ...starter, slots: starter.slots.map((slot, index) => index === 0 ? { ...slot, svgContent: '<svg><path></svg>' } : slot) };
const malformedPreflight = runAdobeStockPreflight(malformedProject);
assert(malformedPreflight.items[0]?.status === 'fail', 'Preflight fails malformed SVG XML instead of hardcoding a pass');
assert(starter.humanReviewed === false, 'Starter project is not falsely marked human-reviewed');
assert(starter.approvedForExport === false, 'Starter project requires explicit export approval');
assert(Object.values(starter.aiChecklist).every(value => value === false), 'AI provenance checklist requires explicit contributor confirmation');
const savedStarter = { ...starter, name: 'ASVF 2.0 Persistence Regression' };
await saveProject(savedStarter);
const reloaded = await getStoredProjects();
assert(reloaded.some(project => project.id === savedStarter.id && project.name === savedStarter.name), 'Project survives localStorage fallback save/load round-trip');
const unavailableSimilarity = await checkProjectSimilarityFromDB(starter);
assert(unavailableSimilarity.checkStatus === 'error', 'Similarity guard reports unavailable authoritative IndexedDB instead of a clean catalog');
const sha = await computeSha256('ASVF 2.0 integrity check');
assert(/^[a-f0-9]{64}$/.test(sha), 'Integrity helper returns a 64-character SHA-256 digest');

console.log(`\nASVF 2.0 export gate: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exitCode = 1;
