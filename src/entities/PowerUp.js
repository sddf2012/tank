import GameObject from './GameObject.js';

// 道具类型枚举
const PowerUpType = {
    HEALTH: 'health',
    ARMOR: 'armor', 
    SPEED: 'speed',
    FIRE_RATE: 'fireRate',
    DAMAGE: 'damage',
    SHIELD: 'shield',
    MULTI_SHOT: 'multiShot',
    PIERCING: 'piercing',
    EXPLOSIVE: 'explosive'
};

/**
 * 道具类
 * 处理游戏中各种道具的生成、收集和效果
 */
class PowerUp extends GameObject {
    constructor(x, y, type = PowerUpType.HEALTH) {
        super(x, y);
        
        // 道具属性
        this.powerUpType = type;
        this.value = 0; // 道具数值
        this.duration = 0; // 持续时间（0为永久）
        this.collected = false;
        
        // 碰撞体设置
        this.collider = {
            type: 'circle',
            radius: 15,
            offsetX: 0,
            offsetY: 0
        };
        
        // 渲染属性
        this.size = 20;
        this.pulseSpeed = 3; // 脉动速度
        this.pulseTimer = 0;
        this.glowRadius = 30;
        
        // 生命周期
        this.lifeTime = 30; // 30秒后消失
        this.age = 0;
        this.blinkTime = 5; // 最后5秒闪烁
        
        // 设置标签
        this.addTag('powerup');
        this.layer = 'powerups';
        
        // 应用道具类型配置
        this.applyTypeConfig();
        
        console.log(`PowerUp created: ${type} at (${x}, ${y})`);
    }
    
    /**
     * 应用道具类型配置
     */
    applyTypeConfig() {
        const configs = {
            [PowerUpType.HEALTH]: {
                color: '#ff4444',
                icon: '❤️',
                value: 50,
                duration: 0,
                description: '恢复生命值'
            },
            [PowerUpType.ARMOR]: {
                color: '#888888', 
                icon: '🛡️',
                value: 25,
                duration: 15,
                description: '临时护甲'
            },
            [PowerUpType.SPEED]: {
                color: '#44ff44',
                icon: '💨',
                value: 1.5,
                duration: 10,
                description: '移动加速'
            },
            [PowerUpType.FIRE_RATE]: {
                color: '#ffff44',
                icon: '⚡',
                value: 0.5,
                duration: 8,
                description: '射击加速'
            },
            [PowerUpType.DAMAGE]: {
                color: '#ff8844',
                icon: '🔥',
                value: 2.0,
                duration: 12,
                description: '伤害加成'
            },
            [PowerUpType.SHIELD]: {
                color: '#4488ff',
                icon: '✨',
                value: 1,
                duration: 5,
                description: '无敌护盾'
            },
            [PowerUpType.MULTI_SHOT]: {
                color: '#ff44ff',
                icon: '💥',
                value: 3,
                duration: 10,
                description: '多重射击'
            },
            [PowerUpType.PIERCING]: {
                color: '#44ffff',
                icon: '🗡️',
                value: 1,
                duration: 15,
                description: '穿甲弹药'
            },
            [PowerUpType.EXPLOSIVE]: {
                color: '#ff6b35',
                icon: '💣',
                value: 1,
                duration: 8,
                description: '爆炸弹药'
            }
        };
        
        const config = configs[this.powerUpType];
        if (config) {
            Object.assign(this, config);
        }
    }
    
    /**
     * 更新道具状态
     * @param {number} deltaTime - 时间增量
     */
    onUpdate(deltaTime) {
        if (this.collected || this.destroyed) {
            return;
        }
        
        // 更新年龄
        this.age += deltaTime;
        
        // 检查生命周期
        if (this.age >= this.lifeTime) {
            this.destroy();
            return;
        }
        
        // 更新脉动效果
        this.pulseTimer += deltaTime * this.pulseSpeed;
        
        // 闪烁效果（生命周期快结束时）
        if (this.age >= this.lifeTime - this.blinkTime) {
            const blinkSpeed = 8;
            this.alpha = 0.3 + 0.7 * Math.abs(Math.sin(this.age * blinkSpeed));
        }
        
        // 缓慢旋转
        this.rotation += deltaTime * 0.5;
    }
    
