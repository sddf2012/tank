import GameObject from './GameObject.js';

/**
 * 地形类
 * 实现各种类型的地形元素，包括可破坏和不可破坏的障碍物
 */
class Terrain extends GameObject {
    constructor(x, y, type = 'brick') {
        super(x, y);
        
        // 地形类型
        this.terrainType = type;
        
        // 地形属性配置
        this.terrainConfig = this.getTerrainConfig(type);
        
        // 设置地形属性
        this.destructible = this.terrainConfig.destructible;
        this.passable = this.terrainConfig.passable;
        this.blocksBullets = this.terrainConfig.blocksBullets;
        this.blocksVision = this.terrainConfig.blocksVision;
        
        // 生命值设置
        this.maxHealth = this.terrainConfig.health;
        this.health = this.maxHealth;
        
        // 碰撞体设置
        this.collider = {
            type: 'box',
            width: this.terrainConfig.size,
            height: this.terrainConfig.size,
            offsetX: 0,
            offsetY: 0
        };
        
        // 渲染属性
        this.color = this.terrainConfig.color;
        this.size = this.terrainConfig.size;
        
        // 破坏效果
        this.damageLevel = 0; // 0-完好, 1-轻微损坏, 2-重度损坏, 3-即将摧毁
        this.maxDamageLevel = 3;
        
        // 标签设置
        this.addTag('terrain');
        this.addTag(`terrain_${type}`);
        this.layer = 'terrain';
        
        // 特殊属性
        this.isBase = (type === 'base');
        this.regenerates = this.terrainConfig.regenerates || false;
        this.regenerationTime = this.terrainConfig.regenerationTime || 0;
        this.timeSinceDestruction = 0;
        
        console.log(`Terrain created: type=${type}, destructible=${this.destructible}`);
    }
    
    /**
     * 获取地形配置
     * @param {string} type - 地形类型
     * @returns {Object} 地形配置
     */
    getTerrainConfig(type) {
        const configs = {
            // 砖墙 - 可破坏
            brick: {
                destructible: true,
                passable: false,
                blocksBullets: true,
                blocksVision: true,
                health: 100,
                size: 20,
                color: '#8B4513',
                regenerates: false
            },
            
            // 钢墙 - 不可破坏
            steel: {
                destructible: false,
                passable: false,
                blocksBullets: true,
                blocksVision: true,
                health: 9999,
                size: 20,
                color: '#708090',
                regenerates: false
            },
            
            // 草地 - 可穿越，不阻挡子弹，但影响视野
            grass: {
                destructible: false,
                passable: true,
                blocksBullets: false,
                blocksVision: true,
                health: 9999,
                size: 20,
                color: '#228B22',
                regenerates: false
            },
            
            // 水域 - 不可穿越，不可破坏
            water: {
                destructible: false,
                passable: false,
                blocksBullets: true,
                blocksVision: false,
                health: 9999,
                size: 20,
                color: '#4169E1',
                regenerates: false
            },
            
            // 基地 - 可破坏，游戏关键目标
            base: {
                destructible: true,
                passable: false,
                blocksBullets: true,
                blocksVision: true,
                health: 200,
                size: 40,
                color: '#FFD700',
                regenerates: false
            },
            
            // 可再生障碍物
            bush: {
                destructible: true,
                passable: true,
                blocksBullets: false,
                blocksVision: true,
                health: 50,
                size: 20,
                color: '#006400',
                regenerates: true,
                regenerationTime: 30000 // 30秒后再生
            }
        };
        
        return configs[type] || configs.brick;
    }
    
    /**
     * 更新地形状态
     * @param {number} deltaTime - 时间增量
     */
    onUpdate(deltaTime) {
        // 处理再生逻辑
        if (this.regenerates && this.destroyed) {
            this.timeSinceDestruction += deltaTime * 1000; // 转换为毫秒
            
            if (this.timeSinceDestruction >= this.regenerationTime) {
                this.regenerate();
            }
        }
        
        // 根据生命值更新损坏等级
        if (this.destructible && !this.destroyed) {
            const healthPercent = this.health / this.maxHealth;
            
            if (healthPercent > 0.75) {
                this.damageLevel = 0;
            } else if (healthPercent > 0.5) {
                this.damageLevel = 1;
            } else if (healthPercent > 0.25) {
                this.damageLevel = 2;
            } else {
                this.damageLevel = 3;
            }
        }
    }
    
