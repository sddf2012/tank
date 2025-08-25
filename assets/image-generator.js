/**
 * 简单的图像资源生成器
 * 用于创建基础的占位图像，供游戏开发使用
 */

// 创建Canvas元素用于绘制图像
function createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

// 生成纯色矩形图像
function generateSolidColor(width, height, color) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    
    return canvas.toDataURL();
}

// 生成简单的坦克图像
function generateTankImage(width, height, color, isTurret = false) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // 坦克车身
    ctx.fillStyle = color;
    ctx.fillRect(2, 2, width - 4, height - 4);
    
    // 坦克履带
    ctx.fillStyle = '#333333';
    ctx.fillRect(0, 0, width, 4);
    ctx.fillRect(0, height - 4, width, 4);
    
    // 炮塔
    if (isTurret) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, width / 3, 0, Math.PI * 2);
        ctx.fill();
        
        // 炮管
        ctx.fillStyle = '#666666';
        ctx.fillRect(width / 2 - 1, 0, 2, height / 2);
    }
    
    // 边框
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, width, height);
    
    return canvas.toDataURL();
}

// 生成地形图像
function generateTerrainImage(width, height, type) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    switch (type) {
        case 'brick':
            // 砖墙纹理
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(0, 0, width, height);
            
            // 砖块分割线
            ctx.strokeStyle = '#654321';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(width / 2, 0);
            ctx.lineTo(width / 2, height);
            ctx.moveTo(0, height / 2);
            ctx.lineTo(width, height / 2);
            ctx.stroke();
            break;
            
        case 'steel':
            // 钢墙纹理
            ctx.fillStyle = '#C0C0C0';
            ctx.fillRect(0, 0, width, height);
            
            // 金属光泽效果
            ctx.fillStyle = '#E0E0E0';
            ctx.fillRect(2, 2, width - 4, height - 4);
            break;
            
        case 'grass':
            // 草地纹理
            ctx.fillStyle = '#228B22';
            ctx.fillRect(0, 0, width, height);
            
            // 草地细节
            ctx.fillStyle = '#32CD32';
            for (let i = 0; i < 10; i++) {
                const x = Math.random() * width;
                const y = Math.random() * height;
                ctx.fillRect(x, y, 2, 2);
            }
            break;
            
        case 'water':
            // 水域纹理
            ctx.fillStyle = '#4169E1';
            ctx.fillRect(0, 0, width, height);
            
            // 水波纹
            ctx.strokeStyle = '#87CEEB';
            ctx.lineWidth = 1;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(0, height / 4 * (i + 1));
                ctx.quadraticCurveTo(width / 2, height / 4 * (i + 1) - 2, width, height / 4 * (i + 1));
                ctx.stroke();
            }
            break;
            
        case 'bush':
            // 灌木纹理
            ctx.fillStyle = '#228B22';
            ctx.fillRect(0, 0, width, height);
            
            // 灌木叶子
            ctx.fillStyle = '#006400';
            for (let i = 0; i < 8; i++) {
                const x = Math.random() * (width - 4) + 2;
                const y = Math.random() * (height - 4) + 2;
                ctx.beginPath();
                ctx.arc(x, y, 2, 0, Math.PI * 2);
                ctx.fill();
            }
            break;
    }
    
    return canvas.toDataURL();
}

// 生成道具图像
function generatePowerUpImage(width, height, type) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // 背景圆形
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, width / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    
    // 根据类型绘制图标
    ctx.fillStyle = '#000000';
    ctx.font = `${Math.floor(height * 0.6)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const icons = {
        'health': '+',
        'armor': '◆',
        'speed': '»',
        'firerate': '≋',
        'damage': '▲',
        'shield': '○'
    };
    
    const icon = icons[type] || '?';
    ctx.fillText(icon, width / 2, height / 2);
    
    return canvas.toDataURL();
}

// 生成子弹图像
function generateBulletImage(width, height) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // 子弹形状
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // 子弹光泽
    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    ctx.ellipse(width / 3, height / 3, width / 6, height / 6, 0, 0, Math.PI * 2);
    ctx.fill();
    
    return canvas.toDataURL();
}

// 资源生成配置
const imageGeneration = {
    // 坦克图像
    tanks: {
        'player-tank.png': () => generateTankImage(32, 32, '#4CAF50', true),
        'enemy-tank-basic.png': () => generateTankImage(32, 32, '#F44336', true),
        'enemy-tank-heavy.png': () => generateTankImage(40, 40, '#9C27B0', true),
        'enemy-tank-fast.png': () => generateTankImage(28, 28, '#FF9800', true),
        'enemy-tank-sniper.png': () => generateTankImage(32, 32, '#2196F3', true)
    },
    
    // 地形图像
    terrain: {
        'brick-wall.png': () => generateTerrainImage(20, 20, 'brick'),
        'steel-wall.png': () => generateTerrainImage(20, 20, 'steel'),
        'grass.png': () => generateTerrainImage(20, 20, 'grass'),
        'water.png': () => generateTerrainImage(20, 20, 'water'),
        'bush.png': () => generateTerrainImage(20, 20, 'bush'),
        'base.png': () => generateSolidColor(40, 40, '#FFD700')
    },
    
    // 子弹图像
    projectiles: {
        'bullet.png': () => generateBulletImage(8, 8),
        'missile.png': () => generateBulletImage(12, 12)
    },
    
    // 道具图像
    powerups: {
        'powerup-health.png': () => generatePowerUpImage(16, 16, 'health'),
        'powerup-armor.png': () => generatePowerUpImage(16, 16, 'armor'),
        'powerup-speed.png': () => generatePowerUpImage(16, 16, 'speed'),
        'powerup-firerate.png': () => generatePowerUpImage(16, 16, 'firerate'),
        'powerup-damage.png': () => generatePowerUpImage(16, 16, 'damage'),
        'powerup-shield.png': () => generatePowerUpImage(16, 16, 'shield')
    },
    
    // UI图像
    ui: {
        'crosshair.png': () => {
            const canvas = createCanvas(24, 24);
            const ctx = canvas.getContext('2d');
            ctx.strokeStyle = '#FF0000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(12, 4);
            ctx.lineTo(12, 20);
            ctx.moveTo(4, 12);
            ctx.lineTo(20, 12);
            ctx.stroke();
            return canvas.toDataURL();
        }
    }
};

// 如果在浏览器环境中运行，提供下载功能
if (typeof window !== 'undefined') {
    window.generateGameAssets = function() {
        console.log('开始生成游戏资源...');
        
        for (const category in imageGeneration) {
            console.log(`生成 ${category} 类别图像...`);
            
            for (const filename in imageGeneration[category]) {
                const dataUrl = imageGeneration[category][filename]();
                
                // 创建下载链接
                const link = document.createElement('a');
                link.download = filename;
                link.href = dataUrl;
                link.style.display = 'none';
                
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                console.log(`生成并下载: ${filename}`);
            }
        }
        
        console.log('图像资源生成完成！');
    };
    
    console.log('图像生成器已加载。调用 generateGameAssets() 来生成并下载资源。');
}

export { imageGeneration, generateTankImage, generateTerrainImage, generatePowerUpImage };