/**
 * 文本、开发与数据类纯 JS 算法库
 */
const { utf8ToBytes, uuidV4 } = require('./crypto');

function analyzeText(text) {
  const s = String(text || '');
  const cjk = (s.match(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const enWords = (s.replace(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
  const totalChars = s.length;
  const noSpaceChars = s.replace(/\s/g, '').length;
  const lines = s === '' ? 0 : s.split(/\r?\n/).length;
  const paragraphs = s.trim() === '' ? 0 : s.trim().split(/\r?\n\s*\r?\n/).length;
  const bytes = utf8ToBytes(s).length;
  const wordCount = cjk + enWords;
  const readSec = Math.max(wordCount > 0 ? 1 : 0, Math.round((wordCount / 320) * 60));
  const speakSec = Math.max(wordCount > 0 ? 1 : 0, Math.round((wordCount / 180) * 60));
  const fmtSec = (sec) => (sec < 60 ? `${sec} 秒` : `${Math.floor(sec / 60)} 分 ${sec % 60} 秒`);

  return {
    cjk,
    enWords,
    wordCount,
    totalChars,
    noSpaceChars,
    lines,
    paragraphs,
    bytes,
    readTime: fmtSec(readSec),
    speakTime: fmtSec(speakSec)
  };
}

function splitWords(str) {
  return String(str || '')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim()
    .split(/[^A-Za-z0-9\u4e00-\u9fa5]+/)
    .filter(Boolean);
}

function convertCases(str) {
  const s = String(str || '');
  const words = splitWords(s);
  const lowerWords = words.map((w) => w.toLowerCase());
  const cap = (w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : '');

  return [
    { key: 'upper', label: '全大写 UPPER', value: s.toUpperCase() },
    { key: 'lower', label: '全小写 lower', value: s.toLowerCase() },
    { key: 'title', label: '单词首字母大写 Title', value: lowerWords.map(cap).join(' ') },
    { key: 'sentence', label: '句首大写 Sentence', value: s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : '' },
    {
      key: 'camel',
      label: '小驼峰 camelCase',
      value: lowerWords.map((w, i) => (i === 0 ? w : cap(w))).join('')
    },
    { key: 'pascal', label: '大驼峰 PascalCase', value: lowerWords.map(cap).join('') },
    { key: 'snake', label: '蛇形 snake_case', value: lowerWords.join('_') },
    { key: 'const', label: '常量 CONSTANT_CASE', value: lowerWords.join('_').toUpperCase() },
    { key: 'kebab', label: '短横线 kebab-case', value: lowerWords.join('-') },
    { key: 'slug', label: '网址 Slug', value: lowerWords.join('-').replace(/[^a-z0-9\u4e00-\u9fa5-]/g, '') }
  ];
}

function redactText(str, opts) {
  const o = opts || { phone: true, idcard: true, email: true, card: true, ip: true };
  let s = String(str || '');
  let count = 0;
  if (o.phone) {
    s = s.replace(/(^|[^\d])(1[3-9]\d)\d{4}(\d{4})(?!\d)/g, (_, p, a, b) => {
      count++;
      return `${p}${a}****${b}`;
    });
  }
  if (o.idcard) {
    s = s.replace(/(^|[^\d])(\d{4})\d{10}(\d{3}[\dXx])(?!\d)/g, (_, p, a, b) => {
      count++;
      return `${p}${a}**********${b}`;
    });
  }
  if (o.email) {
    s = s.replace(/([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, (_, a, b) => {
      count++;
      return `${a}***${b}`;
    });
  }
  if (o.card) {
    s = s.replace(/(^|[^\d])(\d{4})([\s-]?\d{4,11}[\s-]?)(\d{4})(?!\d)/g, (full, p, a, mid, b) => {
      const digitLen = (a + mid + b).replace(/\D/g, '').length;
      if (digitLen < 16 || digitLen > 19) return full;
      count++;
      return `${p}${a} **** **** ${b}`;
    });
  }
  if (o.ip) {
    s = s.replace(/\b(\d{1,3})\.(\d{1,3})\.\d{1,3}\.(\d{1,3})\b/g, (_, a, b, d) => {
      count++;
      return `${a}.${b}.*.*`;
    });
  }
  return { text: s, count };
}

function mapCodePoints(str, upperStart, lowerStart, digitStart) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c >= 65 && c <= 90 && upperStart) out += String.fromCodePoint(upperStart + c - 65);
    else if (c >= 97 && c <= 122 && lowerStart) out += String.fromCodePoint(lowerStart + c - 97);
    else if (c >= 48 && c <= 57 && digitStart) out += String.fromCodePoint(digitStart + c - 48);
    else out += str[i];
  }
  return out;
}

function toFancyText(str) {
  const s = String(str || '');
  const circle = (txt) => {
    let r = '';
    for (let i = 0; i < txt.length; i++) {
      const c = txt.charCodeAt(i);
      if (c >= 65 && c <= 90) r += String.fromCodePoint(0x24b6 + c - 65);
      else if (c >= 97 && c <= 122) r += String.fromCodePoint(0x24d0 + c - 97);
      else if (c >= 49 && c <= 57) r += String.fromCodePoint(0x2460 + c - 49);
      else if (c === 48) r += '⓪';
      else r += txt[i];
    }
    return r;
  };
  return [
    { label: '粗体 Bold', value: mapCodePoints(s, 0x1d400, 0x1d41a, 0x1d7ce) },
    { label: '斜体 Italic', value: mapCodePoints(s, 0x1d608, 0x1d622, 0) },
    { label: '粗斜体 Bold Italic', value: mapCodePoints(s, 0x1d468, 0x1d482, 0) },
    { label: '手写体 Script', value: mapCodePoints(s, 0x1d4d0, 0x1d4ea, 0) },
    { label: '等宽体 Monospace', value: mapCodePoints(s, 0x1d670, 0x1d68a, 0x1d7f6) },
    { label: '圆圈字 Circled', value: circle(s) },
    { label: '删除线 Strike', value: Array.from(s).map((ch) => (ch === '\n' ? ch : ch + '\u0336')).join('') },
    { label: '下划线 Underline', value: Array.from(s).map((ch) => (ch === '\n' ? ch : ch + '\u0332')).join('') }
  ];
}

// LCS 行级 Diff
function diffLines(oldStr, newStr) {
  const a = String(oldStr || '').split(/\r?\n/);
  const b = String(newStr || '').split(/\r?\n/);
  const m = a.length;
  const n = b.length;

  // 若过大防止内存溢出
  if (m * n > 200000) {
    const out = [];
    const max = Math.max(m, n);
    for (let i = 0; i < max; i++) {
      if (i < m && i < n && a[i] === b[i]) out.push({ type: 'same', text: a[i], oldNo: i + 1, newNo: i + 1 });
      else {
        if (i < m) out.push({ type: 'del', text: a[i], oldNo: i + 1, newNo: '' });
        if (i < n) out.push({ type: 'add', text: b[i], oldNo: '', newNo: i + 1 });
      }
    }
    return out;
  }

  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
    }
  }
  const res = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      res.push({ type: 'same', text: a[i], oldNo: i + 1, newNo: j + 1 });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      res.push({ type: 'del', text: a[i], oldNo: i + 1, newNo: '' });
      i++;
    } else {
      res.push({ type: 'add', text: b[j], oldNo: '', newNo: j + 1 });
      j++;
    }
  }
  while (i < m) { res.push({ type: 'del', text: a[i], oldNo: i + 1, newNo: '' }); i++; }
  while (j < n) { res.push({ type: 'add', text: b[j], oldNo: '', newNo: j + 1 }); j++; }
  return res;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function inlineMd(s) {
  let out = escapeHtml(s);
  out = out.replace(/`([^`]+)`/g, '<code style="background:#ece6d9;padding:2px 6px;border-radius:4px;font-family:monospace;">$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<span style="color:#4d6fff;text-decoration:underline;">$1</span>');
  return out;
}

function markdownToHtml(md) {
  const lines = String(md || '').split(/\r?\n/);
  const html = [];
  let inCode = false;
  let codeBuf = [];
  let inList = false;

  const closeList = () => {
    if (inList) { html.push('</ul>'); inList = false; }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line.trim())) {
      if (!inCode) {
        closeList();
        inCode = true;
        codeBuf = [];
      } else {
        html.push(`<pre style="background:#1e1e1e;color:#f8f8f2;padding:10px;border-radius:8px;overflow:auto;font-family:monospace;font-size:12px;"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }
    if (/^\s*$/.test(line)) {
      closeList();
      continue;
    }
    if (/^---+$|^\*\*\*+$/.test(line.trim())) {
      closeList();
      html.push('<hr style="border:none;border-top:2px solid #111;margin:10px 0;"/>');
      continue;
    }
    const hm = line.match(/^(#{1,4})\s+(.*)$/);
    if (hm) {
      closeList();
      const lvl = hm[1].length;
      const sz = [20, 17, 15, 14][lvl - 1];
      html.push(`<h${lvl} style="font-size:${sz}px;font-weight:800;margin:10px 0 6px;">${inlineMd(hm[2])}</h${lvl}>`);
      continue;
    }
    const bm = line.match(/^>\s?(.*)$/);
    if (bm) {
      closeList();
      html.push(`<blockquote style="border-left:4px solid #4d6fff;background:#efeadd;padding:6px 10px;margin:6px 0;">${inlineMd(bm[1])}</blockquote>`);
      continue;
    }
    const lm = line.match(/^\s*[-*+]\s+(.*)$/);
    if (lm) {
      if (!inList) { html.push('<ul style="padding-left:18px;margin:6px 0;">'); inList = true; }
      html.push(`<li style="margin:3px 0;">${inlineMd(lm[1])}</li>`);
      continue;
    }
    closeList();
    html.push(`<p style="margin:6px 0;line-height:1.6;">${inlineMd(line)}</p>`);
  }
  closeList();
  if (inCode) {
    html.push(`<pre style="background:#1e1e1e;color:#f8f8f2;padding:10px;border-radius:8px;"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
  }
  return html.join('\n');
}

// CSV 解析与序列化
function parseCsv(text, delimiter) {
  const delim = delimiter || ',';
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const s = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === delim) { row.push(field); field = ''; }
      else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

function csvToJson(csvText) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h, i) => (h.trim() || `col_${i + 1}`));
  return rows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      const v = r[idx] !== undefined ? r[idx] : '';
      if (v !== '' && !isNaN(Number(v)) && !/^0\d+/.test(v)) obj[h] = Number(v);
      else if (v === 'true') obj[h] = true;
      else if (v === 'false') obj[h] = false;
      else obj[h] = v;
    });
    return obj;
  });
}

function jsonToCsv(jsonInput) {
  const arr = typeof jsonInput === 'string' ? JSON.parse(jsonInput) : jsonInput;
  if (!Array.isArray(arr) || arr.length === 0) throw new Error('需要非空 JSON 对象数组');
  const keySet = new Set();
  arr.forEach((item) => {
    if (item && typeof item === 'object') Object.keys(item).forEach((k) => keySet.add(k));
  });
  const headers = Array.from(keySet);
  const esc = (v) => {
    const str = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [headers.map(esc).join(',')];
  arr.forEach((row) => {
    lines.push(headers.map((h) => esc(row ? row[h] : '')).join(','));
  });
  return lines.join('\n');
}

function jsonToYaml(val, indent) {
  const pad = '  '.repeat(indent || 0);
  if (val === null) return 'null';
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  if (typeof val === 'string') {
    return /[:#\n"']|^\s|\s$/.test(val) || val === '' ? JSON.stringify(val) : val;
  }
  if (Array.isArray(val)) {
    if (!val.length) return '[]';
    return val
      .map((item) => {
        if (item && typeof item === 'object') {
          const inner = jsonToYaml(item, (indent || 0) + 1).trimStart();
          return `${pad}- ${inner}`;
        }
        return `${pad}- ${jsonToYaml(item, 0)}`;
      })
      .join('\n');
  }
  const keys = Object.keys(val);
  if (!keys.length) return '{}';
  return keys
    .map((k) => {
      const v = val[k];
      if (v && typeof v === 'object' && (!Array.isArray(v) ? Object.keys(v).length > 0 : v.length > 0)) {
        return `${pad}${k}:\n${jsonToYaml(v, (indent || 0) + 1)}`;
      }
      return `${pad}${k}: ${jsonToYaml(v, 0)}`;
    })
    .join('\n');
}

// 模拟数据生成
const MOCK_SURNAMES = ['张', '王', '李', '赵', '陈', '刘', '杨', '黄', '周', '吴', '徐', '孙'];
const MOCK_NAMES = ['明', '敏', '杰', '婷', '宇', '浩', '欣', '悦', '晨', '子涵', '思琪', '泽宇'];
const MOCK_CITIES = ['北京', '上海', '深圳', '杭州', '成都', '广州', '南京', '苏州', '武汉', '西安'];
const MOCK_STATUS = ['pending', 'paid', 'shipped', 'completed'];

function generateMockRows(fields, count, format) {
  const n = Math.min(Math.max(Number(count) || 5, 1), 100);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const rows = [];
  for (let i = 0; i < n; i++) {
    const obj = {};
    if (fields.indexOf('id') !== -1) obj.id = i + 1;
    if (fields.indexOf('uuid') !== -1) obj.uuid = uuidV4();
    if (fields.indexOf('name') !== -1) obj.name = pick(MOCK_SURNAMES) + pick(MOCK_NAMES);
    if (fields.indexOf('phone') !== -1) obj.phone = '1' + pick(['38', '39', '58', '86', '88', '77']) + String(Math.floor(10000000 + Math.random() * 89999999));
    if (fields.indexOf('email') !== -1) obj.email = `user${i + 1}_${Math.floor(100 + Math.random() * 899)}@example.com`;
    if (fields.indexOf('city') !== -1) obj.city = pick(MOCK_CITIES);
    if (fields.indexOf('amount') !== -1) obj.amount = +(19 + Math.random() * 980).toFixed(2);
    if (fields.indexOf('status') !== -1) obj.status = pick(MOCK_STATUS);
    if (fields.indexOf('date') !== -1) {
      const d = new Date(Date.now() - Math.floor(Math.random() * 90) * 86400000);
      obj.date = d.toISOString().slice(0, 10);
    }
    rows.push(obj);
  }
  if (format === 'csv') return jsonToCsv(rows);
  if (format === 'sql') {
    const cols = Object.keys(rows[0] || {});
    return rows
      .map((r) => {
        const vals = cols.map((c) => (typeof r[c] === 'number' ? r[c] : `'${String(r[c]).replace(/'/g, "''")}'`));
        return `INSERT INTO mock_records (${cols.join(', ')}) VALUES (${vals.join(', ')});`;
      })
      .join('\n');
  }
  return JSON.stringify(rows, null, 2);
}

