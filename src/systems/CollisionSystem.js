/**
 * 碰撞检测系统
 * 处理游戏中所有对象的碰撞检测，支持AABB和圆形碰撞
 * 使用空间分割优化性能
 */
class CollisionSystem {
    constructor(worldWidth = 2000, worldHeight = 2000, cellSize = 100) {
        // 世界尺寸和网格设置
        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;
        this.cellSize = cellSize;
        
        // 空间分割网格
        this.gridWidth = Math.ceil(worldWidth / cellSize);
        this.gridHeight = Math.ceil(worldHeight / cellSize);
        this.spatialGrid = [];
        
        // 初始化空间网格
        this.initializeSpatialGrid();
        
        // 碰撞层级配置
        this.collisionLayers = new Map([
            ['tanks', ['tanks', 'terrain', 'projectiles', 'powerups']],
            ['projectiles', ['tanks', 'terrain']],
            ['powerups', ['tanks']],
            ['terrain', ['tanks', 'projectiles']]
        ]);
        
        // 碰撞回调注册
        this.collisionCallbacks = new Map();
        
        // 性能统计
        this.stats = {
            totalChecks: 0,
            actualCollisions: 0,
            gridOptimizations: 0,
            lastUpdateTime: 0
        };
        
        // 调试选项
        this.debugMode = false;
        this.debugInfo = [];
        
        console.log(`CollisionSystem initialized: ${this.gridWidth}x${this.gridHeight} grid, cell size: ${cellSize}`);
    }
    
    /**
     * 初始化空间分割网格
     */
    initializeSpatialGrid() {
        this.spatialGrid = [];
        for (let i = 0; i < this.gridWidth * this.gridHeight; i++) {
            this.spatialGrid[i] = [];
        }
    }
    
    /**
     * 获取对象所在的网格索引
     * @param {Object} bounds - 对象边界盒
     * @returns {Array} 网格索引数组
     */
    getGridIndices(bounds) {
        const startX = Math.max(0, Math.floor(bounds.x / this.cellSize));
        const endX = Math.min(this.gridWidth - 1, Math.floor((bounds.x + bounds.width) / this.cellSize));
        const startY = Math.max(0, Math.floor(bounds.y / this.cellSize));
        const endY = Math.min(this.gridHeight - 1, Math.floor((bounds.y + bounds.height) / this.cellSize));
        
        const indices = [];
        for (let y = startY; y <= endY; y++) {
            for (let x = startX; x <= endX; x++) {
                indices.push(y * this.gridWidth + x);
            }
        }
        
        return indices;
    }
    
    /**
     * 将对象添加到空间网格
     * @param {GameObject} obj - 游戏对象
     */
    addToGrid(obj) {
        if (!obj || obj.destroyed || !obj.active) {
            return;
        }
        
        const bounds = obj.getBounds();
        const indices = this.getGridIndices(bounds);
        
        obj._gridIndices = indices;
        
        for (const index of indices) {
            if (!this.spatialGrid[index].includes(obj)) {
                this.spatialGrid[index].push(obj);
            }
        }
    }
    
    /**
     * 从空间网格移除对象
     * @param {GameObject} obj - 游戏对象
     */
    removeFromGrid(obj) {
        if (!obj._gridIndices) {
            return;
        }
        
        for (const index of obj._gridIndices) {
            const cell = this.spatialGrid[index];
            const objIndex = cell.indexOf(obj);
            if (objIndex > -1) {
                cell.splice(objIndex, 1);
            }
        }
        
        delete obj._gridIndices;
    }
    
    /**
     * 更新碰撞检测
     * @param {Array} gameObjects - 游戏对象数组
     * @param {number} deltaTime - 时间增量
     */
    update(gameObjects, deltaTime) {
        const startTime = performance.now();
        
        // 重置统计
        this.stats.totalChecks = 0;
        this.stats.actualCollisions = 0;
        this.stats.gridOptimizations = 0;
        this.debugInfo = [];
        
        // 清空并重建空间网格
        this.initializeSpatialGrid();
        
        // 将所有对象添加到空间网格
        for (const obj of gameObjects) {
            this.addToGrid(obj);
        }
        
        // 执行碰撞检测
        this.performCollisionDetection(gameObjects);
        
        // 更新性能统计
        this.stats.lastUpdateTime = performance.now() - startTime;
    }
    
