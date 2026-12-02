import {
  resolveCloudflaredBin,
  startTunnelAndGetUrl,
  updateFinanceEnvUrl,
} from './tunnel-helper.mjs';

async function main() {
  const cloudflaredBin = resolveCloudflaredBin();
  if (!cloudflaredBin) {
    console.error(
      '\x1b[31m[TUNNEL]\x1b[0m Không tìm thấy cloudflared.exe trên máy.',
    );
    process.exit(1);
  }

  const { tunnelProc, tunnelUrl } =
    await startTunnelAndGetUrl(cloudflaredBin);

  if (tunnelUrl) {
    updateFinanceEnvUrl(tunnelUrl);
    console.log(
      `\x1b[32m[TUNNEL]\x1b[0m Tunnel đang chạy tại: ${tunnelUrl}`,
    );
    console.log(
      `\x1b[32m[TUNNEL]\x1b[0m Đã cập nhật PAYMENT_PUBLIC_URL vào finance-api/.env`,
    );
  }

  if (!tunnelProc) {
    process.exit(1);
  }

  const shutdown = () => {
    if (!tunnelProc.killed) {
      tunnelProc.kill();
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
