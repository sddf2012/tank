/**
 * 游戏对象基类
 * 所有游戏实体的基础类，提供基本的位置、旋转、生命周期管理
 */
class GameObject {
    constructor(x = 0, y = 0) {
        // 基本属性
        this.position = { x, y };
        this.rotation = 0; // 弧度制
        this.scale = { x: 1, y: 1 };
        
        // 物理属性
        this.velocity = { x: 0, y: 0 };
        this.acceleration = { x: 0, y: 0 };
        this.angularVelocity = 0;
        this.friction = 0.98;
        
        // 碰撞体
        this.collider = {
            type: 'box', // 'box', 'circle'
            width: 32,
            height: 32,
            radius: 16,
            offsetX: 0,
            offsetY: 0
        };
        
        // 状态
        this.active = true;
        this.visible = true;
        this.destroyed = false;
        this.health = 100;
        this.maxHealth = 100;
        
        // 渲染属性
        this.color = '#ffffff';
        this.alpha = 1.0;
        this.zIndex = 0;
        
        // 组件系统
        this.components = new Map();
        
        // 标签和层级
        this.tags = new Set();
        this.layer = 'default';
        
        // 生命周期时间
        this.createTime = Date.now();
        this.lastUpdateTime = this.createTime;
        
        // 事件系统
        this.eventListeners = new Map();
        
        // 唯一ID
        this.id = GameObject.generateId();
    }
    
    /**
     * 生成唯一ID
     * @returns {string} 唯一标识符
     */
    static generateId() {
        return 'obj_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
    }
    
    /**
     * 更新游戏对象
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        if (!this.active || this.destroyed) {
            return;
        }
        
        this.lastUpdateTime = Date.now();
        
        // 更新物理
        this.updatePhysics(deltaTime);
        
        // 更新组件
        this.updateComponents(deltaTime);
        
        // 子类重写的更新逻辑
        this.onUpdate(deltaTime);
    }
    
    /**
     * 更新物理状态
     * @param {number} deltaTime - 时间增量
     */
    updatePhysics(deltaTime) {
        // 检查 position 对象的有效性
        if (!this.position || typeof this.position !== 'object') {
            console.error('Invalid position object:', this.position, 'on', this.constructor.name);
            this.position = { x: 0, y: 0 };
        }
        
        if (typeof this.position.x !== 'number' || typeof this.position.y !== 'number') {
            console.error('Invalid position coordinates:', this.position, 'on', this.constructor.name);
            this.position = { x: 0, y: 0 };
        }
        
        // 检查 velocity 对象的有效性
        if (!this.velocity || typeof this.velocity !== 'object') {
            console.error('Invalid velocity object:', this.velocity, 'on', this.constructor.name);
            this.velocity = { x: 0, y: 0 };
        }
        
        // 检查 acceleration 对象的有效性
        if (!this.acceleration || typeof this.acceleration !== 'object') {
            console.error('Invalid acceleration object:', this.acceleration, 'on', this.constructor.name);
            this.acceleration = { x: 0, y: 0 };
        }
        
        // 更新速度
        this.velocity.x += this.acceleration.x * deltaTime;
        this.velocity.y += this.acceleration.y * deltaTime;
        
        // 应用摩擦力
        this.velocity.x *= this.friction;
        this.velocity.y *= this.friction;
        
        // 更新位置
        this.position.x += this.velocity.x * deltaTime;
        this.position.y += this.velocity.y * deltaTime;
        
        // 更新旋转
        this.rotation += this.angularVelocity * deltaTime;
        
        // 重置加速度
        this.acceleration.x = 0;
        this.acceleration.y = 0;
    }
    
    /**
     * 更新组件
     * @param {number} deltaTime - 时间增量
     */
    updateComponents(deltaTime) {
        for (const [name, component] of this.components) {
            if (component.active && typeof component.update === 'function') {
                component.update(deltaTime);
            }
        }
    }
    
    /**
     * 子类重写的更新方法
     * @param {number} deltaTime - 时间增量
     */
    onUpdate(deltaTime) {
        // 子类实现具体逻辑
    }
    
