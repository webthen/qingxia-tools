/**
 * 轻匣微信小程序功能类与工具注册表
 * 仅保留在手机微信小程序中 100% 可用、无系统限制的高频实用工具
 */

const CATEGORIES = [
  { id: 'images', name: '图片', icon: '🖼️', color: '#FEF3C7', desc: '压缩改体积、拼长图/九宫格、证件水印裁剪、去定位隐私' },
  { id: 'utilities', name: '实用', icon: '🧰', color: '#E0F2FE', desc: '二维码生成扫码、单位换算、日期倒数、番茄钟抽签' },
  { id: 'business', name: '商务', icon: '💼', color: '#CCFBF1', desc: '人民币大写、房贷月供、利润复利、电子收据报价单' },
  { id: 'social', name: '文案', icon: '💬', color: '#FFEDD5', desc: '长文案空行排版、字数行数统计、标准配图尺寸裁剪' },
  { id: 'text', name: '文本', icon: '📝', color: '#DCFCE7', desc: '手机号身份证脱敏、字数统计、清理提取、文本对比' },
  { id: 'pdf', name: 'PDF', icon: '📄', color: '#FFE4E6', desc: '多图合成 PDF、长文本排版转多页 A4 PDF' },
  { id: 'security', name: '安全', icon: '🔐', color: '#E0E7FF', desc: '强密码与 PIN 生成器、私密文本口令加密解密' }
];

