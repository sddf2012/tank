/**
 * 粒子类
 * 单个粒子的基础类，包含位置、速度、生命周期等属性
 */
class Particle {
    constructor(x, y, config = {}) {
        // 位置
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        
        // 速度
        this.vx = config.vx || 0;
        this.vy = config.vy || 0;
        
        // 加速度
        this.ax = config.ax || 0;
        this.ay = config.ay || 0;
        
        // 阻力
        this.friction = config.friction || 0.98;
        
        // 外观
        this.size = config.size || 2;
        this.startSize = this.size;
        this.endSize = config.endSize !== undefined ? config.endSize : this.size;
        this.color = config.color || '#ffffff';
        this.startColor = this.color;
        this.endColor = config.endColor || this.color;
        
        // 透明度
        this.alpha = config.alpha !== undefined ? config.alpha : 1;
        this.startAlpha = this.alpha;
        this.endAlpha = config.endAlpha !== undefined ? config.endAlpha : 0;
        
        // 生命周期
        this.life = config.life || 1.0; // 秒
        this.maxLife = this.life;
        this.age = 0;
        
        // 旋转
        this.rotation = config.rotation || 0;
        this.angularVelocity = config.angularVelocity || 0;
        
        // 重力
        this.gravity = config.gravity || 0;
        
        // 形状
        this.shape = config.shape || 'circle'; // circle, square, triangle, line
        
        // 纹理/精灵
        this.sprite = config.sprite || null;
        
        // 状态
        this.active = true;
        this.destroyed = false;
        
        // 混合模式
        this.blendMode = config.blendMode || 'normal'; // normal, add, multiply, screen
    }
    
    /**
     * 更新粒子
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        if (!this.active || this.destroyed) {
            return;
        }
        
        // 更新年龄
        this.age += deltaTime;
        
        // 检查生命周期
        if (this.age >= this.life) {
            this.destroy();
            return;
        }
        
        // 计算生命周期进度
        const lifeProgress = this.age / this.life;
        
        // 更新物理
        this.updatePhysics(deltaTime);
        
        // 更新外观
        this.updateAppearance(lifeProgress);
    }
    
    /**
     * 更新物理状态
     * @param {number} deltaTime - 时间增量
     */
    updatePhysics(deltaTime) {
        // 应用重力
        this.vy += this.gravity * deltaTime;
        
        // 应用加速度
        this.vx += this.ax * deltaTime;
        this.vy += this.ay * deltaTime;
        
        // 应用阻力
        this.vx *= this.friction;
        this.vy *= this.friction;
        
        // 更新位置
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        
        // 更新旋转
        this.rotation += this.angularVelocity * deltaTime;
    }
    
    /**
     * 更新外观
     * @param {number} progress - 生命周期进度 (0-1)
     */
    updateAppearance(progress) {
        // 插值大小
        this.size = this.lerp(this.startSize, this.endSize, progress);
        
        // 插值透明度
        this.alpha = this.lerp(this.startAlpha, this.endAlpha, progress);
        
        // 插值颜色（如果需要）
        if (this.startColor !== this.endColor) {
            this.color = this.lerpColor(this.startColor, this.endColor, progress);
        }
    }
    
    /**
     * 线性插值
     * @param {number} start - 起始值
     * @param {number} end - 结束值
     * @param {number} t - 插值参数 (0-1)
     * @returns {number} 插值结果
     */
    lerp(start, end, t) {
        return start + (end - start) * t;
    }
    
    /**
     * 颜色线性插值
     * @param {string} startColor - 起始颜色
     * @param {string} endColor - 结束颜色
     * @param {number} t - 插值参数 (0-1)
     * @returns {string} 插值后的颜色
     */
    lerpColor(startColor, endColor, t) {
        // 简化版本，只处理十六进制颜色
        if (startColor === endColor) {
            return startColor;
        }
        
        // 解析颜色
        const start = this.parseColor(startColor);
        const end = this.parseColor(endColor);
        
        if (!start || !end) {
            return startColor;
        }
        
        // 插值RGB
        const r = Math.round(this.lerp(start.r, end.r, t));
        const g = Math.round(this.lerp(start.g, end.g, t));
        const b = Math.round(this.lerp(start.b, end.b, t));
        
        return `rgb(${r}, ${g}, ${b})`;
    }
    