    /**
     * 受到伤害（重写）
     * @param {number} damage - 伤害值
     * @param {GameObject} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        if (!this.destructible || this.destroyed) {
            return;
        }
        
        // 特殊伤害计算
        let actualDamage = damage;
        
        // 钢墙只能被爆炸弹摧毁
        if (this.terrainType === 'steel' && source && source.bulletType !== 'explosive') {
            actualDamage = 0;
        }
        
        if (actualDamage > 0) {
            super.takeDamage(actualDamage, source);
            
            // 创建破坏效果
            this.createDestructionEffect();
            
            // 如果是基地被摧毁，触发特殊事件
            if (this.isBase && this.destroyed) {
                this.dispatchEvent('baseDestroyed', { terrain: this, source });
            }
        }
    }
    
    /**
     * 创建破坏效果
     */
    createDestructionEffect() {
        // 触发粒子效果事件
        this.dispatchEvent('createEffect', {
            type: 'terrainDamage',
            position: this.position,
            damageLevel: this.damageLevel,
            terrainType: this.terrainType
        });
        
        // 如果完全摧毁，创建爆炸效果
        if (this.destroyed) {
            this.dispatchEvent('createEffect', {
                type: 'terrainDestruction',
                position: this.position,
                terrainType: this.terrainType,
                size: this.size
            });
        }
    }
    
    /**
     * 再生地形
     */
    regenerate() {
        this.destroyed = false;
        this.active = true;
        this.visible = true;
        this.health = this.maxHealth;
        this.damageLevel = 0;
        this.timeSinceDestruction = 0;
        
        // 触发再生效果
        this.dispatchEvent('createEffect', {
            type: 'terrainRegeneration',
            position: this.position,
            terrainType: this.terrainType
        });
        
        this.dispatchEvent('terrainRegenerated', { terrain: this });
        
        console.log(`Terrain regenerated at (${this.position.x}, ${this.position.y})`);
    }
    
    /**
     * 检查是否阻挡移动
     * @param {GameObject} entity - 尝试移动的实体
     * @returns {boolean} 是否阻挡
     */
    blocksMovement(entity) {
        if (this.destroyed || this.passable) {
            return false;
        }
        
        // 草地和灌木允许通过
        if (this.terrainType === 'grass' || this.terrainType === 'bush') {
            return false;
        }
        
        return true;
    }
    
    /**
     * 检查是否阻挡子弹
     * @param {GameObject} bullet - 子弹对象
     * @returns {boolean} 是否阻挡
     */
    blocksBullet(bullet) {
        if (this.destroyed || !this.blocksBullets) {
            return false;
        }
        
        return true;
    }
    
    /**
     * 检查是否阻挡视线
     * @param {GameObject} observer - 观察者
     * @returns {boolean} 是否阻挡视线
     */
    blocksLOS(observer) {
        if (this.destroyed || !this.blocksVision) {
            return false;
        }
        
        // 草地和灌木只是部分阻挡视线
        if (this.terrainType === 'grass' || this.terrainType === 'bush') {
            return Math.random() < 0.3; // 30%概率阻挡
        }
        
        return true;
    }
    