    /**
     * 执行碰撞检测
     * @param {Array} gameObjects - 游戏对象数组
     */
    performCollisionDetection(gameObjects) {
        const checkedPairs = new Set();
        
        for (const obj of gameObjects) {
            if (!obj || obj.destroyed || !obj.active || !obj._gridIndices) {
                continue;
            }
            
            // 获取潜在碰撞对象
            const potentialCollisions = this.getPotentialCollisions(obj);
            
            for (const other of potentialCollisions) {
                if (obj === other || other.destroyed || !other.active) {
                    continue;
                }
                
                // 避免重复检测
                const pairKey = this.getPairKey(obj, other);
                if (checkedPairs.has(pairKey)) {
                    continue;
                }
                checkedPairs.add(pairKey);
                
                // 检查是否需要碰撞检测
                if (!this.shouldCheckCollision(obj, other)) {
                    continue;
                }
                
                this.stats.totalChecks++;
                
                // 执行碰撞检测
                if (this.checkCollision(obj, other)) {
                    this.stats.actualCollisions++;
                    this.handleCollision(obj, other);
                }
            }
        }
    }
    
    /**
     * 获取对象的潜在碰撞对象
     * @param {GameObject} obj - 游戏对象
     * @returns {Set} 潜在碰撞对象集合
     */
    getPotentialCollisions(obj) {
        const potentialCollisions = new Set();
        
        for (const index of obj._gridIndices) {
            for (const other of this.spatialGrid[index]) {
                if (other !== obj) {
                    potentialCollisions.add(other);
                }
            }
        }
        
        this.stats.gridOptimizations += potentialCollisions.size;
        return potentialCollisions;
    }
    
    /**
     * 生成对象对的唯一键
     * @param {GameObject} obj1 - 对象1
     * @param {GameObject} obj2 - 对象2
     * @returns {string} 唯一键
     */
    getPairKey(obj1, obj2) {
        const id1 = obj1.id || obj1._instanceId || obj1.constructor.name + Math.random();
        const id2 = obj2.id || obj2._instanceId || obj2.constructor.name + Math.random();
        return id1 < id2 ? `${id1}_${id2}` : `${id2}_${id1}`;
    }
    
