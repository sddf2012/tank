/**
 * HUD系统
 * 负责游戏中的实时信息显示，包括小地图、血条、状态等
 */
class HUDSystem {
    constructor(canvas, gameMap = null) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.gameMap = gameMap;
        
        // HUD配置
        this.config = {
            miniMap: {
                enabled: true,
                size: 150,
                position: { x: 20, y: 20 },
                scale: 0.1,
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                borderColor: '#ffffff',
                playerColor: '#00ff00',
                enemyColor: '#ff0000',
                powerUpColor: '#ffff00'
            },
            
            healthBar: {
                position: { x: 20, y: 200 },
                size: { width: 200, height: 20 },
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                borderColor: '#ffffff',
                fillColor: '#00ff00',
                warningColor: '#ff8800',
                dangerColor: '#ff0000'
            },
            
            statusPanel: {
                position: { x: 20, y: 250 },
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                textColor: '#ffffff',
                fontSize: 14,
                lineHeight: 18
            },
            
            crosshair: {
                enabled: true,
                color: '#ffffff',
                size: 20,
                thickness: 2
            },
            
            compass: {
                enabled: true,
                position: { x: 50, y: 50 },
                size: 40,
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                needleColor: '#ff0000'
            }
        };
        
        // 当前游戏状态
        this.gameState = {
            player: null,
            enemies: [],
            powerUps: [],
            camera: { x: 0, y: 0 },
            showDebug: false
        };
        
        // 动画效果
        this.animations = {
            healthFlash: 0,
            mapPulse: 0,
            compassRotation: 0
        };
        