    /**
     * 渲染游戏对象
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    render(ctx) {
        if (!this.visible || this.destroyed) {
            return;
        }
        
        ctx.save();
        
        // 应用变换
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.rotation);
        ctx.scale(this.scale.x, this.scale.y);
        ctx.globalAlpha = this.alpha;
        
        // 渲染组件
        this.renderComponents(ctx);
        
        // 子类重写的渲染逻辑
        this.onRender(ctx);
        
        ctx.restore();
    }
    
    /**
     * 渲染组件
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderComponents(ctx) {
        for (const [name, component] of this.components) {
            if (component.visible && typeof component.render === 'function') {
                component.render(ctx);
            }
        }
    }
    
    /**
     * 子类重写的渲染方法
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    onRender(ctx) {
        // 默认绘制一个矩形
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.collider.width/2, -this.collider.height/2, 
                    this.collider.width, this.collider.height);
    }
    
    /**
     * 添加组件
     * @param {string} name - 组件名称
     * @param {Object} component - 组件对象
     */
    addComponent(name, component) {
        component.gameObject = this;
        this.components.set(name, component);
        
        if (typeof component.onAttach === 'function') {
            component.onAttach(this);
        }
    }
    
    /**
     * 获取组件
     * @param {string} name - 组件名称
     * @returns {Object|null} 组件对象
     */
    getComponent(name) {
        return this.components.get(name) || null;
    }
    
    /**
     * 移除组件
     * @param {string} name - 组件名称
     */
    removeComponent(name) {
        const component = this.components.get(name);
        if (component) {
            if (typeof component.onDetach === 'function') {
                component.onDetach(this);
            }
            this.components.delete(name);
        }
    }
    
    /**
     * 添加标签
     * @param {string} tag - 标签名称
     */
    addTag(tag) {
        this.tags.add(tag);
    }
    
    /**
     * 移除标签
     * @param {string} tag - 标签名称
     */
    removeTag(tag) {
        this.tags.delete(tag);
    }
    
    /**
     * 检查是否有标签
     * @param {string} tag - 标签名称
     * @returns {boolean} 是否包含标签
     */
    hasTag(tag) {
        return this.tags.has(tag);
    }
    
    /**
     * 获取边界盒
     * @returns {Object} 边界盒 {x, y, width, height}
     */
    getBounds() {
        if (this.collider.type === 'circle') {
            const radius = this.collider.radius * Math.max(this.scale.x, this.scale.y);
            return {
                x: this.position.x - radius,
                y: this.position.y - radius,
                width: radius * 2,
                height: radius * 2
            };
        } else {
            const width = this.collider.width * this.scale.x;
            const height = this.collider.height * this.scale.y;
            return {
                x: this.position.x - width / 2 + this.collider.offsetX,
                y: this.position.y - height / 2 + this.collider.offsetY,
                width: width,
                height: height
            };
        }
    }
    
    /**
     * 检查碰撞
     * @param {GameObject} other - 另一个游戏对象
     * @returns {boolean} 是否碰撞
     */
    checkCollision(other) {
        if (!this.active || !other.active || this.destroyed || other.destroyed) {
            return false;
        }
        
        const bounds1 = this.getBounds();
        const bounds2 = other.getBounds();
        
        return bounds1.x < bounds2.x + bounds2.width &&
               bounds1.x + bounds1.width > bounds2.x &&
               bounds1.y < bounds2.y + bounds2.height &&
               bounds1.y + bounds1.height > bounds2.y;
    }
    
