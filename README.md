# 坦克世界小游戏

一款经典的2D坦克对战小游戏，使用HTML5 Canvas和JavaScript开发。

## 游戏特性

- 🎮 玩家坦克控制（移动、旋转、射击）
- 🤖 智能AI敌方坦克系统
- 💥 可破坏地形和障碍物
- 🎁 道具收集系统
- 🏆 多关卡设计
- 💯 分数和生命值系统
- 🎵 音效和背景音乐

## 技术栈

- **前端**: HTML5 Canvas + JavaScript
- **音频**: Howler.js
- **构建工具**: Webpack
- **测试框架**: Jest

## 开发指南

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

游戏将在 http://localhost:3000 启动

### 构建生产版本

```bash
npm run build
```

### 运行测试

```bash
npm test
```

## 游戏控制

- **W/↑**: 向前移动
- **S/↓**: 向后移动  
- **A/←**: 左转
- **D/→**: 右转
- **空格**: 射击

## 项目结构

```
tank/
├── src/                    # 源代码目录
│   ├── engine/            # 游戏引擎核心
│   ├── entities/          # 游戏实体
│   ├── systems/           # 游戏系统
│   ├── ui/                # 用户界面
│   ├── assets/            # 游戏资源
│   └── tests/             # 测试文件
├── dist/                  # 构建输出目录
└── package.json           # 项目配置
```

## 许可证

MIT License