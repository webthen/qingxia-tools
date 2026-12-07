/**
 * 纯 JS PDF 构建与解析引擎
 * 1) buildPdfFromJpegs: 将多张 JPEG 二进制图片无后端合成为标准 PDF 1.4 文件
 * 2) inspectPdfBytes: 解析本地 PDF 版本、页数与元数据
 */
const { utf8ToBytes } = require('./crypto');

function getJpegDimensions(u8) {
  let i = 2;
  while (i + 9 < u8.length) {
    if (u8[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = u8[i + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      const h = (u8[i + 5] << 8) | u8[i + 6];
      const w = (u8[i + 7] << 8) | u8[i + 8];
      return { width: w, height: h };
    }
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
    } else {
      const segLen = (u8[i + 2] << 8) | u8[i + 3];
      i += 2 + Math.max(segLen, 2);
    }
  }
  return null;
}

/**
 * images: [{ bytes: Uint8Array, width?: number, height?: number }]
 * options: { pageMode: 'a4' | 'fit', marginPt?: number }
 */
function buildPdfFromJpegs(images, options) {
  if (!Array.isArray(images) || images.length === 0) {
    throw new Error('请至少选择一张图片');
  }
  const opts = options || {};
  const pageMode = opts.pageMode || 'a4';
  const margin = typeof opts.marginPt === 'number' ? opts.marginPt : 24;

  const chunks = [];
  const offsets = [0]; // 1-indexed objects; offsets[0] unused
  let cursor = 0;

  function pushBytes(arr) {
    const u8 = arr instanceof Uint8Array ? arr : new Uint8Array(arr);
    chunks.push(u8);
    cursor += u8.length;
  }

  function pushStr(s) {
    pushBytes(utf8ToBytes(s));
  }

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageCount = images.length;
  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // For each page i (0..pageCount-1):
  //   pageObj = 3 + i*3
  //   contentObj = 4 + i*3
  //   imageObj = 5 + i*3
  const pageIds = [];
  for (let i = 0; i < pageCount; i++) pageIds.push(3 + i * 3);

  // Obj 1: Catalog
  offsets[1] = cursor;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets[2] = cursor;
  pushStr(`2 0 obj\n<< /Type /Pages /Count ${pageCount} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>\nendobj\n`);

  for (let i = 0; i < pageCount; i++) {
    const item = images[i];
    const jpeg = item.bytes instanceof Uint8Array ? item.bytes : new Uint8Array(item.bytes);
    const parsedDim = getJpegDimensions(jpeg);
    const imgW = item.width || (parsedDim ? parsedDim.width : 800);
    const imgH = item.height || (parsedDim ? parsedDim.height : 600);

    let pageW, pageH, drawW, drawH, drawX, drawY;
    if (pageMode === 'fit') {
      pageW = imgW;
      pageH = imgH;
      drawW = imgW;
      drawH = imgH;
      drawX = 0;
      drawY = 0;
    } else {
      // A4 portrait 595 x 842 pt, auto landscape if image is wide
      const isLandscape = imgW > imgH * 1.15;
      pageW = isLandscape ? 842 : 595;
      pageH = isLandscape ? 595 : 842;
      const availW = Math.max(pageW - margin * 2, 100);
      const availH = Math.max(pageH - margin * 2, 100);
      const scale = Math.min(availW / imgW, availH / imgH);
      drawW = +(imgW * scale).toFixed(2);
      drawH = +(imgH * scale).toFixed(2);
      drawX = +((pageW - drawW) / 2).toFixed(2);
      drawY = +((pageH - drawH) / 2).toFixed(2);
    }

    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imgId = pageId + 2;

    // Page object
    offsets[pageId] = cursor;
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /XObject << /Im${i} ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    // Content stream
    const streamStr = `q\n${drawW} 0 0 ${drawH} ${drawX} ${drawY} cm\n/Im${i} Do\nQ\n`;
    offsets[contentId] = cursor;
    pushStr(`${contentId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`);

    // Image XObject
    offsets[imgId] = cursor;
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`
    );
    pushBytes(jpeg);
    pushStr('\nendstream\nendobj\n');
  }

  const totalObjs = 3 + pageCount * 3;
  const xrefOffset = cursor;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id < totalObjs; id++) {
    const offStr = String(offsets[id]).padStart(10, '0');
    pushStr(`${offStr} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const out = new Uint8Array(cursor);
  let pos = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], pos);
    pos += chunks[i].length;
  }
  return out;
}

function inspectPdfBytes(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let text = '';
  // Scan ASCII representation safely
  const limit = Math.min(u8.length, 2 * 1024 * 1024);
  for (let i = 0; i < limit; i++) {
    const c = u8[i];
    text += c >= 32 && c < 127 ? String.fromCharCode(c) : ' ';
  }
  const verMatch = text.match(/%PDF-(\d+\.\d+)/);
  const pageMatches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  const extractField = (name) => {
    const m = text.match(new RegExp(`/${name}\\s*\\(([^)]{0,120})\\)`));
    return m ? m[1] : '';
  };
  return {
    isPdf: text.indexOf('%PDF-') !== -1,
    version: verMatch ? verMatch[1] : '未知',
    estimatedPages: pageMatches ? pageMatches.length : 0,
    encrypted: /\/Encrypt\b/.test(text),
    title: extractField('Title'),
    author: extractField('Author'),
    creator: extractField('Creator'),
    producer: extractField('Producer'),
    byteLength: u8.length
  };
}

module.exports = {
  getJpegDimensions,
  buildPdfFromJpegs,
  inspectPdfBytes
};
