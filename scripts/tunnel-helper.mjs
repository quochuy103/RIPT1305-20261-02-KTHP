import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const ROOT_DIR = process.cwd();
export const FINANCE_ENV_PATH = path.join(ROOT_DIR, 'finance-api', '.env');
const TUNNEL_URL_REGEX = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i;

export function resolveCloudflaredBin() {
  const candidates = [
    'cloudflared',
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
    'C:\\Program Files\\cloudflared\\cloudflared.exe',
  ];

  for (const candidate of candidates) {
    if (candidate === 'cloudflared') {
      const check = spawnSync('where', ['cloudflared'], { stdio: 'ignore' });
      if (check.status === 0) return candidate;
    } else if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function updateFinanceEnvUrl(tunnelUrl) {
  let content = '';
  if (fs.existsSync(FINANCE_ENV_PATH)) {
    content = fs.readFileSync(FINANCE_ENV_PATH, 'utf8');
  }

  if (/^PAYMENT_PUBLIC_URL=.*$/m.test(content)) {
    content = content.replace(
      /^PAYMENT_PUBLIC_URL=.*$/m,
      `PAYMENT_PUBLIC_URL=${tunnelUrl}`,
    );
  } else {
    const suffix = content && !content.endsWith('\n') ? '\n' : '';
    content += `${suffix}PAYMENT_PUBLIC_URL=${tunnelUrl}\n`;
  }

  fs.writeFileSync(FINANCE_ENV_PATH, content, 'utf8');
}

export function prefixStream(stream, label, colorCode) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.trim()) {
        console.log(`\x1b[${colorCode}m[${label}]\x1b[0m ${line}`);
      }
    }
  });
}

export function startTunnelAndGetUrl(cloudflaredBin, targetUrl = 'http://127.0.0.1:3003') {
  return new Promise((resolve) => {
    console.log(
      `\x1b[33m[TUNNEL]\x1b[0m Đang khởi chạy Cloudflare Tunnel cho ${targetUrl}...`,
    );

    const tunnelProc = spawn(cloudflaredBin, ['tunnel', '--url', targetUrl], {
      cwd: ROOT_DIR,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let resolved = false;
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        console.warn(
          `\x1b[33m[TUNNEL]\x1b[0m Hết thời gian chờ lấy URL tunnel, dùng PAYMENT_PUBLIC_URL hiện có trong finance-api/.env`,
        );
        resolve({ tunnelProc, tunnelUrl: null });
      }
    }, 15000);

    const inspectChunk = (chunk) => {
      const text = chunk.toString();
      const match = text.match(TUNNEL_URL_REGEX);
      if (match && !resolved) {
        resolved = true;
        clearTimeout(timeout);
        resolve({ tunnelProc, tunnelUrl: match[0] });
      }
    };

    tunnelProc.stdout.on('data', inspectChunk);
    tunnelProc.stderr.on('data', inspectChunk);
    prefixStream(tunnelProc.stdout, 'TUNNEL', '33');
    prefixStream(tunnelProc.stderr, 'TUNNEL', '33');

    tunnelProc.on('exit', (code) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        console.warn(
          `\x1b[33m[TUNNEL]\x1b[0m cloudflared thoát (code ${code}), dùng URL hiện có trong .env`,
        );
        resolve({ tunnelProc: null, tunnelUrl: null });
      }
    });
  });
}
