# Edge Tab Keeper

一个小巧的 Microsoft Edge 标签页集合保存插件。

## 功能

- 固定在 Edge 扩展程序栏，点击后展开小弹窗。
- 保存当前窗口的所有普通网页标签页。
- 支持多组标签页集合，关闭 Edge 后依旧保留。
- 从小弹窗快速恢复最近集合。
- 在完整管理页搜索、重命名、删除、导入和导出集合。
- 支持新窗口恢复，也支持追加到当前窗口。

## 本地安装

1. 打开 Edge：`edge://extensions/`
2. 打开右上角“开发者模式”
3. 点击“加载已解压的扩展程序”
4. 选择本项目文件夹
5. 把 `Edge Tab Keeper` 固定到扩展程序栏

## 开发

```bash
npm test
npm run check
```

## 技术

- Microsoft Edge Extension Manifest V3
- `chrome.tabs`
- `chrome.storage.local`
- 原生 JavaScript / HTML / CSS
