/**
 * src/features/theme/
 * ├── components/
 * │   ├── ThemeSheet.tsx          # 主题设置抽屉
 * │   ├── ThemeMode.tsx           # 明暗模式选择
 * │   ├── ThemeColor.tsx          # 预设颜色选择
 * │   ├── ThemePreview.tsx        # 局部主题预览
 * │   └── ThemeColorPicker.tsx    # 自定义色板（后续）
 * │
 * ├── config/
 * │   ├── presets.ts              # 八种预设颜色
 * │   └── defaults.ts             # 默认主题配置
 * │
 * ├── utils/
 * │   ├── palette.ts              # 颜色计算
 * │   └── apply-theme.ts          # 应用主题到指定元素
 * │
 * ├── store/
 * │   └── theme.store.ts          # Zustand 状态管理
 * │
 * ├── ThemeProvider.tsx           # 主题初始化、系统主题监听
 * ├── types.ts                    # 类型定义
 * └── index.ts                    # 统一导出
 */
