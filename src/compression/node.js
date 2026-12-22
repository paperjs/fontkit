import { gunzipSync, inflateRawSync, brotliDecompressSync } from 'node:zlib';

export function inflateSync(buffer) {
  return inflateRawSync(buffer);
}

export { gunzipSync, brotliDecompressSync };
