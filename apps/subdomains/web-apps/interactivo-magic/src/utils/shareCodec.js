// Share payload encoder/decoder supporting native deflate-raw (?z=) and legacy base64 (?msg=)

const bytesToBase64 = (bytes) => {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
};

const base64ToBytes = (b64) => {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const bytesToBase64Url = (bytes) =>
  bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const base64UrlToBytes = (b64u) => {
  const norm = b64u.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 ? '='.repeat(4 - (norm.length % 4)) : '';
  return base64ToBytes(norm + pad);
};

export const encodeLegacyShareUrl = (baseUrl, dataObj) => {
  const utf8Bytes = new TextEncoder().encode(JSON.stringify(dataObj));
  const encoded = bytesToBase64(utf8Bytes);
  return `${baseUrl}/?msg=${encodeURIComponent(encoded)}`;
};

export const buildCompactShareUrl = async (baseUrl, dataObj) => {
  const jsonStr = JSON.stringify(dataObj);
  const utf8Bytes = new TextEncoder().encode(jsonStr);
  const legacyUrl = `${baseUrl}/?msg=${encodeURIComponent(bytesToBase64(utf8Bytes))}`;

  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(utf8Bytes);
      writer.close();
      const compressedBuffer = await new Response(cs.readable).arrayBuffer();
      const compressedUrl = `${baseUrl}/?z=${bytesToBase64Url(new Uint8Array(compressedBuffer))}`;
      if (compressedUrl.length < legacyUrl.length) {
        return compressedUrl;
      }
    } catch {
      // Fall back to standard ?msg= format
    }
  }

  return legacyUrl;
};

export const decodeShareUrlParams = async (zParam, msgParam) => {
  if (zParam) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream unavailable');
    }
    const compressedBytes = base64UrlToBytes(zParam.trim());
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    const text = await new Response(ds.readable).text();
    return JSON.parse(text);
  }

  if (msgParam) {
    const cleanMsg = msgParam.replace(/ /g, '+');
    const bytes = base64ToBytes(cleanMsg);
    const text = new TextDecoder('utf-8').decode(bytes);
    return JSON.parse(text);
  }

  return null;
};
