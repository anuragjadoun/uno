export interface SignalPayload {
  t: 'o' | 'a'; // offer | answer
  s: string; // SDP
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encodeSignal(payload: SignalPayload): Promise<string> {
  const json = JSON.stringify(payload);
  const rawBytes = new TextEncoder().encode(json);

  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const compressed = await new Response(cs.readable).arrayBuffer();
      return 'U1Z:' + toBase64Url(new Uint8Array(compressed));
    } catch {
      // fallback below
    }
  }
  return 'U1R:' + toBase64Url(rawBytes);
}

export async function decodeSignal(token: string): Promise<SignalPayload> {
  const clean = token.trim();
  if (clean.startsWith('U1Z:')) {
    const bytes = fromBase64Url(clean.slice(4));
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    writer.write(copy);
    writer.close();
    const decompressed = await new Response(ds.readable).arrayBuffer();
    const json = new TextDecoder().decode(decompressed);
    return JSON.parse(json) as SignalPayload;
  }
  if (clean.startsWith('U1R:')) {
    const bytes = fromBase64Url(clean.slice(4));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as SignalPayload;
  }
  // Also allow raw JSON if pasted
  const parsed = JSON.parse(clean) as SignalPayload;
  if (parsed && (parsed.t === 'o' || parsed.t === 'a') && typeof parsed.s === 'string') {
    return parsed;
  }
  throw new Error('Invalid offline handshake code');
}
