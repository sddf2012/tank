import GameObject from './GameObject.js';

/**
 * 子弹类
 * 处理子弹的移动、碰撞检测和生命周期管理
 */
class Bullet extends GameObject {
    constructor(x, y, rotation, config = {}) {
        super(x, y);
        
        // 子弹基本属性
        this.rotation = rotation;
        this.damage = config.damage || 50;
        this.speed = config.speed || 400;
        this.maxRange = config.range || 800;
        this.piercing = config.piercing || false; // 是否可以穿透
        this.explosive = config.explosive || false; // 是否是爆炸弹
        this.explosionRadius = config.explosionRadius || 50;
        
        // 子弹类型
        this.bulletType = config.type || 'normal'; // normal, piercing, explosive, laser
        
        // 发射者信息
        this.owner = config.owner || null;
        this.team = config.team || 'neutral';
        
        // 物理属性
        this.velocity = {
            x: Math.cos(rotation) * this.speed,
            y: Math.sin(rotation) * this.speed
        };
        
        // 碰撞体设置
        this.collider = {
            type: 'box',
            width: 8,
            height: 4,
            radius: 4,
            offsetX: 0,
            offsetY: 0
        };
        
        // 移动距离追踪
        this.distanceTraveled = 0;
        this.startPosition = { x, y };
        
        // 生命周期
        this.lifetime = config.lifetime || (this.maxRange / this.speed);
        this.age = 0;
        
        // 渲染属性
        this.color = config.color || '#ffff00';
        this.size = config.size || 8;
        this.trail = config.trail || false;
        this.trailLength = 5;
        this.trailPoints = [];
        
        // 特效属性
        this.glowing = config.glowing || false;
        this.glowColor = config.glowColor || '#ffffff';
        this.particles = [];
        
        // 命中目标列表（用于穿透弹）
        this.hitTargets = new Set();
        
        // 弹道修正（用于导引弹）
        this.homing = config.homing || false;
        this.homingTarget = config.homingTarget || null;
        this.homingStrength = config.homingStrength || 0.1;
        
        // 标签设置
        this.addTag('bullet');
        this.addTag(`team_${this.team}`);
        this.layer = 'projectiles';
        
        // 音效标识
        this.soundEffects = {
            fire: config.fireSound || 'bullet_fire',
            hit: config.hitSound || 'bullet_hit',
            explode: config.explodeSound || 'bullet_explode'
        };
        
        console.log(`Bullet created: type=${this.bulletType}, damage=${this.damage}, speed=${this.speed}`);
    }
    
    /**
     * 更新子弹状态
     * @param {number} deltaTime - 时间增量
     */
    onUpdate(deltaTime) {
        if (this.destroyed) {
            return;
        }
        
        this.age += deltaTime;
        
        // 检查生命周期
        if (this.age >= this.lifetime) {
            this.destroy();
            return;
        }
        
        // 更新轨迹追踪
        this.updateTrail();
        
        // 处理导引逻辑
        if (this.homing && this.homingTarget && !this.homingTarget.destroyed) {
            this.updateHoming(deltaTime);
        }
        
        // 计算移动距离
        const moveDistance = this.speed * deltaTime;
        this.distanceTraveled += moveDistance;
        
        // 检查射程
        if (this.distanceTraveled >= this.maxRange) {
            this.destroy();
            return;
        }
        
        // 更新粒子效果
        this.updateParticles(deltaTime);
        
        // 特殊子弹类型的更新
        this.updateSpecialBehavior(deltaTime);
    }
    
    /**
     * 更新轨迹追踪
     */
    updateTrail() {
        if (!this.trail) {
            return;
        }
        
        // 添加当前位置到轨迹
        this.trailPoints.unshift({ x: this.position.x, y: this.position.y });
        
        // 限制轨迹长度
        if (this.trailPoints.length > this.trailLength) {
            this.trailPoints.pop();
        }
    }
    
    /**
     * 更新导引逻辑
     * @param {number} deltaTime - 时间增量
     */
    updateHoming(deltaTime) {
        if (!this.homingTarget || this.homingTarget.destroyed) {
            return;
        }
        
        // 计算到目标的角度
        const targetAngle = this.angleTo(this.homingTarget);
        
        // 计算角度差
        let angleDiff = targetAngle - this.rotation;
        
        // 标准化角度差
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
        
        // 应用导引修正
        this.rotation += angleDiff * this.homingStrength * deltaTime;
        
        // 更新速度方向
        this.velocity.x = Math.cos(this.rotation) * this.speed;
        this.velocity.y = Math.sin(this.rotation) * this.speed;
    }
    
