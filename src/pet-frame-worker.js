const { parentPort, workerData } = require('node:worker_threads');
const { loadGeneratedActions } = require('./pet-generation');

try {
  loadGeneratedActions(workerData.outputDir);
  parentPort.postMessage({ ok: true });
} catch (error) {
  parentPort.postMessage({ ok: false, error: error.message });
}