        console.log('HUDSystem initialized');
    }
    
    /**
     * 更新HUD系统
     * @param {number} deltaTime - 时间增量
     * @param {Object} gameState - 游戏状态
     */
    update(deltaTime, gameState) {
        // 更新游戏状态
        Object.assign(this.gameState, gameState);
        
        // 更新动画
        this.updateAnimations(deltaTime);
    }
    
    /**
     * 更新动画效果
     * @param {number} deltaTime - 时间增量
     */
    updateAnimations(deltaTime) {
        // 生命值闪烁动画
        if (this.gameState.player && this.gameState.player.health < this.gameState.player.maxHealth * 0.3) {
            this.animations.healthFlash += deltaTime * 4;
        } else {
            this.animations.healthFlash = 0;
        }
        
        // 小地图脉动动画
        this.animations.mapPulse += deltaTime * 2;
        
        // 指南针旋转
        this.animations.compassRotation += deltaTime * 0.5;
    }
    
    /**
     * 渲染HUD
     * @param {Object} camera - 摄像机信息
     */
    render(camera = null) {
        this.ctx.save();
        
        // 重置变换矩阵，确保HUD固定在屏幕上
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        
        // 渲染各个HUD组件
        if (this.config.miniMap.enabled) {
            this.renderMiniMap();
        }
        
        this.renderHealthBar();
        this.renderStatusPanel();
        
        if (this.config.crosshair.enabled) {
            this.renderCrosshair();
        }
        
        if (this.config.compass.enabled) {
            this.renderCompass();
        }
        
        // 调试信息
        if (this.gameState.showDebug) {
            this.renderDebugInfo();
        }
        
        this.ctx.restore();
    }
    
    /**
     * 渲染小地图
     */
    renderMiniMap() {
        const config = this.config.miniMap;
        const pos = config.position;
        const size = config.size;
        
        // 绘制背景
        this.ctx.fillStyle = config.backgroundColor;
        this.ctx.fillRect(pos.x, pos.y, size, size);
        
        // 绘制边框
        this.ctx.strokeStyle = config.borderColor;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(pos.x, pos.y, size, size);
        
        if (!this.gameMap) return;
        
        // 计算缩放比例
        const mapScale = size / Math.max(this.gameMap.totalWidth, this.gameMap.totalHeight);
        
        // 绘制地图元素
        this.renderMiniMapTerrain(pos, mapScale);
        this.renderMiniMapEntities(pos, mapScale);
        
        // 绘制边界框
        this.ctx.strokeStyle = config.borderColor;
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(pos.x + 1, pos.y + 1, size - 2, size - 2);
    }
    
    /**
     * 渲染小地图地形
     * @param {Object} pos - 地图位置
     * @param {number} scale - 缩放比例
     */
    renderMiniMapTerrain(pos, scale) {
        if (!this.gameMap || !this.gameMap.grid) return;
        
        const cellSize = this.gameMap.cellSize * scale;
        
        for (let y = 0; y < this.gameMap.height; y++) {
            for (let x = 0; x < this.gameMap.width; x++) {
                const terrainType = this.gameMap.grid[y][x];
                
                let color = null;
                switch (terrainType) {
                    case 1: // 砖墙
                        color = '#8B4513';
                        break;
                    case 2: // 钢墙
                        color = '#708090';
                        break;
                    case 3: // 草地
                        color = '#228B22';
                        break;
                    case 4: // 水域
                        color = '#4169E1';
                        break;
                    case 5: // 基地
                        color = '#FFD700';
                        break;
                }
                
                if (color) {
                    this.ctx.fillStyle = color;
                    this.ctx.fillRect(
                        pos.x + x * cellSize,
                        pos.y + y * cellSize,
                        cellSize,
                        cellSize
                    );
                }
            }
        }
    }
    
    /**
     * 渲染小地图实体
     * @param {Object} pos - 地图位置
     * @param {number} scale - 缩放比例
     */
    renderMiniMapEntities(pos, scale) {
        const mapSize = this.config.miniMap.size;
        
        // 绘制玩家
        if (this.gameState.player) {
            const playerX = pos.x + (this.gameState.player.position.x * scale);
            const playerY = pos.y + (this.gameState.player.position.y * scale);
            
            this.ctx.fillStyle = this.config.miniMap.playerColor;
            this.ctx.beginPath();
            this.ctx.arc(playerX, playerY, 3, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 绘制玩家方向指示
            const angle = this.gameState.player.rotation;
            const lineLength = 6;
            this.ctx.strokeStyle = this.config.miniMap.playerColor;
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(playerX, playerY);
            this.ctx.lineTo(
                playerX + Math.cos(angle) * lineLength,
                playerY + Math.sin(angle) * lineLength
            );
            this.ctx.stroke();
        }
        
        // 绘制敌人
        for (const enemy of this.gameState.enemies) {
            if (enemy.destroyed) continue;
            
            const enemyX = pos.x + (enemy.position.x * scale);
            const enemyY = pos.y + (enemy.position.y * scale);
            
            this.ctx.fillStyle = this.config.miniMap.enemyColor;
            this.ctx.beginPath();
            this.ctx.arc(enemyX, enemyY, 2, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // 绘制道具
        for (const powerUp of this.gameState.powerUps) {
            if (powerUp.destroyed || powerUp.collected) continue;
            
            const powerUpX = pos.x + (powerUp.position.x * scale);
            const powerUpY = pos.y + (powerUp.position.y * scale);
            
            // 道具闪烁效果
            const alpha = 0.5 + 0.5 * Math.sin(this.animations.mapPulse);
            this.ctx.globalAlpha = alpha;
            
            this.ctx.fillStyle = this.config.miniMap.powerUpColor;
            this.ctx.beginPath();
            this.ctx.arc(powerUpX, powerUpY, 2, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.globalAlpha = 1;
        }
    }
    
    /**
     * 渲染生命值条
     */
    renderHealthBar() {
        if (!this.gameState.player) return;
        
        const config = this.config.healthBar;
        const pos = config.position;
        const size = config.size;
        
        const healthPercent = this.gameState.player.health / this.gameState.player.maxHealth;
        
        // 背景
        this.ctx.fillStyle = config.backgroundColor;
        this.ctx.fillRect(pos.x, pos.y, size.width, size.height);
        
        // 生命值填充
        let fillColor = config.fillColor;
        if (healthPercent < 0.3) {
            fillColor = config.dangerColor;
            // 危险状态闪烁
            if (Math.sin(this.animations.healthFlash) > 0) {
                this.ctx.globalAlpha = 0.7;
            }
        } else if (healthPercent < 0.6) {
            fillColor = config.warningColor;
        }
        
        this.ctx.fillStyle = fillColor;
        this.ctx.fillRect(pos.x + 2, pos.y + 2, (size.width - 4) * healthPercent, size.height - 4);
        
        this.ctx.globalAlpha = 1;
        
        // 边框
        this.ctx.strokeStyle = config.borderColor;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(pos.x, pos.y, size.width, size.height);
        
        // 生命值文字
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(
            `${this.gameState.player.health}/${this.gameState.player.maxHealth}`,
            pos.x + size.width / 2,
            pos.y + size.height / 2 + 4
        );
    }
    
    /**
     * 渲染状态面板
     */
    renderStatusPanel() {
        if (!this.gameState.player) return;
        
        const config = this.config.statusPanel;
        const pos = config.position;
        
        const statusInfo = [
            `分数: ${this.gameState.score || 0}`,
            `等级: ${this.gameState.level || 1}`,
            `生命: ${this.gameState.lives || 0}`,
            `敌人: ${this.gameState.enemies.filter(e => !e.destroyed).length}`,
            `子弹: ${this.gameState.player.bullets?.length || 0}/${this.gameState.player.maxBullets || 3}`
        ];
        
        // 计算面板大小
        const panelWidth = 120;
        const panelHeight = statusInfo.length * config.lineHeight + 10;
        
        // 背景
        this.ctx.fillStyle = config.backgroundColor;
        this.ctx.fillRect(pos.x, pos.y, panelWidth, panelHeight);
        
        // 边框
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(pos.x, pos.y, panelWidth, panelHeight);
        
        // 文字信息
        this.ctx.fillStyle = config.textColor;
        this.ctx.font = `${config.fontSize}px Arial`;
        this.ctx.textAlign = 'left';
        
        for (let i = 0; i < statusInfo.length; i++) {
            this.ctx.fillText(
                statusInfo[i],
                pos.x + 5,
                pos.y + 15 + i * config.lineHeight
            );
        }
    }
    
    /**
     * 渲染准星
     */
    renderCrosshair() {
        const config = this.config.crosshair;
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const size = config.size;
        
        this.ctx.strokeStyle = config.color;
        this.ctx.lineWidth = config.thickness;
        this.ctx.lineCap = 'round';
        
        // 十字准星
        this.ctx.beginPath();
        // 水平线
        this.ctx.moveTo(centerX - size, centerY);
        this.ctx.lineTo(centerX - size/3, centerY);
        this.ctx.moveTo(centerX + size/3, centerY);
        this.ctx.lineTo(centerX + size, centerY);
        // 垂直线
        this.ctx.moveTo(centerX, centerY - size);
        this.ctx.lineTo(centerX, centerY - size/3);
        this.ctx.moveTo(centerX, centerY + size/3);
        this.ctx.lineTo(centerX, centerY + size);
        this.ctx.stroke();
        
        // 中心点
        this.ctx.fillStyle = config.color;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, 1, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    /**
     * 渲染指南针
     */
    renderCompass() {
        if (!this.gameState.player) return;
        
        const config = this.config.compass;
        const pos = config.position;
        const size = config.size;
        
        // 背景圆圈
        this.ctx.fillStyle = config.backgroundColor;
        this.ctx.beginPath();
        this.ctx.arc(pos.x, pos.y, size/2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 边框
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(pos.x, pos.y, size/2, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // 指针（指向北方）
        const playerRotation = this.gameState.player.rotation;
        const needleAngle = -playerRotation - Math.PI/2; // 北方为0度
        
        this.ctx.strokeStyle = config.needleColor;
        this.ctx.lineWidth = 3;
        this.ctx.lineCap = 'round';
        this.ctx.beginPath();
        this.ctx.moveTo(pos.x, pos.y);
        this.ctx.lineTo(
            pos.x + Math.cos(needleAngle) * (size/2 - 5),
            pos.y + Math.sin(needleAngle) * (size/2 - 5)
        );
        this.ctx.stroke();
        
        // 北方标记
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('N', pos.x, pos.y - size/2 + 15);
    }
    
    /**
     * 渲染调试信息
     */
    renderDebugInfo() {
        if (!this.gameState.player) return;
        
        const debugInfo = [
            `位置: (${Math.round(this.gameState.player.position.x)}, ${Math.round(this.gameState.player.position.y)})`,
            `旋转: ${(this.gameState.player.rotation * 180 / Math.PI).toFixed(1)}°`,
            `速度: ${Math.round(Math.sqrt(
                (this.gameState.player.velocity?.x || 0) ** 2 + 
                (this.gameState.player.velocity?.y || 0) ** 2
            ))}`,
            `状态: ${this.gameState.player.isMoving ? '移动' : '静止'}`,
            `AI状态: ${this.gameState.enemies.map(e => e.currentState || 'unknown').join(', ')}`
        ];
        
        // 背景
        const panelWidth = 300;
        const panelHeight = debugInfo.length * 18 + 10;
        const pos = { x: this.canvas.width - panelWidth - 20, y: 20 };
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(pos.x, pos.y, panelWidth, panelHeight);
        
        // 文字
        this.ctx.fillStyle = '#00ff00';
        this.ctx.font = '12px monospace';
        this.ctx.textAlign = 'left';
        
        for (let i = 0; i < debugInfo.length; i++) {
            this.ctx.fillText(
                debugInfo[i],
                pos.x + 5,
                pos.y + 15 + i * 18
            );
        }
    }
    
    /**
     * 设置HUD配置
     * @param {Object} newConfig - 新配置
     */
    setConfig(newConfig) {
        Object.assign(this.config, newConfig);
    }
    
    /**
     * 切换调试模式
     * @param {boolean} enabled - 是否启用
     */
    setDebugMode(enabled) {
        this.gameState.showDebug = enabled;
    }
    
    /**
     * 获取HUD状态
     * @returns {Object} HUD状态信息
     */
    getStatus() {
        return {
            config: this.config,
            gameState: this.gameState,
            animations: this.animations
        };
    }
}

export default HUDSystem;