    /**
     * 更新粒子效果
     * @param {number} deltaTime - 时间增量
     */
    updateParticles(deltaTime) {
        // 更新现有粒子
        this.particles = this.particles.filter(particle => {
            particle.age += deltaTime;
            particle.x += particle.vx * deltaTime;
            particle.y += particle.vy * deltaTime;
            particle.alpha = Math.max(0, 1 - particle.age / particle.lifetime);
            
            return particle.age < particle.lifetime;
        });
        
        // 为某些子弹类型生成粒子
        if (this.bulletType === 'explosive' || this.glowing) {
            this.generateParticles();
        }
    }
    
    /**
     * 生成粒子效果
     */
    generateParticles() {
        if (Math.random() < 0.3) { // 30%概率生成粒子
            this.particles.push({
                x: this.position.x + (Math.random() - 0.5) * 4,
                y: this.position.y + (Math.random() - 0.5) * 4,
                vx: (Math.random() - 0.5) * 50,
                vy: (Math.random() - 0.5) * 50,
                age: 0,
                lifetime: 0.2 + Math.random() * 0.3,
                size: 2 + Math.random() * 3,
                color: this.glowColor,
                alpha: 1
            });
        }
    }
    
    /**
     * 更新特殊子弹行为
     * @param {number} deltaTime - 时间增量
     */
    updateSpecialBehavior(deltaTime) {
        switch (this.bulletType) {
            case 'laser':
                // 激光弹保持直线飞行，速度更快
                break;
                
            case 'bouncing':
                // 弹跳弹的边界检查将在碰撞系统中处理
                break;
                
            case 'cluster':
                // 集束弹在一定时间后分裂
                if (this.age > this.lifetime * 0.6 && !this.hasClusterExploded) {
                    this.createClusterBullets();
                    this.hasClusterExploded = true;
                }
                break;
        }
    }
    
    /**
     * 创建集束子弹
     */
    createClusterBullets() {
        const clusterCount = 5;
        const angleSpread = Math.PI / 4; // 45度扩散
        
        for (let i = 0; i < clusterCount; i++) {
            const angle = this.rotation + (i - clusterCount/2) * (angleSpread / clusterCount);
            
            // 这里需要通过事件系统通知游戏创建新子弹
            this.dispatchEvent('createClusterBullet', {
                x: this.position.x,
                y: this.position.y,
                angle: angle,
                damage: this.damage * 0.6,
                speed: this.speed * 0.8,
                owner: this.owner
            });
        }
    }
    
    /**
     * 检查是否可以伤害目标
     * @param {GameObject} target - 目标对象
     * @returns {boolean} 是否可以伤害
     */
    canDamage(target) {
        if (!target || target.destroyed || !target.active) {
            return false;
        }
        
        // 不能伤害发射者
        if (target === this.owner) {
            return false;
        }
        
        // 队伍检查
        if (target.hasTag && target.hasTag(`team_${this.team}`)) {
            return false;
        }
        
        // 穿透弹检查是否已经击中过该目标
        if (this.piercing && this.hitTargets.has(target.id)) {
            return false;
        }
        
        return true;
    }
    
    /**
     * 击中目标
     * @param {GameObject} target - 被击中的目标
     * @param {Object} hitPoint - 击中点坐标
     * @returns {boolean} 是否成功击中
     */
    hit(target, hitPoint = null) {
        if (!this.canDamage(target)) {
            return false;
        }
        
        const actualHitPoint = hitPoint || { x: this.position.x, y: this.position.y };
        
        // 记录击中目标（用于穿透弹）
        this.hitTargets.add(target.id);
        
        // 造成伤害
        if (typeof target.takeDamage === 'function') {
            target.takeDamage(this.damage, this);
        }
        
        // 通知发射者击中目标
        if (this.owner && typeof this.owner.onBulletHit === 'function') {
            this.owner.onBulletHit(this, target);
        }
        
        // 触发命中事件
        const hitEvent = new CustomEvent('bulletHit', {
            detail: {
                position: actualHitPoint,
                target: target,
                damage: this.damage,
                bullet: this
            }
        });
        document.dispatchEvent(hitEvent);
        
        // 触发击中事件
        this.dispatchEvent('hit', {
            target: target,
            damage: this.damage,
            position: actualHitPoint,
            bullet: this
        });
        
        // 创建击中特效
        this.createHitEffect(actualHitPoint);
        
        // 爆炸弹处理
        if (this.explosive) {
            this.explode(actualHitPoint);
        }
        
        // 非穿透弹击中后销毁
        if (!this.piercing) {
            this.destroy();
        }
        
        console.log(`Bullet hit target: ${target.constructor.name}, damage: ${this.damage}`);
        return true;
    }
    
