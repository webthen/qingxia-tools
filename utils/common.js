/**
 * 通用工具函数：剪贴板、格式化、文件与相册保存
 */

function copyText(text, label) {
  const str = String(text === undefined || text === null ? '' : text);
  if (!str) {
    wx.showToast({ title: '内容为空', icon: 'none' });
    return;
  }
  wx.setClipboardData({
    data: str,
    success() {
      wx.showToast({ title: label || '已复制', icon: 'success' });
    }
  });
}

function pasteText(cb) {
  wx.getClipboardData({
    success(res) {
      if (typeof cb === 'function') cb(res.data || '');
    },
    fail() {
      wx.showToast({ title: '读取剪贴板失败', icon: 'none' });
    }
  });
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(2) + ' MB';
  return (n / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
}

function pad2(n) {
  return n < 10 ? '0' + n : String(n);
}

function formatDateTime(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '无效日期';
  return (
    d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
    ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds())
  );
}

function saveImageToAlbum(filePath) {
  if (!filePath) return;
  wx.saveImageToPhotosAlbum({
    filePath,
    success() {
      wx.showToast({ title: '已保存到相册', icon: 'success' });
    },
    fail(err) {
      if (err && err.errMsg && err.errMsg.indexOf('auth deny') !== -1) {
        wx.showModal({
          title: '需要相册权限',
          content: '请在右上角设置中开启“添加到相册”权限后重试。',
          confirmText: '去设置',
          success(res) {
            if (res.confirm) wx.openSetting();
          }
        });
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }
  });
}

function writeTempFileAndOpen(filename, data) {
  const fs = wx.getFileSystemManager();
  const path = `${wx.env.USER_DATA_PATH}/${filename}`;
  try {
    fs.writeFileSync(path, data);
    return path;
  } catch (e) {
    return '';
  }
}

module.exports = {
  copyText,
  pasteText,
  formatBytes,
  pad2,
  formatDateTime,
  saveImageToAlbum,
  writeTempFileAndOpen
};
