// Minimal ZIP reader: finds one entry and inflates it with the browser's
// DecompressionStream. Reads only the bytes it needs, so a WhatsApp export
// with hundreds of MB of media still opens instantly.

const SIG_EOCD = 0x06054b50;
const SIG_CEN = 0x02014b50;
const SIG_LOC = 0x04034b50;

async function readBytes(blob, start, end) {
  return new Uint8Array(await blob.slice(start, end).arrayBuffer());
}

function u16(b, o) { return b[o] | (b[o + 1] << 8); }
function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

export async function isZip(blob) {
  const head = await readBytes(blob, 0, 4);
  return head.length === 4 && u32(head, 0) === SIG_LOC;
}

export async function listZip(blob) {
  const size = blob.size;
  const tailLen = Math.min(size, 65557);
  const tail = await readBytes(blob, size - tailLen, size);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (u32(tail, i) === SIG_EOCD) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('zip: end of central directory not found');
  const count = u16(tail, eocd + 10);
  const cenSize = u32(tail, eocd + 12);
  const cenOff = u32(tail, eocd + 16);
  const cen = await readBytes(blob, cenOff, cenOff + cenSize);
  const entries = [];
  let p = 0;
  const dec = new TextDecoder();
  for (let i = 0; i < count && p < cen.length; i++) {
    if (u32(cen, p) !== SIG_CEN) break;
    const method = u16(cen, p + 10);
    const compSize = u32(cen, p + 20);
    const size = u32(cen, p + 24);
    const nameLen = u16(cen, p + 28);
    const extraLen = u16(cen, p + 30);
    const commentLen = u16(cen, p + 32);
    const localOff = u32(cen, p + 42);
    const name = dec.decode(cen.subarray(p + 46, p + 46 + nameLen));
    entries.push({ name, method, compSize, size, localOff });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export async function readZipEntry(blob, entry) {
  const loc = await readBytes(blob, entry.localOff, entry.localOff + 30);
  if (u32(loc, 0) !== SIG_LOC) throw new Error('zip: bad local header');
  const start = entry.localOff + 30 + u16(loc, 26) + u16(loc, 28);
  const data = blob.slice(start, start + entry.compSize);
  if (entry.method === 0) return new Uint8Array(await data.arrayBuffer());
  if (entry.method !== 8) throw new Error('zip: unsupported compression ' + entry.method);
  const stream = data.stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