    /**
     * 爆炸处理
     * @param {Object} explosionPoint - 爆炸点坐标
     */
    explode(explosionPoint) {
        // 触发爆炸事件
        this.dispatchEvent('explode', {
            position: explosionPoint,
            radius: this.explosionRadius,
            damage: this.damage,
            owner: this.owner
        });
        
        // 触发全局爆炸事件（用于粒子效果）
        const explosionEvent = new CustomEvent('explosion', {
            detail: {
                position: explosionPoint,
                radius: this.explosionRadius,
                damage: this.damage,
                owner: this.owner
            }
        });
        document.dispatchEvent(explosionEvent);
        
        // 创建爆炸特效
        this.createExplosionEffect(explosionPoint);
        
        console.log(`Bullet exploded at (${explosionPoint.x}, ${explosionPoint.y})`);
    }
    
    /**
     * 击中地形
     * @param {Object} terrain - 地形对象
     * @param {Object} hitPoint - 击中点
     */
    hitTerrain(terrain, hitPoint) {
        // 触发地形击中事件
        this.dispatchEvent('hitTerrain', {
            terrain: terrain,
            position: hitPoint,
            bullet: this
        });
        
        // 创建击中特效
        this.createHitEffect(hitPoint);
        
        // 爆炸弹可以破坏地形
        if (this.explosive && terrain.destructible) {
            this.explode(hitPoint);
        }
        
        // 弹跳弹的特殊处理
        if (this.bulletType === 'bouncing' && !terrain.destructible) {
            this.bounce(hitPoint, terrain);
            return;
        }
        
        // 一般情况下击中地形就销毁
        this.destroy();
    }
    
    /**
     * 弹跳处理
     * @param {Object} hitPoint - 击中点
     * @param {Object} surface - 撞击表面
     */
    bounce(hitPoint, surface) {
        // 简单的弹跳逻辑：反转速度的相应分量
        // 这里需要根据实际的表面法线来计算，暂时使用简化版本
        
        if (Math.abs(this.velocity.x) > Math.abs(this.velocity.y)) {
            this.velocity.x = -this.velocity.x; // 水平弹跳
        } else {
            this.velocity.y = -this.velocity.y; // 垂直弹跳
        }
        
        // 更新旋转角度
        this.rotation = Math.atan2(this.velocity.y, this.velocity.x);
        
        // 减少一些能量
        this.speed *= 0.8;
        this.velocity.x = Math.cos(this.rotation) * this.speed;
        this.velocity.y = Math.sin(this.rotation) * this.speed;
        
        // 触发弹跳事件
        this.dispatchEvent('bounce', {
            position: hitPoint,
            surface: surface
        });
        
        console.log('Bullet bounced');
    }
    
    /**
     * 创建击中特效
     * @param {Object} hitPoint - 击中点
     */
    createHitEffect(hitPoint) {
        // 通过事件系统请求创建特效
        this.dispatchEvent('createEffect', {
            type: 'hit',
            position: hitPoint,
            color: this.color,
            size: this.size
        });
    }
    
    /**
     * 创建爆炸特效
     * @param {Object} explosionPoint - 爆炸点
     */
    createExplosionEffect(explosionPoint) {
        // 通过事件系统请求创建爆炸特效
        this.dispatchEvent('createEffect', {
            type: 'explosion',
            position: explosionPoint,
            radius: this.explosionRadius,
            damage: this.damage
        });
    }
    
