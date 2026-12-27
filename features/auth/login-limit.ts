import { BlockList, isIP } from "node:net";

// The auth API sees every login coming from this server's IP, so the per-user limit lives here.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;
const MAX_CLIENTS = 10_000;
const clients = new Map<string, { count: number; resetAt: number }>();

function subnets(ranges: string) {
  const list = new BlockList();
  for (const range of ranges.trim().split(/\s+/)) {
    const [address, prefix] = range.split("/");
    list.addSubnet(address, Number(prefix), isIP(address) === 6 ? "ipv6" : "ipv4");
  }
  return list;
}
const contains = (list: BlockList, address: string) =>
  list.check(address, isIP(address) === 6 ? "ipv6" : "ipv4");

const internal = subnets("10.0.0.0/8 127.0.0.0/8 172.16.0.0/12 192.168.0.0/16 ::1/128 fc00::/7 fe80::/10");
// https://www.cloudflare.com/ips/
const cloudflare = subnets(`
  173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18
  108.162.192.0/18 190.93.240.0/20 188.114.96.0/20 197.234.240.0/22 198.41.128.0/17
  162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22
  2400:cb00::/32 2606:4700::/32 2803:f800::/32 2405:b500::/32 2405:8100::/32
  2a06:98c0::/29 2c0f:f248::/32`);

/** Returns null when the user cannot be told apart from a proxy shared by other users. */
function clientAddress(headers: Headers) {
  // The reverse proxy appends the address it saw; earlier entries can be forged by the browser.
  const peer = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim().replace(/^::ffff:/i, "") ?? "";
  if (!isIP(peer) || contains(internal, peer)) return null;
  if (!contains(cloudflare, peer)) return peer;
  // Only a request that arrived through Cloudflare carries a trustworthy address here.
  const visitor = headers.get("cf-connecting-ip")?.trim() ?? "";
  return isIP(visitor) ? visitor : null;
}

export function allowLogin(headers: Headers, now = Date.now()) {
  const address = clientAddress(headers);
  if (!address) return true;
  const entry = clients.get(address);
  if (entry && entry.resetAt > now) return ++entry.count <= MAX_REQUESTS;
  if (clients.size >= MAX_CLIENTS) {
    for (const [key, value] of clients) if (value.resetAt <= now) clients.delete(key);
    if (clients.size >= MAX_CLIENTS) clients.delete(clients.keys().next().value!);
  }
  clients.delete(address);
  clients.set(address, { count: 1, resetAt: now + WINDOW_MS });
  return true;
}
