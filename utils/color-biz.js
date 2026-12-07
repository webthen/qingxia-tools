/**
 * 颜色设计、单位换算、商务财务与文件魔数检测引擎
 */

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function normalizeHex(hex) {
  let h = String(hex || '').trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return '#' + h.toUpperCase();
}

function hexToRgb(hex) {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  const n = parseInt(norm.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex(r, g, b) {
  const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

function rgbToHsl(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToRgb(h, s, l) {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hue2rgb = (t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return {
    r: Math.round(hue2rgb(hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(hn) * 255),
    b: Math.round(hue2rgb(hn - 1 / 3) * 255)
  };
}

function rgbToHsv(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (d !== 0) {
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), v: Math.round(v * 100) };
}

function relativeLuminance(rgb) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

function wcagContrast(hex1, hex2) {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  if (!c1 || !c2) return null;
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return {
    ratio: Number(ratio.toFixed(2)),
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
    aaaLarge: ratio >= 4.5
  };
}

function generatePalette(hex) {
  const rgb = hexToRgb(hex) || { r: 77, g: 111, b: 255 };
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const hslHex = (h, s, l) => {
    const c = hslToRgb(h, s, l);
    return rgbToHex(c.r, c.g, c.b);
  };
  const shades = [92, 80, 68, 55, 45, 35, 22].map((l) => hslHex(hsl.h, hsl.s, l));
  return {
    complementary: [hslHex(hsl.h, hsl.s, hsl.l), hslHex(hsl.h + 180, hsl.s, hsl.l)],
    analogous: [hslHex(hsl.h - 30, hsl.s, hsl.l), hslHex(hsl.h, hsl.s, hsl.l), hslHex(hsl.h + 30, hsl.s, hsl.l)],
    triadic: [hslHex(hsl.h, hsl.s, hsl.l), hslHex(hsl.h + 120, hsl.s, hsl.l), hslHex(hsl.h + 240, hsl.s, hsl.l)],
    shades
  };
}

// 单位换算表
const UNIT_GROUPS = {
  length: {
    name: '长度',
    units: [
      { id: 'mm', name: '毫米 (mm)', factor: 0.001 },
      { id: 'cm', name: '厘米 (cm)', factor: 0.01 },
      { id: 'm', name: '米 (m)', factor: 1 },
      { id: 'km', name: '千米 (km)', factor: 1000 },
      { id: 'in', name: '英寸 (in)', factor: 0.0254 },
      { id: 'ft', name: '英尺 (ft)', factor: 0.3048 },
      { id: 'mi', name: '英里 (mi)', factor: 1609.344 }
    ]
  },
  weight: {
    name: '重量',
    units: [
      { id: 'mg', name: '毫克 (mg)', factor: 0.000001 },
      { id: 'g', name: '克 (g)', factor: 0.001 },
      { id: 'jin', name: '市斤 (500g)', factor: 0.5 },
      { id: 'kg', name: '千克 (kg)', factor: 1 },
      { id: 't', name: '吨 (t)', factor: 1000 },
      { id: 'oz', name: '盎司 (oz)', factor: 0.0283495 },
      { id: 'lb', name: '磅 (lb)', factor: 0.45359237 }
    ]
  },
  area: {
    name: '面积',
    units: [
      { id: 'cm2', name: '平方厘米 (cm²)', factor: 0.0001 },
      { id: 'm2', name: '平方米 (m²)', factor: 1 },
      { id: 'mu', name: '亩 (666.67m²)', factor: 666.6667 },
      { id: 'ha', name: '公顷 (ha)', factor: 10000 },
      { id: 'km2', name: '平方千米 (km²)', factor: 1000000 },
      { id: 'ft2', name: '平方英尺 (ft²)', factor: 0.092903 }
    ]
  },
  volume: {
    name: '体积',
    units: [
      { id: 'ml', name: '毫升 (mL)', factor: 0.001 },
      { id: 'l', name: '升 (L)', factor: 1 },
      { id: 'm3', name: '立方米 (m³)', factor: 1000 },
      { id: 'gal', name: '美制加仑 (gal)', factor: 3.78541 }
    ]
  },
  speed: {
    name: '速度',
    units: [
      { id: 'ms', name: '米/秒 (m/s)', factor: 1 },
      { id: 'kmh', name: '千米/时 (km/h)', factor: 1 / 3.6 },
      { id: 'mph', name: '英里/时 (mph)', factor: 0.44704 },
      { id: 'kn', name: '节 (knot)', factor: 0.514444 }
    ]
  },
  bytes: {
    name: '数据存储',
    units: [
      { id: 'b', name: 'Byte (B)', factor: 1 },
      { id: 'kb', name: 'KB (1024 B)', factor: 1024 },
      { id: 'mb', name: 'MB', factor: 1024 * 1024 },
      { id: 'gb', name: 'GB', factor: 1024 * 1024 * 1024 },
      { id: 'tb', name: 'TB', factor: 1024 * 1024 * 1024 * 1024 }
    ]
  }
};

function convertUnitGroup(groupKey, value, fromId) {
  const raw = String(value === undefined || value === null ? '' : value).trim();
  const num = Number(raw);
  if (raw === '' || isNaN(num) || !isFinite(num)) return [];
  if (groupKey === 'temp') {
    let c = num;
    if (fromId === 'f') c = (num - 32) * 5 / 9;
    else if (fromId === 'k') c = num - 273.15;
    return [
      { id: 'c', name: '摄氏度 (°C)', value: Number(c.toFixed(4)) },
      { id: 'f', name: '华氏度 (°F)', value: Number((c * 9 / 5 + 32).toFixed(4)) },
      { id: 'k', name: '开尔文 (K)', value: Number((c + 273.15).toFixed(4)) }
    ];
  }
  const grp = UNIT_GROUPS[groupKey];
  if (!grp) return [];
  const src = grp.units.find((u) => u.id === fromId) || grp.units[0];
  const base = num * src.factor;
  return grp.units.map((u) => {
    const val = base / u.factor;
    const formatted = Math.abs(val) >= 1e-4 || val === 0 ? Number(val.toPrecision(8)).toString() : val.toExponential(4);
    return { id: u.id, name: u.name, value: formatted };
  });
}

// 人民币大写金额转换
function toRmbUpper(amount) {
  const raw = String(amount === undefined || amount === null ? '' : amount).trim();
  if (raw === '') return '请输入 0 ~ 9999亿之间的有效金额';
  const num = Number(raw);
  if (isNaN(num) || !isFinite(num) || num < 0 || num >= 1e12) return '请输入 0 ~ 9999亿之间的有效金额';
  const digits = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
  const units = ['', '拾', '佰', '仟'];
  const bigUnits = ['', '万', '亿'];

  // 使用整数分计算避免浮点舍入误差
  const totalFen = Math.round(num * 100);
  const intStr = String(Math.floor(totalFen / 100));
  const fenRem = totalFen % 100;
  const jiao = Math.floor(fenRem / 10);
  const fen = fenRem % 10;
  let res = '';

  if (Number(intStr) === 0) {
    res = '零元';
  } else {
    const groups = [];
    for (let i = intStr.length; i > 0; i -= 4) {
      groups.unshift(intStr.slice(Math.max(0, i - 4), i));
    }
    let crossGroupZero = false;
    for (let g = 0; g < groups.length; g++) {
      const grp = groups[g];
      const bigIdx = groups.length - 1 - g;
      if (Number(grp) === 0) {
        if (res !== '') crossGroupZero = true;
        continue;
      }
      let grpStr = '';
      let zeroPending = crossGroupZero;
      crossGroupZero = false;
      for (let j = 0; j < grp.length; j++) {
        const d = Number(grp[j]);
        const pos = grp.length - 1 - j;
        if (d === 0) {
          if (res !== '' || grpStr !== '') zeroPending = true;
        } else {
          if (zeroPending) grpStr += '零';
          grpStr += digits[d] + units[pos];
          zeroPending = false;
        }
      }
      res += grpStr + bigUnits[bigIdx];
    }
    res += '元';
  }

  if (jiao === 0 && fen === 0) {
    res += '整';
  } else {
    if (jiao > 0) res += digits[jiao] + '角';
    else if (Number(intStr) > 0) res += '零';
    if (fen > 0) res += digits[fen] + '分';
  }
  return res;
}

// 房贷计算 (principalWan: 万元, annualRatePct: %, years: 年)
function calcMortgage(principalWan, annualRatePct, years) {
  const P = Number(principalWan) * 10000;
  const yr = Number(years);
  const rate = Number(annualRatePct);
  const n = Math.round(yr * 12);
  const r = rate / 100 / 12;
  if (!(P > 0 && P <= 1e11 && n > 0 && yr <= 100 && rate >= 0 && rate <= 100 && isFinite(r))) return null;

  // 等额本息
  let eqInstMonthly = 0, eqInstTotal = 0;
  if (r === 0) {
    eqInstMonthly = P / n;
    eqInstTotal = P;
  } else {
    const f = Math.pow(1 + r, n);
    eqInstMonthly = (P * r * f) / (f - 1);
    eqInstTotal = eqInstMonthly * n;
  }

  // 等额本金
  const principalPerMonth = P / n;
  const firstMonth = principalPerMonth + P * r;
  const lastMonth = principalPerMonth + principalPerMonth * r;
  const monthlyDrop = principalPerMonth * r;
  const eqPrinInterest = ((P * r + principalPerMonth * r) / 2) * n;

  return {
    principalYuan: Math.round(P),
    months: n,
    equalInstallment: {
      monthly: eqInstMonthly.toFixed(2),
      totalInterest: (eqInstTotal - P).toFixed(2),
      totalRepay: eqInstTotal.toFixed(2)
    },
    equalPrincipal: {
      firstMonth: firstMonth.toFixed(2),
      lastMonth: lastMonth.toFixed(2),
      monthlyDrop: monthlyDrop.toFixed(2),
      totalInterest: eqPrinInterest.toFixed(2),
      totalRepay: (P + eqPrinInterest).toFixed(2)
    }
  };
}

// 文件头魔数识别
function detectFileMagic(u8, filename) {
  const b = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
  const hex = (n) => Array.from(b.subarray(0, n), (x) => x.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  const h8 = hex(8);
  const rules = [
    { prefix: '89 50 4E 47 0D 0A 1A 0A', type: 'PNG 图片', mime: 'image/png' },
    { prefix: 'FF D8 FF', type: 'JPEG 图片', mime: 'image/jpeg' },
    { prefix: '47 49 46 38', type: 'GIF 动图', mime: 'image/gif' },
    { prefix: '25 50 44 46', type: 'PDF 文档', mime: 'application/pdf' },
    { prefix: '50 4B 03 04', type: 'ZIP / Office文档 (DOCX/XLSX/PPTX)', mime: 'application/zip' },
    { prefix: '52 61 72 21', type: 'RAR 压缩包', mime: 'application/vnd.rar' },
    { prefix: '37 7A BC AF', type: '7Z 压缩包', mime: 'application/x-7z-compressed' },
    { prefix: '49 44 33', type: 'MP3 音频 (ID3)', mime: 'audio/mpeg' },
    { prefix: '52 49 46 46', type: 'RIFF 容器 (WAV / WEBP / AVI)', mime: 'application/octet-stream' },
    { prefix: '1F 8B 08', type: 'GZIP 压缩文件', mime: 'application/gzip' },
    { prefix: '7F 45 4C 46', type: 'ELF 可执行文件', mime: 'application/x-elf' },
    { prefix: '4D 5A', type: 'Windows PE / EXE / DLL', mime: 'application/x-msdownload' }
  ];
  for (let i = 0; i < rules.length; i++) {
    if (h8.startsWith(rules[i].prefix)) {
      return { ...rules[i], magicHex: hex(12) };
    }
  }
  // ftyp MP4
  if (b.length >= 12 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
    return { type: 'MP4 / MOV 视频', mime: 'video/mp4', magicHex: hex(12) };
  }
  const ext = (filename || '').split('.').pop().toLowerCase();
  const textExts = ['txt', 'json', 'csv', 'md', 'js', 'ts', 'html', 'css', 'xml', 'yml', 'yaml', 'log'];
  return {
    type: textExts.indexOf(ext) !== -1 ? `纯文本 / ${ext.toUpperCase()} 文件` : '未知二进制文件',
    mime: textExts.indexOf(ext) !== -1 ? 'text/plain' : 'application/octet-stream',
    magicHex: hex(12)
  };
}

module.exports = {
  normalizeHex,
  hexToRgb,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
  rgbToHsv,
  wcagContrast,
  generatePalette,
  UNIT_GROUPS,
  convertUnitGroup,
  toRmbUpper,
  calcMortgage,
  detectFileMagic
};
