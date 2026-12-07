/**
 * 纯 JS 本地加密与哈希引擎 (零外部依赖，兼容微信小程序 JSCore 与 Node.js)
 * 支持: UTF-8 <-> Bytes, Base64, Base32, CRC32, MD5, SHA-1, SHA-256, SHA-512, HMAC, TOTP, UUID v4/v7
 */

function utf8ToBytes(str) {
  const s = String(str);
  const bytes = [];
  for (let i = 0; i < s.length; i++) {
    let code = s.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < s.length) {
      const next = s.charCodeAt(++i);
      const cp = 0x10000 + (((code - 0xd800) << 10) | (next - 0xdc00));
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f)
      );
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function bytesToUtf8(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let out = '';
  let i = 0;
  while (i < u8.length) {
    const b0 = u8[i++];
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if ((b0 & 0xe0) === 0xc0 && i < u8.length) {
      const b1 = u8[i++];
      out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else if ((b0 & 0xf0) === 0xe0 && i + 1 < u8.length) {
      const b1 = u8[i++];
      const b2 = u8[i++];
      out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
    } else if ((b0 & 0xf8) === 0xf0 && i + 2 < u8.length) {
      const b1 = u8[i++];
      const b2 = u8[i++];
      const b3 = u8[i++];
      const cp = ((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
      const off = cp - 0x10000;
      out += String.fromCharCode(0xd800 + (off >> 10), 0xdc00 + (off & 0x3ff));
    } else {
      out += '\uFFFD';
    }
  }
  return out;
}

function toHex(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    s += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
  }
  return s;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let out = '';
  for (let i = 0; i < u8.length; i += 3) {
    const a = u8[i];
    const b = i + 1 < u8.length ? u8[i + 1] : 0;
    const c = i + 2 < u8.length ? u8[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += B64_CHARS[(triple >> 18) & 63];
    out += B64_CHARS[(triple >> 12) & 63];
    out += i + 1 < u8.length ? B64_CHARS[(triple >> 6) & 63] : '=';
    out += i + 2 < u8.length ? B64_CHARS[triple & 63] : '=';
  }
  return out;
}

function base64ToBytes(b64) {
  const clean = String(b64).replace(/[\s\-_]/g, (m) => (m === '-' ? '+' : m === '_' ? '/' : ''));
  const padded = clean + '==='.slice((clean.length + 3) % 4);
  const out = [];
  for (let i = 0; i < padded.length; i += 4) {
    const c0 = B64_CHARS.indexOf(padded[i]);
    const c1 = B64_CHARS.indexOf(padded[i + 1]);
    const c2 = padded[i + 2] === '=' ? -1 : B64_CHARS.indexOf(padded[i + 2]);
    const c3 = padded[i + 3] === '=' ? -1 : B64_CHARS.indexOf(padded[i + 3]);
    if (c0 < 0 || c1 < 0) break;
    out.push((c0 << 2) | (c1 >> 4));
    if (c2 >= 0) out.push(((c1 & 15) << 4) | (c2 >> 2));
    if (c3 >= 0) out.push(((c2 & 3) << 6) | c3);
  }
  return new Uint8Array(out);
}

function base64EncodeUtf8(str) {
  return bytesToBase64(utf8ToBytes(str));
}

function base64DecodeUtf8(b64) {
  return bytesToUtf8(base64ToBytes(b64));
}

// CRC32
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(input) {
  const u8 = typeof input === 'string' ? utf8ToBytes(input) : new Uint8Array(input);
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) {
    c = CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// MD5
function md5Bytes(input) {
  const msg = typeof input === 'string' ? utf8ToBytes(input) : new Uint8Array(input);
  const bitLen = msg.length * 8;
  const padLen = ((56 - ((msg.length + 1) % 64)) + 64) % 64;
  const buf = new Uint8Array(msg.length + 1 + padLen + 8);
  buf.set(msg);
  buf[msg.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, bitLen >>> 0, true);
  dv.setUint32(buf.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let off = 0; off < buf.length; off += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(off + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, a0, true);
  odv.setUint32(4, b0, true);
  odv.setUint32(8, c0, true);
  odv.setUint32(12, d0, true);
  return out;
}

// SHA-1
function sha1Bytes(input) {
  const msg = typeof input === 'string' ? utf8ToBytes(input) : new Uint8Array(input);
  const bitLen = msg.length * 8;
  const padLen = ((56 - ((msg.length + 1) % 64)) + 64) % 64;
  const buf = new Uint8Array(msg.length + 1 + padLen + 8);
  buf.set(msg);
  buf[msg.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, Math.floor(bitLen / 0x100000000) >>> 0, false);
  dv.setUint32(buf.length - 4, bitLen >>> 0, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;
  const w = new Uint32Array(80);
  const rotl = (n, s) => ((n << s) | (n >>> (32 - s))) >>> 0;

  for (let off = 0; off < buf.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 80; i++) w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      let f, k;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (rotl(a, 5) + f + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = rotl(b, 30);
      b = a;
      a = temp;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }
  const out = new Uint8Array(20);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, h0, false);
  odv.setUint32(4, h1, false);
  odv.setUint32(8, h2, false);
  odv.setUint32(12, h3, false);
  odv.setUint32(16, h4, false);
  return out;
}

// SHA-256
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function sha256Bytes(input) {
  const msg = typeof input === 'string' ? utf8ToBytes(input) : new Uint8Array(input);
  const bitLen = msg.length * 8;
  const padLen = ((56 - ((msg.length + 1) % 64)) + 64) % 64;
  const buf = new Uint8Array(msg.length + 1 + padLen + 8);
  buf.set(msg);
  buf[msg.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, Math.floor(bitLen / 0x100000000) >>> 0, false);
  dv.setUint32(buf.length - 4, bitLen >>> 0, false);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ]);
  const w = new Uint32Array(64);
  const rotr = (n, s) => ((n >>> s) | (n << (32 - s))) >>> 0;

  for (let off = 0; off < buf.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) odv.setUint32(i * 4, H[i], false);
  return out;
}

// SHA-512 (使用 32-bit 高低位对兼容无 BigInt 环境)
const SHA512_K = [
  [0x428a2f98, 0xd728ae22], [0x71374491, 0x23ef65cd], [0xb5c0fbcf, 0xec4d3b2f], [0xe9b5dba5, 0x8189dbbc],
  [0x3956c25b, 0xf348b538], [0x59f111f1, 0xb605d019], [0x923f82a4, 0xaf194f9b], [0xab1c5ed5, 0xda6d8118],
  [0xd807aa98, 0xa3030242], [0x12835b01, 0x45706fbe], [0x243185be, 0x4ee4b28c], [0x550c7dc3, 0xd5ffb4e2],
  [0x72be5d74, 0xf27b896f], [0x80deb1fe, 0x3b1696b1], [0x9bdc06a7, 0x25c71235], [0xc19bf174, 0xcf692694],
  [0xe49b69c1, 0x9ef14ad2], [0xefbe4786, 0x384f25e3], [0x0fc19dc6, 0x8b8cd5b5], [0x240ca1cc, 0x77ac9c65],
  [0x2de92c6f, 0x592b0275], [0x4a7484aa, 0x6ea6e483], [0x5cb0a9dc, 0xbd41fbd4], [0x76f988da, 0x831153b5],
  [0x983e5152, 0xee66dfab], [0xa831c66d, 0x2db43210], [0xb00327c8, 0x98fb213f], [0xbf597fc7, 0xbeef0ee4],
  [0xc6e00bf3, 0x3da88fc2], [0xd5a79147, 0x930aa725], [0x06ca6351, 0xe003826f], [0x14292967, 0x0a0e6e70],
  [0x27b70a85, 0x46d22ffc], [0x2e1b2138, 0x5c26c926], [0x4d2c6dfc, 0x5ac42aed], [0x53380d13, 0x9d95b3df],
  [0x650a7354, 0x8baf63de], [0x766a0abb, 0x3c77b2a8], [0x81c2c92e, 0x47edaee6], [0x92722c85, 0x1482353b],
  [0xa2bfe8a1, 0x4cf10364], [0xa81a664b, 0xbc423001], [0xc24b8b70, 0xd0f89791], [0xc76c51a3, 0x0654be30],
  [0xd192e819, 0xd6ef5218], [0xd6990624, 0x5565a910], [0xf40e3585, 0x5771202a], [0x106aa070, 0x32bbd1b8],
  [0x19a4c116, 0xb8d2d0c8], [0x1e376c08, 0x5141ab53], [0x2748774c, 0xdf8eeb99], [0x34b0bcb5, 0xe19b48a8],
  [0x391c0cb3, 0xc5c95a63], [0x4ed8aa4a, 0xe3418acb], [0x5b9cca4f, 0x7763e373], [0x682e6ff3, 0xd6b2b8a3],
  [0x748f82ee, 0x5defb2fc], [0x78a5636f, 0x43172f60], [0x84c87814, 0xa1f0ab72], [0x8cc70208, 0x1a6439ec],
  [0x90befffa, 0x23631e28], [0xa4506ceb, 0xde82bde9], [0xbef9a3f7, 0xb2c67915], [0xc67178f2, 0xe372532b],
  [0xca273ece, 0xea26619c], [0xd186b8c7, 0x21c0c207], [0xeada7dd6, 0xcde0eb1e], [0xf57d4f7f, 0xee6ed178],
  [0x06f067aa, 0x72176fba], [0x0a637dc5, 0xa2c898a6], [0x113f9804, 0xbef90dae], [0x1b710b35, 0x131c471b],
  [0x28db77f5, 0x23047d84], [0x32caab7b, 0x40c72493], [0x3c9ebe0a, 0x15c9bebc], [0x431d67c4, 0x9c100d4c],
  [0x4cc5d4be, 0xcb3e42b6], [0x597f299c, 0xfc657e2a], [0x5fcb6fab, 0x3ad6faec], [0x6c44198c, 0x4a475817]
];

function add64(x, y) {
  const l = (x[1] >>> 0) + (y[1] >>> 0);
  const h = (x[0] >>> 0) + (y[0] >>> 0) + (l >= 0x100000000 ? 1 : 0);
  return [h >>> 0, l >>> 0];
}
function rotr64(x, n) {
  const h = x[0] >>> 0, l = x[1] >>> 0;
  if (n < 32) return [((h >>> n) | (l << (32 - n))) >>> 0, ((l >>> n) | (h << (32 - n))) >>> 0];
  const m = n - 32;
  return [((l >>> m) | (h << (32 - m))) >>> 0, ((h >>> m) | (l << (32 - m))) >>> 0];
}
function shr64(x, n) {
  const h = x[0] >>> 0, l = x[1] >>> 0;
  return [h >>> n, ((l >>> n) | (h << (32 - n))) >>> 0];
}
function xor64(a, b, c) {
  return [(a[0] ^ b[0] ^ c[0]) >>> 0, (a[1] ^ b[1] ^ c[1]) >>> 0];
}

function sha512Bytes(input) {
  const msg = typeof input === 'string' ? utf8ToBytes(input) : new Uint8Array(input);
  const bitLen = msg.length * 8;
  const padLen = ((112 - ((msg.length + 1) % 128)) + 128) % 128;
  const buf = new Uint8Array(msg.length + 1 + padLen + 16);
  buf.set(msg);
  buf[msg.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, Math.floor(bitLen / 0x100000000) >>> 0, false);
  dv.setUint32(buf.length - 4, bitLen >>> 0, false);

  const H = [
    [0x6a09e667, 0xf3bcc908], [0xbb67ae85, 0x84caa73b],
    [0x3c6ef372, 0xfe94f82b], [0xa54ff53a, 0x5f1d36f1],
    [0x510e527f, 0xade682d1], [0x9b05688c, 0x2b3e6c1f],
    [0x1f83d9ab, 0xfb41bd6b], [0x5be0cd19, 0x137e2179]
  ];
  const w = new Array(80);

  for (let off = 0; off < buf.length; off += 128) {
    for (let i = 0; i < 16; i++) {
      w[i] = [dv.getUint32(off + i * 8, false), dv.getUint32(off + i * 8 + 4, false)];
    }
    for (let i = 16; i < 80; i++) {
      const s0 = xor64(rotr64(w[i - 15], 1), rotr64(w[i - 15], 8), shr64(w[i - 15], 7));
      const s1 = xor64(rotr64(w[i - 2], 19), rotr64(w[i - 2], 61), shr64(w[i - 2], 6));
      w[i] = add64(add64(w[i - 16], s0), add64(w[i - 7], s1));
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 80; i++) {
      const S1 = xor64(rotr64(e, 14), rotr64(e, 18), rotr64(e, 41));
      const ch = [(e[0] & f[0]) ^ (~e[0] & g[0]), (e[1] & f[1]) ^ (~e[1] & g[1])];
      const temp1 = add64(add64(add64(h, S1), ch), add64(SHA512_K[i], w[i]));
      const S0 = xor64(rotr64(a, 28), rotr64(a, 34), rotr64(a, 39));
      const maj = [(a[0] & b[0]) ^ (a[0] & c[0]) ^ (b[0] & c[0]), (a[1] & b[1]) ^ (a[1] & c[1]) ^ (b[1] & c[1])];
      const temp2 = add64(S0, maj);
      h = g; g = f; f = e; e = add64(d, temp1);
      d = c; c = b; b = a; a = add64(temp1, temp2);
    }
    H[0] = add64(H[0], a); H[1] = add64(H[1], b);
    H[2] = add64(H[2], c); H[3] = add64(H[3], d);
    H[4] = add64(H[4], e); H[5] = add64(H[5], f);
    H[6] = add64(H[6], g); H[7] = add64(H[7], h);
  }
  const out = new Uint8Array(64);
  const odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) {
    odv.setUint32(i * 8, H[i][0], false);
    odv.setUint32(i * 8 + 4, H[i][1], false);
  }
  return out;
}

function hmacBytes(hashFn, blockSize, keyInput, msgInput) {
  let key = typeof keyInput === 'string' ? utf8ToBytes(keyInput) : new Uint8Array(keyInput);
  const msg = typeof msgInput === 'string' ? utf8ToBytes(msgInput) : new Uint8Array(msgInput);
  if (key.length > blockSize) key = hashFn(key);
  const kPad = new Uint8Array(blockSize);
  kPad.set(key);
  const oPad = new Uint8Array(blockSize + hashFn(new Uint8Array(0)).length);
  const iPad = new Uint8Array(blockSize + msg.length);
  for (let i = 0; i < blockSize; i++) {
    oPad[i] = kPad[i] ^ 0x5c;
    iPad[i] = kPad[i] ^ 0x36;
  }
  iPad.set(msg, blockSize);
  const inner = hashFn(iPad);
  oPad.set(inner, blockSize);
  return hashFn(oPad);
}

function md5(input) { return toHex(md5Bytes(input)); }
function sha1(input) { return toHex(sha1Bytes(input)); }
function sha256(input) { return toHex(sha256Bytes(input)); }
function sha512(input) { return toHex(sha512Bytes(input)); }
function hmacSha256(key, msg) { return toHex(hmacBytes(sha256Bytes, 64, key, msg)); }
function hmacSha1Bytes(key, msg) { return hmacBytes(sha1Bytes, 64, key, msg); }

// Base32 解码 (RFC 4648, 用于 TOTP)
function base32Decode(str) {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = String(str).toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (let i = 0; i < clean.length; i++) {
    value = (value << 5) | alpha.indexOf(clean[i]);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

function generateTotp(secretBase32, nowMs, periodSec, digits) {
  const step = periodSec || 30;
  const dig = digits || 6;
  const key = base32Decode(secretBase32);
  if (!key.length) return { code: '------', remaining: step };
  const epoch = Math.floor((nowMs || Date.now()) / 1000);
  const counter = Math.floor(epoch / step);
  const remaining = step - (epoch % step);

  const msg = new Uint8Array(8);
  const dv = new DataView(msg.buffer);
  dv.setUint32(0, Math.floor(counter / 0x100000000) >>> 0, false);
  dv.setUint32(4, counter >>> 0, false);

  const digest = hmacSha1Bytes(key, msg);
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  const mod = Math.pow(10, dig);
  const code = String(binary % mod).padStart(dig, '0');
  return { code, remaining, period: step };
}

// 本地 CSPRNG 与加强版口令流加密
let _entropyState = sha256Bytes(utf8ToBytes(`init:${Date.now()}:${Math.random()}:${Math.random()}`));
let _entropyCounter = 0;

function mixEntropy(bytes) {
  const combined = new Uint8Array(_entropyState.length + bytes.length + 8);
  combined.set(_entropyState, 0);
  combined.set(bytes, _entropyState.length);
  const now = Date.now();
  combined[combined.length - 8] = (now >>> 24) & 0xff;
  combined[combined.length - 7] = (now >>> 16) & 0xff;
  combined[combined.length - 6] = (now >>> 8) & 0xff;
  combined[combined.length - 5] = now & 0xff;
  combined[combined.length - 4] = (_entropyCounter >>> 24) & 0xff;
  combined[combined.length - 3] = (_entropyCounter >>> 16) & 0xff;
  combined[combined.length - 2] = (_entropyCounter >>> 8) & 0xff;
  combined[combined.length - 1] = _entropyCounter & 0xff;
  _entropyCounter = (_entropyCounter + 1) >>> 0;
  _entropyState = sha256Bytes(combined);
}

// 微信小程序环境异步预热真随机熵池
if (typeof wx !== 'undefined' && typeof wx.getRandomValues === 'function') {
  try {
    wx.getRandomValues({
      length: 32,
      success(res) {
        if (res && res.randomValues) {
          mixEntropy(new Uint8Array(res.randomValues));
        }
      }
    });
  } catch (e) {}
}

function randomBytes(n) {
  const len = Math.max(0, Number(n) || 0);
  const out = new Uint8Array(len);
  if (len === 0) return out;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      globalThis.crypto.getRandomValues(out);
      return out;
    }
  } catch (e) {}

  let off = 0;
  while (off < len) {
    const jitter = utf8ToBytes(`${Date.now()}:${Math.random()}:${_entropyCounter}`);
    mixEntropy(jitter);
    const take = Math.min(_entropyState.length, len - off);
    out.set(_entropyState.subarray(0, take), off);
    off += take;
  }
  return out;
}

// 无模偏差随机整数 [0, max)
function randomInt(max) {
  const m = Math.floor(Number(max) || 0);
  if (m <= 1) return 0;
  const limit = 0x100000000 - (0x100000000 % m);
  while (true) {
    const b = randomBytes(4);
    const v = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
    if (v < limit) return v % m;
  }
}

function stretchPasswordKey(password, salt, rounds) {
  const pwBytes = utf8ToBytes(password);
  const init = new Uint8Array(pwBytes.length + salt.length);
  init.set(pwBytes, 0);
  init.set(salt, pwBytes.length);
  let h = sha256Bytes(init);
  const iter = rounds || 1;
  for (let i = 1; i < iter; i++) {
    const buf = new Uint8Array(h.length + salt.length + 4);
    buf.set(h, 0);
    buf.set(salt, h.length);
    buf[buf.length - 4] = (i >>> 24) & 0xff;
    buf[buf.length - 3] = (i >>> 16) & 0xff;
    buf[buf.length - 2] = (i >>> 8) & 0xff;
    buf[buf.length - 1] = i & 0xff;
    h = sha256Bytes(buf);
  }
  return h;
}

function deriveKeystreamFromKey(keyBytes, salt, length) {
  const out = new Uint8Array(length);
  let offset = 0;
  let block = 0;
  while (offset < length) {
    const seed = new Uint8Array(keyBytes.length + salt.length + 4);
    seed.set(keyBytes, 0);
    seed.set(salt, keyBytes.length);
    seed[seed.length - 4] = (block >>> 24) & 0xff;
    seed[seed.length - 3] = (block >>> 16) & 0xff;
    seed[seed.length - 2] = (block >>> 8) & 0xff;
    seed[seed.length - 1] = block & 0xff;
    const h = sha256Bytes(seed);
    const take = Math.min(h.length, length - offset);
    out.set(h.subarray(0, take), offset);
    offset += take;
    block++;
  }
  return out;
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function encryptTextLocal(plaintext, password) {
  if (!password) throw new Error('请输入加密口令');
  const plain = utf8ToBytes(plaintext);
  const salt = randomBytes(16);
  const master = stretchPasswordKey(password, salt, 2000);
  const encKey = hmacBytes(sha256Bytes, 64, master, utf8ToBytes('QX2-ENC'));
  const macKey = hmacBytes(sha256Bytes, 64, master, utf8ToBytes('QX2-MAC'));

  const ks = deriveKeystreamFromKey(encKey, salt, plain.length);
  const cipher = new Uint8Array(plain.length);
  for (let i = 0; i < plain.length; i++) cipher[i] = plain[i] ^ ks[i];

  const macInput = new Uint8Array(salt.length + cipher.length);
  macInput.set(salt, 0);
  macInput.set(cipher, salt.length);
  const tag = hmacBytes(sha256Bytes, 64, macKey, macInput).subarray(0, 16);

  const packet = new Uint8Array(16 + 16 + cipher.length);
  packet.set(salt, 0);
  packet.set(tag, 16);
  packet.set(cipher, 32);
  return 'QX2:' + bytesToBase64(packet);
}

function decryptTextLocal(token, password) {
  if (!password) throw new Error('请输入解密口令');
  const raw = String(token).trim();
  const isV2 = raw.startsWith('QX2:');
  const isV1 = raw.startsWith('QX1:');
  if (!isV2 && !isV1) throw new Error('密文格式无效（需以 QX2: 或 QX1: 开头）');

  const b64Part = raw.slice(4).trim();
  if (!b64Part || !/^[A-Za-z0-9+/\-_=\s]+$/.test(b64Part)) {
    throw new Error('密文编码包含非法字符');
  }
  const packet = base64ToBytes(b64Part);

  if (isV2) {
    if (packet.length < 32) throw new Error('密文长度损坏');
    const salt = packet.subarray(0, 16);
    const tag = packet.subarray(16, 32);
    const cipher = packet.subarray(32);

    const master = stretchPasswordKey(password, salt, 2000);
    const encKey = hmacBytes(sha256Bytes, 64, master, utf8ToBytes('QX2-ENC'));
    const macKey = hmacBytes(sha256Bytes, 64, master, utf8ToBytes('QX2-MAC'));

    const macInput = new Uint8Array(salt.length + cipher.length);
    macInput.set(salt, 0);
    macInput.set(cipher, salt.length);
    const expected = hmacBytes(sha256Bytes, 64, macKey, macInput).subarray(0, 16);
    if (!constantTimeEqual(tag, expected)) throw new Error('口令错误或密文已被篡改');

    const ks = deriveKeystreamFromKey(encKey, salt, cipher.length);
    const plain = new Uint8Array(cipher.length);
    for (let i = 0; i < cipher.length; i++) plain[i] = cipher[i] ^ ks[i];
    return bytesToUtf8(plain);
  }

  // 兼容旧版 QX1: 解密
  if (packet.length < 16) throw new Error('密文长度损坏');
  const salt = packet.subarray(0, 8);
  const tag = packet.subarray(8, 16);
  const cipher = packet.subarray(16);

  const macInput = new Uint8Array(salt.length + cipher.length);
  macInput.set(salt, 0);
  macInput.set(cipher, salt.length);
  const expected = hmacBytes(sha256Bytes, 64, utf8ToBytes(password), macInput).subarray(0, 8);
  if (!constantTimeEqual(tag, expected)) throw new Error('口令错误或密文已被篡改');

  const ks = deriveKeystreamFromKey(utf8ToBytes(password), salt, cipher.length);
  const plain = new Uint8Array(cipher.length);
  for (let i = 0; i < cipher.length; i++) plain[i] = cipher[i] ^ ks[i];
  return bytesToUtf8(plain);
}

function uuidV4() {
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = toHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function uuidV7(nowMs) {
  const ts = nowMs || Date.now();
  const b = randomBytes(16);
  const hi = Math.floor(ts / 0x10000);
  const lo = ts & 0xffff;
  b[0] = (hi >>> 24) & 0xff;
  b[1] = (hi >>> 16) & 0xff;
  b[2] = (hi >>> 8) & 0xff;
  b[3] = hi & 0xff;
  b[4] = (lo >>> 8) & 0xff;
  b[5] = lo & 0xff;
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = toHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function evaluatePasswordStrength(pw) {
  const s = String(pw || '');
  if (!s) return { score: 0, label: '空', entropy: 0, color: '#999' };
  let pool = 0;
  if (/[a-z]/.test(s)) pool += 26;
  if (/[A-Z]/.test(s)) pool += 26;
  if (/[0-9]/.test(s)) pool += 10;
  if (/[^A-Za-z0-9]/.test(s)) pool += 32;
  const entropy = Math.round(s.length * Math.log2(Math.max(pool, 1)));
  if (entropy < 36) return { score: 1, label: '较弱', entropy, color: '#ff6b5e' };
  if (entropy < 60) return { score: 2, label: '一般', entropy, color: '#ffd84d' };
  if (entropy < 85) return { score: 3, label: '较强', entropy, color: '#4d6fff' };
  return { score: 4, label: '极强', entropy, color: '#22c55e' };
}

module.exports = {
  utf8ToBytes,
  bytesToUtf8,
  toHex,
  bytesToBase64,
  base64ToBytes,
  base64EncodeUtf8,
  base64DecodeUtf8,
  crc32,
  md5,
  md5Bytes,
  sha1,
  sha1Bytes,
  sha256,
  sha256Bytes,
  sha512,
  sha512Bytes,
  hmacSha256,
  base32Decode,
  generateTotp,
  encryptTextLocal,
  decryptTextLocal,
  randomBytes,
  randomInt,
  uuidV4,
  uuidV7,
  evaluatePasswordStrength
};
