/**
 * 纯 JS QR Code 二维码矩阵生成器 (Byte UTF-8 模式, Version 1~15, ECC L/M/Q/H)
 * 零外部依赖，直接返回 boolean[][] 矩阵供 Canvas 绘制
 */
const { utf8ToBytes } = require('./crypto');

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(x, y) {
  if (x === 0 || y === 0) return 0;
  return GF_EXP[GF_LOG[x] + GF_LOG[y]];
}

function rsGeneratorPoly(deg) {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.subarray(data.length);
}

// [totalCodewords, ecPerBlock, g1Blocks, g1DataCw, g2Blocks, g2DataCw] for ECC L=1, M=0, Q=3, H=2
// Index by version 1..15 and level 'L'|'M'|'Q'|'H'
const EC_TABLE = {
  1:  { L: [26, 7, 1, 19, 0, 0],  M: [26, 10, 1, 16, 0, 0],  Q: [26, 13, 1, 13, 0, 0],  H: [26, 17, 1, 9, 0, 0] },
  2:  { L: [44, 10, 1, 34, 0, 0], M: [44, 16, 1, 28, 0, 0],  Q: [44, 22, 1, 22, 0, 0],  H: [44, 28, 1, 16, 0, 0] },
  3:  { L: [70, 15, 1, 55, 0, 0], M: [70, 26, 1, 44, 0, 0],  Q: [70, 18, 2, 17, 0, 0],  H: [70, 22, 2, 13, 0, 0] },
  4:  { L: [100, 20, 1, 80, 0, 0],M: [100, 18, 2, 32, 0, 0], Q: [100, 26, 2, 24, 0, 0], H: [100, 16, 4, 9, 0, 0] },
  5:  { L: [134, 26, 1, 108,0, 0],M: [134, 24, 2, 43, 0, 0], Q: [134, 18, 2, 15, 2, 16],H: [134, 22, 2, 11, 2, 12] },
  6:  { L: [172, 18, 2, 68, 0, 0],M: [172, 16, 4, 27, 0, 0], Q: [172, 24, 4, 19, 0, 0], H: [172, 28, 4, 15, 0, 0] },
  7:  { L: [196, 20, 2, 78, 0, 0],M: [196, 18, 4, 31, 0, 0], Q: [196, 18, 2, 14, 4, 15],H: [196, 26, 4, 13, 1, 14] },
  8:  { L: [242, 24, 2, 97, 0, 0],M: [242, 22, 2, 38, 2, 39],Q: [242, 22, 4, 18, 2, 19],H: [242, 26, 4, 14, 2, 15] },
  9:  { L: [292, 30, 2, 116,0, 0],M: [292, 22, 3, 36, 2, 37],Q: [292, 20, 4, 16, 4, 17],H: [292, 24, 4, 12, 4, 13] },
  10: { L: [346, 18, 2, 68, 2, 69],M:[346, 26, 4, 43, 1, 44],Q: [346, 24, 6, 19, 2, 20],H: [346, 28, 6, 15, 2, 16] },
  11: { L: [404, 20, 4, 81, 0, 0],M: [404, 30, 1, 50, 4, 51],Q: [404, 28, 4, 22, 4, 23],H: [404, 24, 3, 12, 8, 13] },
  12: { L: [466, 24, 2, 92, 2, 93],M:[466, 22, 6, 36, 2, 37],Q: [466, 26, 4, 20, 6, 21],H: [466, 28, 7, 14, 4, 15] },
  13: { L: [532, 26, 4, 107,0, 0],M: [532, 22, 8, 37, 1, 38],Q: [532, 24, 8, 20, 4, 21],H: [532, 22, 12,11, 4, 12] },
  14: { L: [581, 30, 3, 115,1,116],M:[581, 24, 4, 40, 5, 41],Q: [581, 20, 11,16, 5, 17],H: [581, 24, 11,12, 5, 13] },
  15: { L: [655, 22, 5, 87, 1, 88],M:[655, 24, 5, 41, 5, 42],Q: [655, 30, 5, 24, 7, 25],H: [655, 24, 11,12, 7, 13] }
};

const ALIGN_POS = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
  7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
  11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66], 15: [6, 26, 48, 70]
};

const ECC_BITS = { L: 1, M: 0, Q: 3, H: 2 };

function chooseVersion(byteLen, ecc) {
  for (let v = 1; v <= 15; v++) {
    const info = EC_TABLE[v][ecc];
    const dataCw = info[2] * info[3] + info[4] * info[5];
    const ccLen = v < 10 ? 8 : 16;
    const neededBits = 4 + ccLen + byteLen * 8;
    if (neededBits <= dataCw * 8) return v;
  }
  throw new Error('内容过长，超出本地二维码最大容量');
}

