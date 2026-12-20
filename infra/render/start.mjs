// Render (development hosting): run the API and the 3D worker in ONE service, because Render has no free
// background workers. If either process exits, stop the other and exit too, so Render restarts the service.
// Production on a real server uses separate containers instead (infra/docker-compose.yml).
import { spawn } from 'node:child_process';

const procs = [
  ['api', 'apps/api/dist/index.js'],
  ['worker', 'apps/worker/dist/index.js'],
].map(([name, file]) => {
  const p = spawn(process.execPath, [file], { stdio: 'inherit', env: process.env });
  p.on('exit', (code, signal) => {
    console.error(`[start] ${name} exited (${signal ?? code}), stopping`);
    shutdown(code ?? 1);
  });
  return p;
});

let stopping = false;
function shutdown(code) {
  if (stopping) return;
  stopping = true;
  for (const p of procs) if (p.exitCode === null) p.kill('SIGTERM');
  setTimeout(() => process.exit(code), 5000).unref();
}
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => shutdown(0));
