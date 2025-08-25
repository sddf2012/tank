import GameObject from './GameObject.js';
import Bullet from './Bullet.js';

/**
 * 坦克基类
 * 所有坦克类型的基础类，包含移动、旋转、射击等基本功能
 */
class Tank extends GameObject {
    constructor(x = 0, y = 0) {
        super(x, y);
        
        // 坦克基本属性
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.armor = 0; // 护甲值，减少伤害
        
        // 移动属性
        this.maxSpeed = 150; // 最大移动速度（像素/秒）
        this.acceleration = 300; // 加速度
        this.friction = 0.9; // 摩擦力
        this.turnSpeed = Math.PI; // 转向速度（弧度/秒）
        
        // 武器属性
        this.weaponDamage = 50;
        this.fireRate = 1.0; // 射击间隔（秒）
        this.lastFireTime = 0;
        this.bulletSpeed = 400;
        this.weaponRange = 800;
        
        // 坦克状态
        this.moveDirection = 0; // -1: 后退, 0: 停止, 1: 前进
        this.turnDirection = 0; // -1: 左转, 0: 不转, 1: 右转
        this.isMoving = false;
        this.isTurning = false;
        this.canFire = true;
        
        // 视野和检测
        this.sightRange = 300; // 视野范围
        this.detectionAngle = Math.PI / 3; // 检测角度（60度）
        
        // 碰撞体设置
        this.collider = {
            type: 'box',
            width: 32,
            height: 32,
            radius: 20,
            offsetX: 0,
            offsetY: 0
        };
        
        // 渲染属性
        this.color = '#4a90e2';
        this.size = 30;
        this.barrelLength = 25;
        this.barrelWidth = 8;
        
        // 道具效果
        this.powerUps = new Map();
        this.invulnerable = false;
        this.invulnerabilityTime = 0;
        
        // 坦克类型标签
        this.addTag('tank');
        this.layer = 'tanks';
        
        // 音效（将来会用到）
        this.sounds = {
            move: null,
            shoot: null,
            hit: null,
            destroy: null
        };
        
        // 子弹管理
        this.bullets = [];
        this.maxBullets = 3; // 最大同时存在的子弹数
        
        // 统计信息
        this.stats = {
            shotsFired: 0,
            shotsHit: 0,
            distanceTraveled: 0,
            timeAlive: 0,
            kills: 0
        };
    }
    
