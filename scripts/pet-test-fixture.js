const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { ACTIONS, ACTION_SPECS, ACTION_PACK_VERSION } = require('../src/pet-generation');
const { makeSheet } = require('./test-pet-generation');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function writeFixturePack(output, guideHash, identity = makeSheet(0)) {
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, 'character-sheet.png'), identity);
  Object.entries(ACTION_SPECS).forEach(([, spec], i) => spec.files.forEach((file, j) => fs.writeFileSync(path.join(output, file), makeSheet(i + j))));
  fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify({ version: ACTION_PACK_VERSION, petName: 'Fixture pet', sourcePhotoCount: 3, bodyPlan: 'quadruped',
    actions: Object.fromEntries(Object.entries(ACTION_SPECS).map(([key, spec]) => [key, spec.files])),
    playback: Object.fromEntries(Object.entries(ACTION_SPECS).map(([key, spec]) => [key, { fps: spec.fps, loop: spec.loop }])) }));
  fs.writeFileSync(path.join(output, 'quality-report.json'), JSON.stringify({ version: ACTION_PACK_VERSION, identityAnchor: 'character-sheet.png', identityAnchorSha256: sha(identity),
    poseGuideManifestSha256: guideHash,
    actions: Object.fromEntries(ACTIONS.map(key => [key, { identityLocked: true, anatomyComplete: true, motionApproved: true, attempts: 1 }])) }));
}
module.exports = { writeFixturePack, sha, makeSheet };