const TOOLS = [
  // 1. 图片
  {
    id: 'image-compress',
    category: 'images',
    name: '图片压缩与格式转换',
    shortDesc: '调质量、缩尺寸、JPG/PNG 转换，轻松过大小限制',
    icon: '🗜️',
    hot: true,
    route: '/pkg-visual/pages/image-compress/image-compress',
    keywords: '压缩 图片大小 体积 jpg png 转换 缩放 证件照'
  },
  {
    id: 'image-stitch',
    category: 'images',
    name: '长图拼接与九宫格',
    shortDesc: '聊天截图纵向长图、横向拼接或九宫格拼图',
    icon: '🧩',
    hot: true,
    route: '/pkg-visual/pages/image-stitch/image-stitch',
    keywords: '拼接 长图 拼图 九宫格 聊天截图 横向 纵向'
  },
  {
    id: 'image-editor',
    category: 'images',
    name: '图片水印 · 滤镜 · 旋转',
    shortDesc: '证件加防盗斜水印、旋转翻转、圆角、黑白复古滤镜',
    icon: '✨',
    hot: true,
    route: '/pkg-visual/pages/image-editor/image-editor',
    keywords: '水印 证件 滤镜 灰度 复古 旋转 翻转 圆角 编辑'
  },
  {
    id: 'image-inspect',
    category: 'images',
    name: '去照片定位隐私 & 取色',
    shortDesc: '一键重绘去除 EXIF/GPS 位置隐私，支持像素吸管取色',
    icon: '💉',
    route: '/pkg-visual/pages/image-inspect/image-inspect',
    keywords: 'exif 定位 隐私 清除 元数据 吸管 取色 分辨率'
  },

  // 2. 实用
  {
    id: 'qr-generator',
    category: 'utilities',
    name: '二维码生成 & 扫码识别',
    shortDesc: '生成网址、文本、Wi-Fi 连网、名片二维码，支持扫码',
    icon: '📱',
    hot: true,
    route: '/pkg-utility/pages/util-qrcode/util-qrcode',
    keywords: '二维码 扫码 wifi 名片 链接 生成 qrcode'
  },
  {
    id: 'unit-converter',
    category: 'utilities',
    name: '全能单位换算',
    shortDesc: '长度、重量(斤/千克)、面积(亩/㎡)、温度、体积、速度',
    icon: '📏',
    route: '/pkg-utility/pages/util-unit/util-unit',
    keywords: '单位 换算 长度 重量 斤 公斤 面积 亩 温度 体积'
  },
  {
    id: 'date-calculator',
    category: 'utilities',
    name: '日期间隔与世界时钟',
    shortDesc: '算天数/工作日、日期加减推算、全球主要城市时间',
    icon: '📅',
    route: '/pkg-utility/pages/util-datetime/util-datetime',
    params: { tab: 'date' },
    keywords: '日期 间隔 天数 工作日 倒数日 时区 世界时钟'
  },
  {
    id: 'focus-timer',
    category: 'utilities',
    name: '番茄钟与随机决定器',
    shortDesc: '专注倒计时、今天吃什么随机抽签、抛硬币',
    icon: '🍅',
    route: '/pkg-utility/pages/util-datetime/util-datetime',
    params: { tab: 'focus' },
    keywords: '番茄钟 倒计时 抽签 吃什么 随机数 抛硬币 决定器'
  },

  // 3. 商务
  {
    id: 'amount-in-words',
    category: 'business',
    name: '人民币大写金额转换',
    shortDesc: '报销、开票、支票专用数字一键转中文大写',
    icon: '💴',
    hot: true,
    route: '/pkg-utility/pages/biz-calc/biz-calc',
    params: { tab: 'rmb' },
    keywords: '人民币 大写 金额 支票 发票 报销 财务'
  },
  {
    id: 'mortgage-calculator',
    category: 'business',
    name: '房贷与月供计算器',
    shortDesc: '等额本息 / 等额本金月供、总利息一键对比',
    icon: '🏠',
    route: '/pkg-utility/pages/biz-calc/biz-calc',
    params: { tab: 'mortgage' },
    keywords: '房贷 贷款 月供 等额本息 等额本金 利息'
  },
  {
    id: 'profit-roi-calc',
    category: 'business',
    name: '利润率与复利计算',
    shortDesc: '毛利率、加价率、保本销量与复利收益计算',
    icon: '💰',
    route: '/pkg-utility/pages/biz-calc/biz-calc',
    params: { tab: 'profit' },
    keywords: '利润率 加价率 盈亏平衡 复利 roi 理财'
  },
  {
    id: 'invoice-generator',
    category: 'business',
    name: '个人收支 / 报价清单图',
    shortDesc: '填明细自动汇总大写金额，生成草稿清单图片保存',
    icon: '🧾',
    route: '/pkg-utility/pages/biz-invoice/biz-invoice',
    keywords: '清单 报价 报销 账单 备忘'
  },

  // 4. 文案与配图
  {
    id: 'caption-formatter',
    category: 'social',
    name: '长文案排版与字数检查',
    shortDesc: '保留段落空行、整理 #话题标签、实时预览字数与行数',
    icon: '✍️',
    hot: true,
    route: '/pkg-visual/pages/social-tools/social-tools',
    keywords: '文案 排版 长文 空行 话题 字数'
  },
  {
    id: 'social-crop',
    category: 'social',
    name: '配图标准比例裁剪',
    shortDesc: '一键裁出竖版 3:4、方形 1:1、横版 4:3、壁纸 9:16',
    icon: '✂️',
    route: '/pkg-visual/pages/image-editor/image-editor',
    params: { mode: 'crop' },
    keywords: '裁剪 尺寸 比例 竖版 方形 头像 壁纸 封面'
  },

  // 5. 文本
  {
    id: 'text-redactor',
    category: 'text',
    name: '隐私信息一键脱敏',
    shortDesc: '自动识别并打码手机号、身份证、邮箱、银行卡号',
    icon: '🕶️',
    hot: true,
    route: '/pkg-text/pages/text-cleaner/text-cleaner',
    params: { tab: 'redact' },
    keywords: '脱敏 打码 隐私 手机号 身份证 邮箱 银行卡'
  },
  {
    id: 'word-counter',
    category: 'text',
    name: '字数统计与阅读时间',
    shortDesc: '实时统计中文字数、英文词数、字符、段落与阅读时长',
    icon: '🔢',
    route: '/pkg-text/pages/text-counter/text-counter',
    params: { tab: 'counter' },
    keywords: '字数 统计 字符 阅读时间 作文 文案'
  },
  {
    id: 'text-cleaner',
    category: 'text',
    name: '文本清理与信息提取',
    shortDesc: '去空行、去重行、替换，一键提取混杂文本中的电话/网址',
    icon: '🧹',
    route: '/pkg-text/pages/text-cleaner/text-cleaner',
    params: { tab: 'clean' },
    keywords: '清理 去重 去空行 排序 提取 网址 邮箱 手机号 替换'
  },
  {
    id: 'text-diff',
    category: 'text',
    name: '两段文本差异对比',
    shortDesc: '逐行高亮对比新旧文案或合同条款的增删改动',
    icon: '⚖️',
    route: '/pkg-text/pages/text-diff/text-diff',
    keywords: '对比 差异 文本比较 合同 diff'
  },

  // 6. PDF
  {
    id: 'images-to-pdf',
    category: 'pdf',
    name: '多图合成 PDF',
    shortDesc: '拍照/相册选多图排序，纯本地一键合成标准 PDF',
    icon: '📑',
    hot: true,
    route: '/pkg-visual/pages/pdf-tools/pdf-tools',
    params: { tab: 'img2pdf' },
    keywords: '图片转pdf 合成 扫描件 发票 作业 合同 pdf'
  },
  {
    id: 'text-to-pdf',
    category: 'pdf',
    name: '文本转多页 PDF',
    shortDesc: '输入或粘贴长文，自动分页排版生成 A4 PDF',
    icon: '📃',
    route: '/pkg-visual/pages/pdf-tools/pdf-tools',
    params: { tab: 'txt2doc' },
    keywords: '文本转pdf 长文 排版 文档 pdf'
  },

  // 7. 安全
  {
    id: 'password-generator',
    category: 'security',
    name: '强密码与 PIN 生成器',
    shortDesc: '随机强密码、好记口令短语、数字 PIN 与强度自测',
    icon: '🔑',
    route: '/pkg-utility/pages/sec-password/sec-password',
    keywords: '密码 生成器 强度 口令 pin 随机密码'
  },
  {
    id: 'encrypt-text',
    category: 'security',
    name: '本地笔记口令锁 (加解密)',
    shortDesc: '用自定义口令在本地保护个人文本备忘，不上传服务器',
    icon: '🔒',
    route: '/pkg-utility/pages/sec-hash/sec-hash',
    keywords: '加密 解密 密文 隐私 文本 口令 备忘'
  }
];

function getCategoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || null;
}

function getToolById(id) {
  return TOOLS.find((t) => t.id === id) || null;
}

function getToolsByCategory(catId) {
  return TOOLS.filter((t) => t.category === catId);
}

function searchTools(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return TOOLS;
  const parts = q.split(/\s+/);
  return TOOLS.filter((t) => {
    const cat = getCategoryById(t.category);
    const hay = `${t.name} ${t.shortDesc} ${t.keywords} ${cat ? cat.name : ''}`.toLowerCase();
    return parts.every((p) => hay.indexOf(p) !== -1);
  });
}

function detectClipboardIntent(raw) {
  const text = String(raw || '').trim();
  if (!text || text.length > 50000) return null;

  if (/^https?:\/\/\S+$/i.test(text)) {
    return {
      toolId: 'qr-generator',
      label: '检测到剪贴板为网址链接',
      actionText: '生成二维码',
      preview: text.slice(0, 48) + (text.length > 48 ? '...' : '')
    };
  }
  if (/^\d{1,12}(\.\d{1,2})?$/.test(text) && Number(text) >= 1) {
    return {
      toolId: 'amount-in-words',
      label: '检测到数字金额 ' + text,
      actionText: '转人民币大写',
      preview: text
    };
  }
  if (text.startsWith('QX2:') || text.startsWith('QX1:')) {
    return {
      toolId: 'encrypt-text',
      label: '检测到轻匣加密文本',
      actionText: '去解密',
      preview: text.slice(0, 42) + '...'
    };
  }
  if (/1[3-9]\d{9}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\d{17}[\dXx]/.test(text)) {
    return {
      toolId: 'text-redactor',
      label: '检测到含手机号 / 身份证 / 邮箱',
      actionText: '一键脱敏打码',
      preview: text.slice(0, 44) + (text.length > 44 ? '...' : '')
    };
  }
  if (text.length >= 12) {
    return {
      toolId: 'word-counter',
      label: `检测到 ${text.length} 字文本`,
      actionText: '查字数 / 清理',
      preview: text.slice(0, 44) + (text.length > 44 ? '...' : '')
    };
  }
  return null;
}

module.exports = {
  CATEGORIES,
  TOOLS,
  getCategoryById,
  getToolById,
  getToolsByCategory,
  searchTools,
  detectClipboardIntent
};