    /**
     * 渲染子弹
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    onRender(ctx) {
        // 绘制轨迹
        if (this.trail && this.trailPoints.length > 1) {
            this.renderTrail(ctx);
        }
        
        // 绘制发光效果
        if (this.glowing) {
            this.renderGlow(ctx);
        }
        
        // 绘制粒子效果
        this.renderParticles(ctx);
        
        // 绘制子弹主体
        this.renderBullet(ctx);
    }
    
    /**
     * 渲染轨迹
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderTrail(ctx) {
        ctx.save();
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        
        ctx.beginPath();
        for (let i = 0; i < this.trailPoints.length - 1; i++) {
            const point = this.trailPoints[i];
            const alpha = (this.trailPoints.length - i) / this.trailPoints.length;
            
            if (i === 0) {
                ctx.moveTo(point.x, point.y);
            } else {
                ctx.lineTo(point.x, point.y);
            }
            
            ctx.globalAlpha = alpha * 0.6;
        }
        ctx.stroke();
        
        ctx.restore();
    }
    
    /**
     * 渲染发光效果
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderGlow(ctx) {
        ctx.save();
        
        // 创建发光效果
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size * 2);
        gradient.addColorStop(0, this.glowColor + '80'); // 半透明
        gradient.addColorStop(1, this.glowColor + '00'); // 透明
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
    
    /**
     * 渲染粒子效果
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderParticles(ctx) {
        ctx.save();
        
        for (const particle of this.particles) {
            ctx.globalAlpha = particle.alpha;
            ctx.fillStyle = particle.color;
            
            ctx.beginPath();
            ctx.arc(particle.x - this.position.x, particle.y - this.position.y, 
                   particle.size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
    
    /**
     * 渲染子弹主体
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderBullet(ctx) {
        ctx.save();
        
        // 根据子弹类型选择不同的渲染方式
        switch (this.bulletType) {
            case 'laser':
                this.renderLaserBullet(ctx);
                break;
            case 'explosive':
                this.renderExplosiveBullet(ctx);
                break;
            case 'piercing':
                this.renderPiercingBullet(ctx);
                break;
            default:
                this.renderNormalBullet(ctx);
                break;
        }
        
        ctx.restore();
    }
    
    /**
     * 渲染普通子弹
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderNormalBullet(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size/2, -2, this.size, 4);
        
        // 子弹头部
        ctx.beginPath();
        ctx.arc(this.size/2, 0, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    
    /**
     * 渲染激光子弹
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderLaserBullet(ctx) {
        const gradient = ctx.createLinearGradient(-this.size/2, 0, this.size/2, 0);
        gradient.addColorStop(0, this.color + '00');
        gradient.addColorStop(0.5, this.color);
        gradient.addColorStop(1, this.color + '00');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(-this.size/2, -1, this.size, 2);
    }
    
    /**
     * 渲染爆炸弹
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderExplosiveBullet(ctx) {
        // 主体
        ctx.fillStyle = '#ff6b35';
        ctx.fillRect(-this.size/2, -3, this.size, 6);
        
        // 爆炸标识
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -1, 4, 2);
    }
    
    /**
     * 渲染穿甲弹
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderPiercingBullet(ctx) {
        // 主体
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size/2, -2, this.size, 4);
        
        // 穿甲头部
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(this.size/2, 0);
        ctx.lineTo(this.size/2 + 4, 0);
        ctx.lineTo(this.size/2 + 2, -1);
        ctx.lineTo(this.size/2 + 2, 1);
        ctx.closePath();
        ctx.fill();
    }
    
    /**
     * 获取子弹状态信息
     * @returns {Object} 状态信息
     */
    getStatus() {
        return {
            ...super.getStatus(),
            bulletType: this.bulletType,
            damage: this.damage,
            speed: this.speed,
            distanceTraveled: this.distanceTraveled,
            maxRange: this.maxRange,
            age: this.age,
            lifetime: this.lifetime,
            owner: this.owner?.constructor.name || 'Unknown',
            team: this.team,
            hitTargets: this.hitTargets.size
        };
    }
    
    /**
     * 创建特定类型的子弹
     * @param {string} type - 子弹类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} rotation - 旋转角度
     * @param {Object} config - 额外配置
     * @returns {Bullet} 子弹实例
     */
    static createBullet(type, x, y, rotation, config = {}) {
        const bulletConfigs = {
            normal: {
                damage: 50,
                speed: 400,
                range: 800,
                color: '#ffff00'
            },
            
            piercing: {
                damage: 75,
                speed: 500,
                range: 1000,
                piercing: true,
                color: '#00ffff'
            },
            
            explosive: {
                damage: 100,
                speed: 300,
                range: 600,
                explosive: true,
                explosionRadius: 80,
                color: '#ff6b35'
            },
            
            laser: {
                damage: 40,
                speed: 800,
                range: 1200,
                glowing: true,
                glowColor: '#ff0000',
                color: '#ff0000'
            },
            
            bouncing: {
                damage: 60,
                speed: 350,
                range: 1000,
                color: '#9b59b6'
            },
            
            cluster: {
                damage: 80,
                speed: 250,
                range: 400,
                color: '#e67e22'
            }
        };
        
        const bulletConfig = {
            ...bulletConfigs[type] || bulletConfigs.normal,
            ...config,
            type: type
        };
        
        return new Bullet(x, y, rotation, bulletConfig);
    }
}

export default Bullet;