    /**
     * 检查是否需要进行碰撞检测
     * @param {GameObject} obj1 - 对象1
     * @param {GameObject} obj2 - 对象2
     * @returns {boolean} 是否需要检测
     */
    shouldCheckCollision(obj1, obj2) {
        // 检查碰撞层级
        const layer1 = obj1.layer || 'default';
        const layer2 = obj2.layer || 'default';
        
        const allowedLayers = this.collisionLayers.get(layer1);
        if (!allowedLayers || !allowedLayers.includes(layer2)) {
            return false;
        }
        
        // 检查特殊规则
        if (obj1.hasTag && obj2.hasTag) {
            // 同队伍不碰撞
            if (obj1.hasTag('player') && obj2.hasTag('player')) {
                return false;
            }
            if (obj1.hasTag('enemy') && obj2.hasTag('enemy')) {
                return false;
            }
            
            // 子弹不与发射者碰撞
            if (obj1.hasTag('bullet') && obj1.owner === obj2) {
                return false;
            }
            if (obj2.hasTag('bullet') && obj2.owner === obj1) {
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * 执行碰撞检测
     * @param {GameObject} obj1 - 对象1
     * @param {GameObject} obj2 - 对象2
     * @returns {boolean} 是否发生碰撞
     */
    checkCollision(obj1, obj2) {
        const collider1 = obj1.collider;
        const collider2 = obj2.collider;
        
        if (!collider1 || !collider2) {
            return false;
        }
        
        // 根据碰撞体类型选择检测方法
        if (collider1.type === 'box' && collider2.type === 'box') {
            return this.checkAABBCollision(obj1, obj2);
        } else if (collider1.type === 'circle' && collider2.type === 'circle') {
            return this.checkCircleCollision(obj1, obj2);
        } else if (collider1.type === 'circle' && collider2.type === 'box') {
            return this.checkCircleBoxCollision(obj1, obj2);
        } else if (collider1.type === 'box' && collider2.type === 'circle') {
            return this.checkCircleBoxCollision(obj2, obj1);
        }
        
        return false;
    }
    
    /**
     * AABB碰撞检测
     * @param {GameObject} obj1 - 对象1
     * @param {GameObject} obj2 - 对象2
     * @returns {boolean} 是否碰撞
     */
    checkAABBCollision(obj1, obj2) {
        const bounds1 = obj1.getBounds();
        const bounds2 = obj2.getBounds();
        
        return bounds1.x < bounds2.x + bounds2.width &&
               bounds1.x + bounds1.width > bounds2.x &&
               bounds1.y < bounds2.y + bounds2.height &&
               bounds1.y + bounds1.height > bounds2.y;
    }
    
    /**
     * 圆形碰撞检测
     * @param {GameObject} obj1 - 对象1
     * @param {GameObject} obj2 - 对象2
     * @returns {boolean} 是否碰撞
     */
    checkCircleCollision(obj1, obj2) {
        const dx = obj1.position.x - obj2.position.x;
        const dy = obj1.position.y - obj2.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        const radius1 = obj1.collider.radius * Math.max(obj1.scale.x, obj1.scale.y);
        const radius2 = obj2.collider.radius * Math.max(obj2.scale.x, obj2.scale.y);
        
        return distance < radius1 + radius2;
    }
    
    /**
     * 圆形与矩形碰撞检测
     * @param {GameObject} circle - 圆形对象
     * @param {GameObject} box - 矩形对象
     * @returns {boolean} 是否碰撞
     */
    checkCircleBoxCollision(circle, box) {
        const bounds = box.getBounds();
        const radius = circle.collider.radius * Math.max(circle.scale.x, circle.scale.y);
        
        // 找到矩形上离圆心最近的点
        const closestX = Math.max(bounds.x, Math.min(circle.position.x, bounds.x + bounds.width));
        const closestY = Math.max(bounds.y, Math.min(circle.position.y, bounds.y + bounds.height));
        
        // 计算距离
        const dx = circle.position.x - closestX;
        const dy = circle.position.y - closestY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        return distance < radius;
    }
    
    /**
     * 处理碰撞
     * @param {GameObject} obj1 - 对象1
     * @param {GameObject} obj2 - 对象2
     */
    handleCollision(obj1, obj2) {
        // 记录调试信息
        if (this.debugMode) {
            this.debugInfo.push({
                obj1: obj1.constructor.name,
                obj2: obj2.constructor.name,
                position: {
                    x: (obj1.position.x + obj2.position.x) / 2,
                    y: (obj1.position.y + obj2.position.y) / 2
                }
            });
        }
        
        // 执行特定类型的碰撞处理
        this.handleSpecificCollision(obj1, obj2);
        this.handleSpecificCollision(obj2, obj1);
        
        // 触发碰撞事件
        obj1.dispatchEvent?.('collision', { other: obj2, position: obj1.position });
        obj2.dispatchEvent?.('collision', { other: obj1, position: obj2.position });
        
        // 执行注册的碰撞回调
        this.executeCollisionCallbacks(obj1, obj2);
    }
    
    /**
     * 处理特定类型的碰撞
     * @param {GameObject} obj1 - 主对象
     * @param {GameObject} obj2 - 碰撞对象
     */
    handleSpecificCollision(obj1, obj2) {
        // 子弹碰撞处理
        if (obj1.hasTag && obj1.hasTag('bullet')) {
            if (obj2.hasTag && obj2.hasTag('tank')) {
                // 子弹击中坦克
                obj1.hit?.(obj2);
            } else if (obj2.hasTag && obj2.hasTag('terrain')) {
                // 子弹击中地形
                obj1.hitTerrain?.(obj2, obj1.position);
            }
        }
        
        // 坦克碰撞处理
        if (obj1.hasTag && obj1.hasTag('tank')) {
            if (obj2.hasTag && obj2.hasTag('powerup')) {
                // 坦克收集道具
                obj1.collectPowerUp?.(obj2);
                obj2.destroy?.();
            } else if (obj2.hasTag && obj2.hasTag('tank')) {
                // 坦克间碰撞，添加推挤效果
                this.handleTankTankCollision(obj1, obj2);
            } else if (obj2.hasTag && obj2.hasTag('terrain')) {
                // 坦克撞击地形，阻止移动
                this.handleTankTerrainCollision(obj1, obj2);
            }
        }
    }
    
    /**
     * 处理坦克间碰撞
     * @param {GameObject} tank1 - 坦克1
     * @param {GameObject} tank2 - 坦克2
     */
    handleTankTankCollision(tank1, tank2) {
        // 计算推挤方向
        const dx = tank1.position.x - tank2.position.x;
        const dy = tank1.position.y - tank2.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
            const pushForce = 100;
            const normalX = dx / distance;
            const normalY = dy / distance;
            
            // 应用推挤力
            tank1.applyForce?.(normalX * pushForce, normalY * pushForce);
            tank2.applyForce?.(-normalX * pushForce, -normalY * pushForce);
            
            // 分离重叠
            const overlap = (tank1.collider.width + tank2.collider.width) / 2 - distance;
            if (overlap > 0) {
                const separationX = normalX * overlap * 0.5;
                const separationY = normalY * overlap * 0.5;
                
                tank1.moveBy?.(separationX, separationY);
                tank2.moveBy?.(-separationX, -separationY);
            }
        }
    }
    
    /**
     * 处理坦克与地形碰撞
     * @param {GameObject} tank - 坦克
     * @param {GameObject} terrain - 地形
     */
    handleTankTerrainCollision(tank, terrain) {
        // 简单的碰撞响应：停止移动
        if (tank.setVelocity) {
            const friction = 0.5;
            tank.velocity.x *= friction;
            tank.velocity.y *= friction;
        }
        
        // 计算分离向量
        const tankBounds = tank.getBounds();
        const terrainBounds = terrain.getBounds();
        
        // 计算重叠区域
        const overlapX = Math.min(tankBounds.x + tankBounds.width - terrainBounds.x,
                                terrainBounds.x + terrainBounds.width - tankBounds.x);
        const overlapY = Math.min(tankBounds.y + tankBounds.height - terrainBounds.y,
                                terrainBounds.y + terrainBounds.height - tankBounds.y);
        
        // 从最小重叠方向分离
        if (overlapX < overlapY) {
            // 水平分离
            const direction = tankBounds.x < terrainBounds.x ? -1 : 1;
            tank.moveBy?.(direction * overlapX, 0);
        } else {
            // 垂直分离
            const direction = tankBounds.y < terrainBounds.y ? -1 : 1;
            tank.moveBy?.(0, direction * overlapY);
        }
    }
    
    /**
     * 执行注册的碰撞回调
     * @param {GameObject} obj1 - 对象1
     * @param {GameObject} obj2 - 对象2
     */
    executeCollisionCallbacks(obj1, obj2) {
        const key1 = `${obj1.constructor.name}_${obj2.constructor.name}`;
        const key2 = `${obj2.constructor.name}_${obj1.constructor.name}`;
        
        const callback1 = this.collisionCallbacks.get(key1);
        const callback2 = this.collisionCallbacks.get(key2);
        
        if (callback1) {
            try {
                callback1(obj1, obj2);
            } catch (error) {
                console.error('Collision callback error:', error);
            }
        }
        
        if (callback2 && callback2 !== callback1) {
            try {
                callback2(obj2, obj1);
            } catch (error) {
                console.error('Collision callback error:', error);
            }
        }
    }
    
    /**
     * 注册碰撞回调
     * @param {string} type1 - 对象类型1
     * @param {string} type2 - 对象类型2
     * @param {Function} callback - 回调函数
     */
    registerCollisionCallback(type1, type2, callback) {
        const key = `${type1}_${type2}`;
        this.collisionCallbacks.set(key, callback);
    }
    
    /**
     * 移除碰撞回调
     * @param {string} type1 - 对象类型1
     * @param {string} type2 - 对象类型2
     */
    removeCollisionCallback(type1, type2) {
        const key = `${type1}_${type2}`;
        this.collisionCallbacks.delete(key);
    }
    
    /**
     * 射线检测
     * @param {Object} start - 起点 {x, y}
     * @param {Object} end - 终点 {x, y}
     * @param {Array} gameObjects - 检测的对象数组
     * @param {Array} ignoreTags - 忽略的标签
     * @returns {Object|null} 击中结果
     */
    raycast(start, end, gameObjects, ignoreTags = []) {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) {
            return null;
        }
        
        const stepSize = 5; // 射线步长
        const steps = Math.ceil(distance / stepSize);
        const stepX = dx / steps;
        const stepY = dy / steps;
        
        for (let i = 0; i <= steps; i++) {
            const currentX = start.x + stepX * i;
            const currentY = start.y + stepY * i;
            
            // 检查当前点是否与任何对象碰撞
            for (const obj of gameObjects) {
                if (!obj || obj.destroyed || !obj.active) {
                    continue;
                }
                
                // 检查忽略标签
                let shouldIgnore = false;
                for (const tag of ignoreTags) {
                    if (obj.hasTag && obj.hasTag(tag)) {
                        shouldIgnore = true;
                        break;
                    }
                }
                
                if (shouldIgnore) {
                    continue;
                }
                
                // 检查点是否在对象内
                if (this.pointInObject(currentX, currentY, obj)) {
                    return {
                        hit: true,
                        object: obj,
                        point: { x: currentX, y: currentY },
                        distance: Math.sqrt((currentX - start.x) ** 2 + (currentY - start.y) ** 2)
                    };
                }
            }
        }
        
        return { hit: false, point: end, distance: distance };
    }
    
    /**
     * 检查点是否在对象内
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {GameObject} obj - 对象
     * @returns {boolean} 是否在对象内
     */
    pointInObject(x, y, obj) {
        if (obj.collider.type === 'box') {
            const bounds = obj.getBounds();
            return x >= bounds.x && x <= bounds.x + bounds.width &&
                   y >= bounds.y && y <= bounds.y + bounds.height;
        } else if (obj.collider.type === 'circle') {
            const dx = x - obj.position.x;
            const dy = y - obj.position.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const radius = obj.collider.radius * Math.max(obj.scale.x, obj.scale.y);
            return distance <= radius;
        }
        
        return false;
    }
    
    /**
     * 设置调试模式
     * @param {boolean} enabled - 是否启用
     */
    setDebugMode(enabled) {
        this.debugMode = enabled;
    }
    
    /**
     * 渲染调试信息
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderDebug(ctx) {
        if (!this.debugMode) {
            return;
        }
        
        ctx.save();
        
        // 绘制空间网格
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        
        for (let x = 0; x <= this.worldWidth; x += this.cellSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.worldHeight);
            ctx.stroke();
        }
        
        for (let y = 0; y <= this.worldHeight; y += this.cellSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.worldWidth, y);
            ctx.stroke();
        }
        
        // 绘制碰撞点
        ctx.fillStyle = 'red';
        for (const collision of this.debugInfo) {
            ctx.beginPath();
            ctx.arc(collision.position.x, collision.position.y, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
    
    /**
     * 获取性能统计
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            ...this.stats,
            efficiency: this.stats.totalChecks > 0 ? 
                       (this.stats.actualCollisions / this.stats.totalChecks * 100).toFixed(2) + '%' : '0%'
        };
    }
    
    /**
     * 清理系统
     */
    cleanup() {
        this.initializeSpatialGrid();
        this.collisionCallbacks.clear();
        this.debugInfo = [];
        console.log('CollisionSystem cleaned up');
    }
}

export default CollisionSystem;