// 统计计算
function computeStats(rawText) {
  const nums = (String(rawText || '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter((n) => !isNaN(n));
  if (!nums.length) return null;
  const sorted = nums.slice().sort((a, b) => a - b);
  const count = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / count;
  const min = sorted[0];
  const max = sorted[count - 1];
  const median = count % 2 === 1 ? sorted[(count - 1) / 2] : (sorted[count / 2 - 1] + sorted[count / 2]) / 2;
  const variance = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / count;
  const stdDev = Math.sqrt(variance);
  const pct = (p) => {
    const idx = (count - 1) * p;
    const lo = Math.floor(idx), hi = Math.ceil(idx);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  };
  const freq = {};
  let maxFreq = 0;
  sorted.forEach((v) => { freq[v] = (freq[v] || 0) + 1; if (freq[v] > maxFreq) maxFreq = freq[v]; });
  const modes = maxFreq > 1 ? Object.keys(freq).filter((k) => freq[k] === maxFreq).join(', ') : '无重复众数';
  const r = (v) => Number(v.toFixed(4));
  return {
    count,
    sum: r(sum),
    mean: r(mean),
    median: r(median),
    modes,
    min: r(min),
    max: r(max),
    range: r(max - min),
    variance: r(variance),
    stdDev: r(stdDev),
    p25: r(pct(0.25)),
    p75: r(pct(0.75)),
    p90: r(pct(0.9)),
    p95: r(pct(0.95))
  };
}

module.exports = {
  analyzeText,
  convertCases,
  redactText,
  toFancyText,
  diffLines,
  markdownToHtml,
  parseCsv,
  csvToJson,
  jsonToCsv,
  jsonToYaml,
  generateMockRows,
  computeStats
};