    /**
     * 解析颜色字符串
     * @param {string} color - 颜色字符串
     * @returns {Object|null} RGB对象
     */
    parseColor(color) {
        if (color.startsWith('#')) {
            const hex = color.substring(1);
            if (hex.length === 6) {
                return {
                    r: parseInt(hex.substr(0, 2), 16),
                    g: parseInt(hex.substr(2, 2), 16),
                    b: parseInt(hex.substr(4, 2), 16)
                };
            }
        }
        return null;
    }
    
    /**
     * 渲染粒子
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    render(ctx) {
        if (!this.active || this.destroyed || this.alpha <= 0) {
            return;
        }
        
        ctx.save();
        
        // 设置混合模式
        ctx.globalCompositeOperation = this.blendMode;
        
        // 设置透明度
        ctx.globalAlpha = this.alpha;
        
        // 移动到粒子位置
        ctx.translate(this.x, this.y);
        
        // 旋转
        if (this.rotation !== 0) {
            ctx.rotate(this.rotation);
        }
        
        // 绘制粒子
        if (this.sprite) {
            this.renderSprite(ctx);
        } else {
            this.renderShape(ctx);
        }
        
        ctx.restore();
    }
    
    /**
     * 渲染精灵
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderSprite(ctx) {
        if (this.sprite && this.sprite.complete) {
            const size = this.size;
            ctx.drawImage(
                this.sprite,
                -size / 2,
                -size / 2,
                size,
                size
            );
        }
    }
    
    /**
     * 渲染形状
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderShape(ctx) {
        ctx.fillStyle = this.color;
        
        switch (this.shape) {
            case 'circle':
                ctx.beginPath();
                ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
                ctx.fill();
                break;
                
            case 'square':
                ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
                break;
                
            case 'triangle':
                ctx.beginPath();
                ctx.moveTo(0, -this.size / 2);
                ctx.lineTo(-this.size / 2, this.size / 2);
                ctx.lineTo(this.size / 2, this.size / 2);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'line':
                ctx.strokeStyle = this.color;
                ctx.lineWidth = Math.max(1, this.size / 4);
                ctx.beginPath();
                ctx.moveTo(-this.size / 2, 0);
                ctx.lineTo(this.size / 2, 0);
                ctx.stroke();
                break;
                
            default:
                // 默认绘制圆形
                ctx.beginPath();
                ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
                ctx.fill();
                break;
        }
    }
    
    /**
     * 销毁粒子
     */
    destroy() {
        this.active = false;
        this.destroyed = true;
    }
    
    /**
     * 获取粒子状态
     * @returns {Object} 状态信息
     */
    getStatus() {
        return {
            position: { x: this.x, y: this.y },
            velocity: { x: this.vx, y: this.vy },
            size: this.size,
            alpha: this.alpha,
            age: this.age,
            life: this.life,
            active: this.active,
            destroyed: this.destroyed
        };
    }
    
    /**
     * 重置粒子到初始状态
     * @param {number} x - 新的X位置
     * @param {number} y - 新的Y位置
     * @param {Object} config - 新的配置
     */
    reset(x, y, config = {}) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        
        // 重置物理属性
        this.vx = config.vx || 0;
        this.vy = config.vy || 0;
        this.ax = config.ax || 0;
        this.ay = config.ay || 0;
        
        // 重置外观
        this.size = config.size || this.startSize;
        this.alpha = config.alpha !== undefined ? config.alpha : this.startAlpha;
        this.color = config.color || this.startColor;
        
        // 重置生命周期
        this.age = 0;
        this.life = config.life || this.maxLife;
        
        // 重置状态
        this.active = true;
        this.destroyed = false;
        this.rotation = config.rotation || 0;
        this.angularVelocity = config.angularVelocity || 0;
    }
}

export default Particle;