    /**
     * 被玩家收集
     * @param {PlayerTank} collector - 收集者
     * @returns {boolean} 是否成功收集
     */
    collect(collector) {
        if (this.collected || this.destroyed) {
            return false;
        }
        
        if (!collector || collector.destroyed) {
            return false;
        }
        
        this.collected = true;
        
        // 应用道具效果
        this.applyEffect(collector);
        
        // 触发收集事件
        this.dispatchEvent('collected', {
            collector: collector,
            powerUpType: this.powerUpType,
            value: this.value,
            duration: this.duration
        });
        
        // 触发全局收集事件（用于粒子效果）
        const collectEvent = new CustomEvent('powerUpCollected', {
            detail: {
                position: { x: this.position.x, y: this.position.y },
                powerUpType: this.powerUpType,
                collector: collector,
                value: this.value,
                duration: this.duration
            }
        });
        document.dispatchEvent(collectEvent);
        
        // 创建收集特效
        this.createCollectionEffect();
        
        // 销毁道具
        this.destroy();
        
        console.log(`PowerUp collected: ${this.powerUpType} by ${collector.constructor.name}`);
        return true;
    }
    
    /**
     * 应用道具效果
     * @param {PlayerTank} target - 目标对象
     */
    applyEffect(target) {
        switch (this.powerUpType) {
            case PowerUpType.HEALTH:
                target.heal(this.value);
                break;
                
            case PowerUpType.ARMOR:
                target.applyPowerUp('armor', this.duration, { armor: this.value });
                break;
                
            case PowerUpType.SPEED:
                target.applyPowerUp('speedBoost', this.duration, { multiplier: this.value });
                break;
                
            case PowerUpType.FIRE_RATE:
                target.applyPowerUp('rapidFire', this.duration, { multiplier: this.value });
                break;
                
            case PowerUpType.DAMAGE:
                target.applyPowerUp('powerUp', this.duration, { multiplier: this.value });
                break;
                
            case PowerUpType.SHIELD:
                target.applyPowerUp('shield', this.duration, {});
                break;
                
            case PowerUpType.MULTI_SHOT:
                target.applyPowerUp('multiShot', this.duration, { shots: this.value });
                break;
                
            case PowerUpType.PIERCING:
                target.applyPowerUp('piercing', this.duration, {});
                break;
                
            case PowerUpType.EXPLOSIVE:
                target.applyPowerUp('explosive', this.duration, {});
                break;
        }
    }
    
    /**
     * 创建收集特效
     */
    createCollectionEffect() {
        this.dispatchEvent('createEffect', {
            type: 'powerUpCollection',
            position: { x: this.position.x, y: this.position.y },
            color: this.color,
            icon: this.icon
        });
    }
    
    /**
     * 渲染道具
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    onRender(ctx) {
        if (this.collected || this.destroyed) {
            return;
        }
        
        // 绘制发光效果
        this.renderGlow(ctx);
        
        // 绘制道具主体
        this.renderBody(ctx);
        
        // 绘制图标
        this.renderIcon(ctx);
    }
    
    /**
     * 渲染发光效果
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderGlow(ctx) {
        const pulseScale = 1 + 0.3 * Math.sin(this.pulseTimer);
        const glowRadius = this.glowRadius * pulseScale;
        
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
        gradient.addColorStop(0, this.color + '60');
        gradient.addColorStop(0.7, this.color + '20');
        gradient.addColorStop(1, this.color + '00');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
        ctx.fill();
    }
    
    /**
     * 渲染道具主体
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderBody(ctx) {
        const pulseScale = 1 + 0.2 * Math.sin(this.pulseTimer);
        const size = this.size * pulseScale;
        
        // 绘制外圈
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, size/2, 0, Math.PI * 2);
        ctx.stroke();
        
        // 绘制内部填充
        ctx.fillStyle = this.color + '40';
        ctx.beginPath();
        ctx.arc(0, 0, size/2 - 2, 0, Math.PI * 2);
        ctx.fill();
    }
    
    /**
     * 渲染图标
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderIcon(ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.icon, 0, 0);
    }
    
    /**
     * 获取道具信息
     * @returns {Object} 道具信息
     */
    getPowerUpInfo() {
        return {
            type: this.powerUpType,
            value: this.value,
            duration: this.duration,
            description: this.description,
            age: this.age,
            timeLeft: this.lifeTime - this.age,
            collected: this.collected
        };
    }
    
    /**
     * 创建随机道具
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Array} availableTypes - 可用的道具类型
     * @returns {PowerUp} 道具实例
     */
    static createRandomPowerUp(x, y, availableTypes = null) {
        const types = availableTypes || Object.values(PowerUpType);
        const randomType = types[Math.floor(Math.random() * types.length)];
        
        return new PowerUp(x, y, randomType);
    }
    
    /**
     * 创建特定类型的道具
     * @param {string} type - 道具类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {PowerUp} 道具实例
     */
    static createPowerUp(type, x, y) {
        return new PowerUp(x, y, type);
    }
}

// 导出道具类型枚举
PowerUp.Type = PowerUpType;

export default PowerUp;