    /**
     * 渲染地形
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    onRender(ctx) {
        if (this.destroyed && !this.regenerates) {
            return;
        }
        
        // 根据地形类型选择渲染方式
        switch (this.terrainType) {
            case 'brick':
                this.renderBrick(ctx);
                break;
            case 'steel':
                this.renderSteel(ctx);
                break;
            case 'grass':
                this.renderGrass(ctx);
                break;
            case 'water':
                this.renderWater(ctx);
                break;
            case 'base':
                this.renderBase(ctx);
                break;
            case 'bush':
                this.renderBush(ctx);
                break;
            default:
                this.renderDefault(ctx);
                break;
        }
        
        // 绘制损坏效果
        if (this.destructible && this.damageLevel > 0) {
            this.renderDamage(ctx);
        }
    }
    
    /**
     * 渲染砖墙
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderBrick(ctx) {
        const size = this.size;
        const half = size / 2;
        
        // 主体
        ctx.fillStyle = this.color;
        ctx.fillRect(-half, -half, size, size);
        
        // 砖块纹理
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 1;
        
        // 绘制砖块线条
        for (let i = 0; i < 3; i++) {
            const y = -half + (size / 3) * i;
            ctx.beginPath();
            ctx.moveTo(-half, y);
            ctx.lineTo(half, y);
            ctx.stroke();
        }
        
        // 绘制垂直分割线
        ctx.beginPath();
        ctx.moveTo(0, -half);
        ctx.lineTo(0, -half + size/3);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, -half + size*2/3);
        ctx.lineTo(0, half);
        ctx.stroke();
    }
    
    /**
     * 渲染钢墙
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderSteel(ctx) {
        const size = this.size;
        const half = size / 2;
        
        // 主体
        ctx.fillStyle = this.color;
        ctx.fillRect(-half, -half, size, size);
        
        // 金属边框
        ctx.strokeStyle = '#C0C0C0';
        ctx.lineWidth = 2;
        ctx.strokeRect(-half, -half, size, size);
        
        // 金属质感
        ctx.fillStyle = '#A9A9A9';
        ctx.fillRect(-half + 2, -half + 2, size - 4, size - 4);
        
        // 螺丝钉
        ctx.fillStyle = '#696969';
        ctx.beginPath();
        ctx.arc(-half + 4, -half + 4, 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(half - 4, -half + 4, 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(-half + 4, half - 4, 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(half - 4, half - 4, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    
    /**
     * 渲染草地
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderGrass(ctx) {
        const size = this.size;
        const half = size / 2;
        
        // 基础绿色
        ctx.fillStyle = this.color;
        ctx.fillRect(-half, -half, size, size);
        
        // 草叶效果
        ctx.strokeStyle = '#32CD32';
        ctx.lineWidth = 1;
        
        for (let i = 0; i < 8; i++) {
            const x = -half + Math.random() * size;
            const y = -half + Math.random() * size;
            const length = 3 + Math.random() * 4;
            
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y - length);
            ctx.stroke();
        }
    }
    
    /**
     * 渲染水域
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderWater(ctx) {
        const size = this.size;
        const half = size / 2;
        
        // 基础蓝色
        ctx.fillStyle = this.color;
        ctx.fillRect(-half, -half, size, size);
        
        // 波纹效果
        const time = Date.now() * 0.005;
        ctx.strokeStyle = '#87CEEB';
        ctx.lineWidth = 1;
        
        for (let i = 0; i < 3; i++) {
            const y = -half + size * (i + 1) / 4 + Math.sin(time + i) * 2;
            
            ctx.beginPath();
            ctx.moveTo(-half, y);
            
            for (let x = -half; x <= half; x += 2) {
                const waveY = y + Math.sin((x + time * 50) * 0.1) * 1;
                ctx.lineTo(x, waveY);
            }
            
            ctx.stroke();
        }
    }
    
    /**
     * 渲染基地
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderBase(ctx) {
        const size = this.size;
        const half = size / 2;
        
        // 主体
        ctx.fillStyle = this.color;
        ctx.fillRect(-half, -half, size, size);
        
        // 基地标志 - 老鹰图案
        ctx.fillStyle = '#000000';
        ctx.font = `${size * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('🦅', 0, size * 0.2);
        
        // 边框
        ctx.strokeStyle = '#B8860B';
        ctx.lineWidth = 3;
        ctx.strokeRect(-half, -half, size, size);
    }
    
    /**
     * 渲染灌木
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderBush(ctx) {
        const size = this.size;
        const half = size / 2;
        
        // 再生中的透明效果
        if (this.destroyed) {
            ctx.globalAlpha = 0.3 + 0.7 * (this.timeSinceDestruction / this.regenerationTime);
        }
        
        // 基础绿色
        ctx.fillStyle = this.color;
        ctx.fillRect(-half, -half, size, size);
        
        // 叶子效果
        ctx.fillStyle = '#228B22';
        for (let i = 0; i < 6; i++) {
            const x = -half + Math.random() * size;
            const y = -half + Math.random() * size;
            const radius = 2 + Math.random() * 3;
            
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        if (this.destroyed) {
            ctx.globalAlpha = 1;
        }
    }
    
    /**
     * 渲染默认地形
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderDefault(ctx) {
        const size = this.size;
        const half = size / 2;
        
        ctx.fillStyle = this.color;
        ctx.fillRect(-half, -half, size, size);
        
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.strokeRect(-half, -half, size, size);
    }
    
    /**
     * 渲染损坏效果
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderDamage(ctx) {
        const size = this.size;
        const half = size / 2;
        
        // 根据损坏等级添加效果
        ctx.fillStyle = `rgba(0, 0, 0, ${this.damageLevel * 0.1})`;
        ctx.fillRect(-half, -half, size, size);
        
        // 裂纹效果
        if (this.damageLevel >= 2) {
            ctx.strokeStyle = '#8B0000';
            ctx.lineWidth = 1;
            
            ctx.beginPath();
            ctx.moveTo(-half, 0);
            ctx.lineTo(half, 0);
            ctx.stroke();
            
            if (this.damageLevel >= 3) {
                ctx.beginPath();
                ctx.moveTo(0, -half);
                ctx.lineTo(0, half);
                ctx.stroke();
            }
        }
    }
    
    /**
     * 获取地形信息
     * @returns {Object} 地形状态信息
     */
    getTerrainInfo() {
        return {
            type: this.terrainType,
            destructible: this.destructible,
            passable: this.passable,
            blocksBullets: this.blocksBullets,
            blocksVision: this.blocksVision,
            health: this.health,
            maxHealth: this.maxHealth,
            damageLevel: this.damageLevel,
            isBase: this.isBase,
            regenerates: this.regenerates,
            position: { ...this.position }
        };
    }
    
    /**
     * 创建特定类型的地形
     * @param {string} type - 地形类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {Terrain} 地形实例
     */
    static createTerrain(type, x, y) {
        return new Terrain(x, y, type);
    }
}

export default Terrain;