    /**
     * 计算距离
     * @param {GameObject} other - 另一个游戏对象
     * @returns {number} 距离
     */
    distanceTo(other) {
        // 检查 other 参数的有效性
        if (!other) {
            console.warn('distanceTo called with undefined/null parameter on', this.constructor.name);
            return Infinity;
        }
        
        // 检查 other.position 的有效性
        if (!other.position || typeof other.position.x !== 'number' || typeof other.position.y !== 'number') {
            console.warn('distanceTo called with invalid position object:', other.position, 'on', this.constructor.name);
            return Infinity;
        }
        
        const dx = this.position.x - other.position.x;
        const dy = this.position.y - other.position.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    /**
     * 计算角度
     * @param {GameObject} other - 另一个游戏对象
     * @returns {number} 角度（弧度）
     */
    angleTo(other) {
        // 检查 other 参数的有效性
        if (!other) {
            console.warn('angleTo called with undefined/null parameter on', this.constructor.name);
            return 0;
        }
        
        // 检查 other.position 的有效性
        if (!other.position || typeof other.position.x !== 'number' || typeof other.position.y !== 'number') {
            console.warn('angleTo called with invalid position object:', other.position, 'on', this.constructor.name);
            return 0;
        }
        
        const dx = other.position.x - this.position.x;
        const dy = other.position.y - this.position.y;
        return Math.atan2(dy, dx);
    }
    
    /**
     * 移动到指定位置
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    moveTo(x, y) {
        this.position.x = x;
        this.position.y = y;
    }
    
    /**
     * 相对移动
     * @param {number} dx - X方向偏移
     * @param {number} dy - Y方向偏移
     */
    moveBy(dx, dy) {
        this.position.x += dx;
        this.position.y += dy;
    }
    
    /**
     * 旋转到指定角度
     * @param {number} angle - 角度（弧度）
     */
    rotateTo(angle) {
        this.rotation = angle;
    }
    
    /**
     * 相对旋转
     * @param {number} angle - 旋转角度（弧度）
     */
    rotateBy(angle) {
        this.rotation += angle;
    }
    
    /**
     * 应用力
     * @param {number} fx - X方向力
     * @param {number} fy - Y方向力
     */
    applyForce(fx, fy) {
        this.acceleration.x += fx;
        this.acceleration.y += fy;
    }
    
    /**
     * 设置速度
     * @param {number} vx - X方向速度
     * @param {number} vy - Y方向速度
     */
    setVelocity(vx, vy) {
        this.velocity.x = vx;
        this.velocity.y = vy;
    }
    
    /**
     * 受到伤害
     * @param {number} damage - 伤害值
     * @param {GameObject} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        if (this.destroyed) {
            return;
        }
        
        this.health -= damage;
        this.health = Math.max(0, this.health);
        
        // 触发受伤事件
        this.dispatchEvent('damage', { damage, source, health: this.health });
        
        // 检查是否死亡
        if (this.health <= 0) {
            this.destroy();
        }
    }
    
    /**
     * 治疗
     * @param {number} amount - 治疗量
     */
    heal(amount) {
        if (this.destroyed) {
            return;
        }
        
        this.health += amount;
        this.health = Math.min(this.maxHealth, this.health);
        
        // 触发治疗事件
        this.dispatchEvent('heal', { amount, health: this.health });
    }
    
    /**
     * 销毁对象
     */
    destroy() {
        if (this.destroyed) {
            return;
        }
        
        this.destroyed = true;
        this.active = false;
        this.visible = false;
        
        // 触发销毁事件
        this.dispatchEvent('destroy');
        
        // 清理组件
        for (const [name, component] of this.components) {
            if (typeof component.onDetach === 'function') {
                component.onDetach(this);
            }
        }
        this.components.clear();
        
        // 清理事件监听器
        this.eventListeners.clear();
    }
    
    /**
     * 添加事件监听器
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     */
    addEventListener(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(callback);
    }
    
    /**
     * 移除事件监听器
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     */
    removeEventListener(event, callback) {
        const listeners = this.eventListeners.get(event);
        if (listeners) {
            const index = listeners.indexOf(callback);
            if (index > -1) {
                listeners.splice(index, 1);
            }
        }
    }
    
    /**
     * 派发事件
     * @param {string} event - 事件名称
     * @param {Object} data - 事件数据
     */
    dispatchEvent(event, data = null) {
        const listeners = this.eventListeners.get(event);
        if (listeners) {
            for (const callback of listeners) {
                try {
                    callback(data, this);
                } catch (error) {
                    console.error(`Error in event listener for ${event}:`, error);
                }
            }
        }
    }
    
    /**
     * 克隆对象
     * @returns {GameObject} 克隆的对象
     */
    clone() {
        const cloned = new this.constructor(this.position.x, this.position.y);
        
        // 复制基本属性
        cloned.rotation = this.rotation;
        cloned.scale = { ...this.scale };
        cloned.velocity = { ...this.velocity };
        cloned.acceleration = { ...this.acceleration };
        cloned.angularVelocity = this.angularVelocity;
        cloned.friction = this.friction;
        cloned.collider = { ...this.collider };
        cloned.health = this.health;
        cloned.maxHealth = this.maxHealth;
        cloned.color = this.color;
        cloned.alpha = this.alpha;
        cloned.zIndex = this.zIndex;
        cloned.layer = this.layer;
        
        // 复制标签
        for (const tag of this.tags) {
            cloned.addTag(tag);
        }
        
        return cloned;
    }
    
    /**
     * 获取调试信息
     * @returns {Object} 调试信息
     */
    getDebugInfo() {
        return {
            id: this.id,
            position: this.position,
            rotation: this.rotation,
            velocity: this.velocity,
            health: this.health,
            active: this.active,
            visible: this.visible,
            destroyed: this.destroyed,
            tags: Array.from(this.tags),
            components: Array.from(this.components.keys())
        };
    }
}

export default GameObject;