function encodeCodewords(bytes, version, ecc) {
  const info = EC_TABLE[version][ecc];
  const [, ecPerBlock, g1b, g1d, g2b, g2d] = info;
  const dataCw = g1b * g1d + g2b * g2d;

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version < 10 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

  const maxBits = dataCw * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (bits.length < maxBits) {
    pushBits(padBytes[pi % 2], 8);
    pi++;
  }

  const data = new Uint8Array(dataCw);
  for (let i = 0; i < dataCw; i++) {
    let b = 0;
    for (let k = 0; k < 8; k++) b = (b << 1) | bits[i * 8 + k];
    data[i] = b;
  }

  const blocks = [];
  const ecs = [];
  let off = 0;
  for (let i = 0; i < g1b; i++) {
    const blk = data.subarray(off, off + g1d);
    blocks.push(blk);
    ecs.push(rsRemainder(blk, ecPerBlock));
    off += g1d;
  }
  for (let i = 0; i < g2b; i++) {
    const blk = data.subarray(off, off + g2d);
    blocks.push(blk);
    ecs.push(rsRemainder(blk, ecPerBlock));
    off += g2d;
  }

  const out = [];
  const maxD = Math.max(g1d, g2d);
  for (let i = 0; i < maxD; i++) {
    for (let b = 0; b < blocks.length; b++) {
      if (i < blocks[b].length) out.push(blocks[b][i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < ecs.length; b++) out.push(ecs[b][i]);
  }
  return out;
}

function createMatrix(version) {
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  function setFn(r, c, dark) {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = dark ? 1 : 0;
      reserved[r][c] = 1;
    }
  }

  function placeFinder(r0, c0) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const on =
          (dr >= 0 && dr <= 6 && (dc === 0 || dc === 6)) ||
          (dc >= 0 && dc <= 6 && (dr === 0 || dr === 6)) ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
        setFn(r, c, on);
      }
    }
  }

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const pos = ALIGN_POS[version];
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      const r0 = pos[i], c0 = pos[j];
      if (reserved[r0][c0]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFn(r0 + dr, c0 + dc, dark);
        }
      }
    }
  }

  // Reserve format info + dark module
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = 1;
    if (!reserved[i][8]) reserved[i][8] = 1;
  }
  for (let i = size - 8; i < size; i++) {
    reserved[8][i] = 1;
    reserved[i][8] = 1;
  }
  setFn(size - 8, 8, true);

  // Reserve version info (>= 7)
  if (version >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        reserved[i][size - 11 + j] = 1;
        reserved[size - 11 + j][i] = 1;
      }
    }
  }

  return { size, grid, reserved };
}

function formatBits(ecc, mask) {
  const data = (ECC_BITS[ecc] << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function versionBits(version) {
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
  }
  return (version << 12) | rem;
}

function applyFormatAndVersion(grid, size, version, ecc, mask) {
  const fmt = formatBits(ecc, mask);
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >>> i) & 1;
    if (i < 6) grid[i][8] = bit;
    else if (i < 8) grid[i + 1][8] = bit;
    else grid[size - 15 + i][8] = bit;

    if (i < 8) grid[8][size - 1 - i] = bit;
    else if (i < 9) grid[8][7] = bit;
    else grid[8][14 - i] = bit;
  }
  if (version >= 7) {
    const ver = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = (ver >>> i) & 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      grid[r][c] = bit;
      grid[c][r] = bit;
    }
  }
}

function maskPredicate(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
  return false;
}

function penaltyScore(grid, size) {
  let score = 0;
  // Rule 1: 5+ consecutive same color
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === grid[r][c - 1]) run++;
      else { if (run >= 5) score += 3 + (run - 5); run = 1; }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === grid[r - 1][c]) run++;
      else { if (run >= 5) score += 3 + (run - 5); run = 1; }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
    }
  }
  return score;
}

function generateQrMatrix(text, eccLevel) {
  const ecc = ['L', 'M', 'Q', 'H'].indexOf(eccLevel) !== -1 ? eccLevel : 'M';
  const bytes = utf8ToBytes(String(text || ' '));
  const version = chooseVersion(bytes.length, ecc);
  const codewords = encodeCodewords(bytes, version, ecc);
  const { size, grid: baseGrid, reserved } = createMatrix(version);

  // Place data bits in zig-zag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let dir = -1;
  for (let c = size - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let step = 0; step < size; step++) {
      const r = dir === -1 ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const cc = c - dc;
        if (!reserved[r][cc]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          baseGrid[r][cc] = bit;
        }
      }
    }
    dir = -dir;
  }

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = null;
  for (let mask = 0; mask < 8; mask++) {
    const g = baseGrid.map((row) => new Int8Array(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && maskPredicate(mask, r, c)) {
          g[r][c] ^= 1;
        }
      }
    }
    applyFormatAndVersion(g, size, version, ecc, mask);
    const sc = penaltyScore(g, size);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = mask;
      bestGrid = g;
    }
  }

  return {
    version,
    size,
    ecc,
    mask: bestMask,
    modules: bestGrid.map((row) => Array.from(row, (v) => v === 1))
  };
}

module.exports = { generateQrMatrix };