    /**
     * 更新坦克状态
     * @param {number} deltaTime - 时间增量
     */
    onUpdate(deltaTime) {
        // 更新统计信息
        this.stats.timeAlive += deltaTime;
        
        // 更新道具效果
        this.updatePowerUps(deltaTime);
        
        // 更新无敌状态
        if (this.invulnerable) {
            this.invulnerabilityTime -= deltaTime;
            if (this.invulnerabilityTime <= 0) {
                this.invulnerable = false;
                this.alpha = 1.0;
            } else {
                // 闪烁效果
                this.alpha = 0.5 + 0.5 * Math.sin(this.invulnerabilityTime * 20);
            }
        }
        
        // 处理移动
        this.updateMovement(deltaTime);
        
        // 处理旋转
        this.updateRotation(deltaTime);
        
        // 更新子弹
        this.updateBullets(deltaTime);
        
        // 记录移动距离
        const speed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.y * this.velocity.y);
        this.stats.distanceTraveled += speed * deltaTime;
    }
    
    /**
     * 更新移动
     * @param {number} deltaTime - 时间增量
     */
    updateMovement(deltaTime) {
        if (this.moveDirection !== 0 && !this.destroyed) {
            // 计算前进方向
            const forceX = Math.cos(this.rotation) * this.acceleration * this.moveDirection;
            const forceY = Math.sin(this.rotation) * this.acceleration * this.moveDirection;
            
            this.applyForce(forceX * deltaTime, forceY * deltaTime);
            
            // 限制最大速度
            const currentSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.y * this.velocity.y);
            if (currentSpeed > this.maxSpeed) {
                const scale = this.maxSpeed / currentSpeed;
                this.velocity.x *= scale;
                this.velocity.y *= scale;
            }
            
            this.isMoving = true;
        } else {
            this.isMoving = false;
        }
    }
    
    /**
     * 更新旋转
     * @param {number} deltaTime - 时间增量
     */
    updateRotation(deltaTime) {
        if (this.turnDirection !== 0 && !this.destroyed) {
            this.angularVelocity = this.turnSpeed * this.turnDirection;
            this.isTurning = true;
        } else {
            this.angularVelocity = 0;
            this.isTurning = false;
        }
    }
    
    /**
     * 更新道具效果
     * @param {number} deltaTime - 时间增量
     */
    updatePowerUps(deltaTime) {
        for (const [type, powerUp] of this.powerUps) {
            powerUp.duration -= deltaTime;
            
            if (powerUp.duration <= 0) {
                this.removePowerUp(type);
            }
        }
    }
    
    /**
     * 更新子弹
     * @param {number} deltaTime - 时间增量
     */
    updateBullets(deltaTime) {
        // 移除已销毁的子弹
        this.bullets = this.bullets.filter(bullet => !bullet.destroyed);
        
        // 更新子弹
        for (const bullet of this.bullets) {
            bullet.update(deltaTime);
        }
    }
    
    /**
     * 设置移动方向
     * @param {number} direction - 移动方向 (-1: 后退, 0: 停止, 1: 前进)
     */
    setMoveDirection(direction) {
        this.moveDirection = Math.max(-1, Math.min(1, direction));
    }
    
    /**
     * 设置转向方向
     * @param {number} direction - 转向方向 (-1: 左转, 0: 不转, 1: 右转)
     */
    setTurnDirection(direction) {
        this.turnDirection = Math.max(-1, Math.min(1, direction));
    }
    
    /**
     * 向前移动
     */
    moveForward() {
        this.setMoveDirection(1);
    }
    
    /**
     * 向后移动
     */
    moveBackward() {
        this.setMoveDirection(-1);
    }
    
    /**
     * 停止移动
     */
    stopMoving() {
        this.setMoveDirection(0);
    }
    
    /**
     * 左转
     */
    turnLeft() {
        this.setTurnDirection(-1);
    }
    
    /**
     * 右转
     */
    turnRight() {
        this.setTurnDirection(1);
    }
    
    /**
     * 停止转向
     */
    stopTurning() {
        this.setTurnDirection(0);
    }
    
    /**
     * 射击
     * @returns {Object|null} 创建的子弹对象，如果无法射击则返回null
     */
    shoot() {
        if (!this.canShoot()) {
            return null;
        }
        
        // 创建子弹
        const bullet = this.createBullet();
        if (bullet) {
            this.bullets.push(bullet);
            this.lastFireTime = Date.now();
            this.stats.shotsFired++;
            
            // 触发射击事件
            this.dispatchEvent('shoot', { bullet });
            
            return bullet;
        }
        
        return null;
    }
    
    /**
     * 检查是否可以射击
     * @returns {boolean} 是否可以射击
     */
    canShoot() {
        if (this.destroyed || !this.canFire) {
            return false;
        }
        
        // 检查射击冷却
        const currentTime = Date.now();
        const timeSinceLastShot = (currentTime - this.lastFireTime) / 1000;
        
        if (timeSinceLastShot < this.getActualFireRate()) {
            return false;
        }
        
        // 检查子弹数量限制
        if (this.bullets.length >= this.maxBullets) {
            return false;
        }
        
        return true;
    }
    
    /**
     * 获取实际射击间隔（考虑道具效果）
     * @returns {number} 射击间隔
     */
    getActualFireRate() {
        let fireRate = this.fireRate;
        
        // 无限弹药道具效果
        if (this.powerUps.has('rapidFire')) {
            fireRate *= 0.1; // 大幅减少射击间隔
        }
        
        return fireRate;
    }
    
    /**
     * 创建子弹
     * @returns {Bullet} 子弹对象
     */
    createBullet() {
        // 计算子弹发射位置（坦克前方）
        const bulletX = this.position.x + Math.cos(this.rotation) * (this.size / 2 + 10);
        const bulletY = this.position.y + Math.sin(this.rotation) * (this.size / 2 + 10);
        
        // 创建子弹配置
        const bulletConfig = {
            damage: this.getActualDamage(),
            speed: this.bulletSpeed,
            range: this.weaponRange,
            owner: this,
            team: this.hasTag('player') ? 'player' : 'enemy',
            color: this.hasTag('player') ? '#00ff00' : '#ff0000'
        };
        
        // 根据道具效果选择子弹类型
        let bulletType = 'normal';
        if (this.powerUps.has('piercing')) {
            bulletType = 'piercing';
        } else if (this.powerUps.has('explosive')) {
            bulletType = 'explosive';
        }
        
        const bullet = Bullet.createBullet(bulletType, bulletX, bulletY, this.rotation, bulletConfig);
        
        // 设置子弹事件监听
        bullet.addEventListener('hit', (data) => {
            // 统计命中
            if (this.stats) {
                this.stats.shotsHit++;
            }
            
            // 触发坦克的子弹命中事件
            this.dispatchEvent('bulletHit', data);
        });
        
        return bullet;
    }
    
    /**
     * 获取实际伤害（考虑道具效果）
     * @returns {number} 实际伤害值
     */
    getActualDamage() {
        let damage = this.weaponDamage;
        
        // 火力强化道具效果
        if (this.powerUps.has('powerUp')) {
            damage *= 2;
        }
        
        return damage;
    }
    
    /**
     * 获取实际移动速度（考虑道具效果）
     * @returns {number} 实际移动速度
     */
    getActualSpeed() {
        let speed = this.maxSpeed;
        
        // 加速道具效果
        if (this.powerUps.has('speedBoost')) {
            speed *= 1.5;
        }
        
        return speed;
    }
    
    /**
     * 应用道具效果
     * @param {string} type - 道具类型
     * @param {number} duration - 持续时间
     * @param {Object} effect - 效果参数
     */
    applyPowerUp(type, duration, effect = {}) {
        this.powerUps.set(type, {
            duration: duration,
            effect: effect,
            startTime: Date.now()
        });
        
        // 根据道具类型应用特殊效果
        switch (type) {
            case 'health':
                this.heal(effect.amount || 50);
                this.powerUps.delete(type); // 瞬间效果，立即移除
                break;
                
            case 'shield':
                this.invulnerable = true;
                this.invulnerabilityTime = duration;
                break;
                
            case 'speedBoost':
                this.maxSpeed = this.getActualSpeed();
                break;
                
            case 'powerUp':
                // 火力强化效果已在getActualDamage中处理
                break;
                
            case 'rapidFire':
                // 射击速度提升效果已在getActualFireRate中处理
                break;
        }
        
        // 触发道具应用事件
        this.dispatchEvent('powerUpApplied', { type, duration, effect });
    }
    
    /**
     * 移除道具效果
     * @param {string} type - 道具类型
     */
    removePowerUp(type) {
        if (!this.powerUps.has(type)) {
            return;
        }
        
        // 根据道具类型移除特殊效果
        switch (type) {
            case 'shield':
                this.invulnerable = false;
                this.invulnerabilityTime = 0;
                this.alpha = 1.0;
                break;
                
            case 'speedBoost':
                this.maxSpeed = 150; // 恢复默认速度
                break;
        }
        
        this.powerUps.delete(type);
        
        // 触发道具移除事件
        this.dispatchEvent('powerUpRemoved', { type });
    }
    
    /**
     * 受到伤害
     * @param {number} damage - 伤害值
     * @param {GameObject} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        if (this.destroyed || this.invulnerable) {
            return;
        }
        
        // 应用护甲减伤
        const actualDamage = Math.max(1, damage - this.armor);
        
        // 触发坦克损伤事件
        const damageEvent = new CustomEvent('tankDamage', {
            detail: {
                position: { x: this.position.x, y: this.position.y },
                damage: actualDamage,
                source: source,
                tank: this
            }
        });
        document.dispatchEvent(damageEvent);
        
        super.takeDamage(actualDamage, source);
        
        // 触发坦克特有的受伤效果
        if (!this.destroyed) {
            this.onTakeDamage(actualDamage, source);
        }
    }
    
    /**
     * 坦克受伤时的特殊处理
     * @param {number} damage - 实际伤害
     * @param {GameObject} source - 伤害来源
     */
    onTakeDamage(damage, source) {
        // 短暂的无敌时间
        this.invulnerable = true;
        this.invulnerabilityTime = 0.5;
        
        // 轻微的击退效果
        if (source && source.position) {
            const angle = this.angleTo(source) + Math.PI;
            const force = 50;
            this.applyForce(Math.cos(angle) * force, Math.sin(angle) * force);
        }
    }
    
    /**
     * 检测目标是否在视野内
     * @param {GameObject} target - 目标对象
     * @returns {boolean} 是否在视野内
     */
    canSeeTarget(target) {
        if (!target || target.destroyed || !target.active) {
            return false;
        }
        
        const distance = this.distanceTo(target);
        if (distance > this.sightRange) {
            return false;
        }
        
        // 检查角度
        const angleToTarget = this.angleTo(target);
        let angleDiff = Math.abs(angleToTarget - this.rotation);
        
        // 标准化角度差
        while (angleDiff > Math.PI) {
            angleDiff -= 2 * Math.PI;
        }
        angleDiff = Math.abs(angleDiff);
        
        return angleDiff <= this.detectionAngle / 2;
    }
    
    /**
     * 渲染坦克
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    onRender(ctx) {
        // 绘制坦克主体
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size/2, -this.size/2, this.size, this.size);
        
        // 绘制坦克边框
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(-this.size/2, -this.size/2, this.size, this.size);
        
        // 绘制炮管
        ctx.fillStyle = '#333333';
        ctx.fillRect(0, -this.barrelWidth/2, this.barrelLength, this.barrelWidth);
        
        // 绘制炮管边框
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, -this.barrelWidth/2, this.barrelLength, this.barrelWidth);
        
        // 绘制方向指示器
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.size/4, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // 渲染子弹
        for (const bullet of this.bullets) {
            if (bullet && typeof bullet.render === 'function') {
                bullet.render(ctx);
            }
        }
    }
    
    /**
     * 销毁坦克
     */
    destroy() {
        if (this.destroyed) {
            return;
        }
        
        // 触发坦克销毁事件
        const destroyEvent = new CustomEvent('tankDestroy', {
            detail: {
                position: { x: this.position.x, y: this.position.y },
                tank: this
            }
        });
        document.dispatchEvent(destroyEvent);
        
        // 销毁所有子弹
        for (const bullet of this.bullets) {
            if (bullet && typeof bullet.destroy === 'function') {
                bullet.destroy();
            }
        }
        this.bullets = [];
        
        // 清理道具效果
        this.powerUps.clear();
        
        super.destroy();
    }
    
    /**
     * 获取坦克状态信息
     * @returns {Object} 状态信息
     */
    getStatus() {
        return {
            health: this.health,
            maxHealth: this.maxHealth,
            position: { ...this.position },
            rotation: this.rotation,
            isMoving: this.isMoving,
            isTurning: this.isTurning,
            canFire: this.canShoot(),
            bulletCount: this.bullets.length,
            powerUps: Array.from(this.powerUps.keys()),
            invulnerable: this.invulnerable,
            stats: { ...this.stats }
        };
    }
}

export default Tank;