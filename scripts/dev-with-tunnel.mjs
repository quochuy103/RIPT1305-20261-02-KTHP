import { spawn, spawnSync } from 'node:child_process';
import {
  prefixStream,
  resolveCloudflaredBin,
  ROOT_DIR,
  startTunnelAndGetUrl,
  updateFinanceEnvUrl,
} from './tunnel-helper.mjs';

function startService(label, colorCode, dir, script, extraEnv = {}) {
  const child = spawn(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['--prefix', dir, 'run', script],
    {
      cwd: ROOT_DIR,
      env: { ...process.env, ...extraEnv },
      shell: process.platform === 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  prefixStream(child.stdout, label, colorCode);
  prefixStream(child.stderr, label, colorCode);
  return child;
}

async function main() {
  const children = [];
  const cloudflaredBin = resolveCloudflaredBin();
  let extraFinanceEnv = {};

  if (cloudflaredBin) {
    const { tunnelProc, tunnelUrl } =
      await startTunnelAndGetUrl(cloudflaredBin);
    if (tunnelProc) children.push(tunnelProc);

    if (tunnelUrl) {
      updateFinanceEnvUrl(tunnelUrl);
      extraFinanceEnv = { PAYMENT_PUBLIC_URL: tunnelUrl };
      console.log(
        `\x1b[32m[TUNNEL]\x1b[0m Đã tự động gắn PAYMENT_PUBLIC_URL=${tunnelUrl} vào finance-api/.env`,
      );
    }
  } else {
    console.warn(
      `\x1b[33m[TUNNEL]\x1b[0m Không tìm thấy cloudflared, dùng PAYMENT_PUBLIC_URL hiện có trong finance-api/.env`,
    );
  }

  children.push(
    startService('ACADEMIC', '34', 'academic-api', 'start:dev'),
    startService('FINANCE', '32', 'finance-api', 'start:dev', extraFinanceEnv),
    startService('PAYMENT', '33', 'payment-service', 'start:dev'),
    startService('BFF', '35', 'portal-bff', 'start:dev'),
    startService('WEB', '36', 'portal-web', 'dev'),
  );

  const shutdown = () => {
    for (const child of children) {
      if (!child || child.killed) continue;
      if (process.platform === 'win32' && child.pid) {
        spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
          stdio: 'ignore',
        });
      } else {
        child.kill();
      }
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
