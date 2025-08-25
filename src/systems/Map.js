import Terrain from '../entities/Terrain.js';

/**
 * 地图类
 * 管理52x52网格地图系统，处理地形加载和碰撞检测
 */
class Map {
    constructor(width = 52, height = 52, cellSize = 20) {
        // 地图尺寸
        this.width = width;
        this.height = height;
        this.cellSize = cellSize;
        this.totalWidth = width * cellSize;
        this.totalHeight = height * cellSize;
        
        // 地图网格 - 二维数组存储地形类型
        this.grid = [];
        this.terrainObjects = new globalThis.Map(); // 存储地形对象
        
        // 特殊位置
        this.playerSpawnPoints = [];
        this.enemySpawnPoints = [];
        this.basePosition = null;
        this.powerUpSpawnPoints = [];
        
        // 地图边界
        this.bounds = {
            left: 0,
            right: this.totalWidth,
            top: 0,
            bottom: this.totalHeight
        };
        
        // 初始化空地图
        this.initializeEmptyMap();
        
        console.log(`Map initialized: ${width}x${height} grid, cell size: ${cellSize}`);
    }
    
    /**
     * 初始化空地图
     */
    initializeEmptyMap() {
        this.grid = [];
        for (let y = 0; y < this.height; y++) {
            this.grid[y] = [];
            for (let x = 0; x < this.width; x++) {
                this.grid[y][x] = 0; // 0 = 空地
            }
        }
        
        // 添加边界墙
        this.addBoundaryWalls();
    }
    
    /**
     * 添加边界墙
     */
    addBoundaryWalls() {
        // 上下边界
        for (let x = 0; x < this.width; x++) {
            this.grid[0][x] = 2; // 钢墙
            this.grid[this.height - 1][x] = 2;
        }
        
        // 左右边界
        for (let y = 0; y < this.height; y++) {
            this.grid[y][0] = 2; // 钢墙
            this.grid[y][this.width - 1] = 2;
        }
    }
    
    /**
     * 设置网格位置的地形类型
     * @param {number} gridX - 网格X坐标
     * @param {number} gridY - 网格Y坐标
     * @param {number} terrainType - 地形类型ID
     */
    setGridCell(gridX, gridY, terrainType) {
        if (this.isValidGridPosition(gridX, gridY)) {
            this.grid[gridY][gridX] = terrainType;
        }
    }
    
    /**
     * 获取网格位置的地形类型
     * @param {number} gridX - 网格X坐标
     * @param {number} gridY - 网格Y坐标
     * @returns {number} 地形类型ID
     */
    getGridCell(gridX, gridY) {
        if (this.isValidGridPosition(gridX, gridY)) {
            return this.grid[gridY][gridX];
        }
        return -1; // 无效位置
    }
    
    /**
     * 检查网格位置是否有效
     * @param {number} gridX - 网格X坐标
     * @param {number} gridY - 网格Y坐标
     * @returns {boolean} 是否有效
     */
    isValidGridPosition(gridX, gridY) {
        return gridX >= 0 && gridX < this.width && gridY >= 0 && gridY < this.height;
    }
    
    /**
     * 世界坐标转网格坐标
     * @param {number} worldX - 世界X坐标
     * @param {number} worldY - 世界Y坐标
     * @returns {Object} 网格坐标 {x, y}
     */
    worldToGrid(worldX, worldY) {
        return {
            x: Math.floor(worldX / this.cellSize),
            y: Math.floor(worldY / this.cellSize)
        };
    }
    
    /**
     * 网格坐标转世界坐标（中心点）
     * @param {number} gridX - 网格X坐标
     * @param {number} gridY - 网格Y坐标
     * @returns {Object} 世界坐标 {x, y}
     */
    gridToWorld(gridX, gridY) {
        return {
            x: gridX * this.cellSize + this.cellSize / 2,
            y: gridY * this.cellSize + this.cellSize / 2
        };
    }
    
    /**
     * 加载关卡数据
     * @param {Array} levelData - 关卡数据（二维数组）
     */
    loadLevel(levelData) {
        // 清理现有地形
        this.clearTerrain();
        
        // 重置特殊位置
        this.playerSpawnPoints = [];
        this.enemySpawnPoints = [];
        this.basePosition = null;
        this.powerUpSpawnPoints = [];
        
        // 加载新地图数据
        if (levelData && levelData.length > 0) {
            for (let y = 0; y < Math.min(levelData.length, this.height); y++) {
                if (levelData[y]) {
                    for (let x = 0; x < Math.min(levelData[y].length, this.width); x++) {
                        const terrainType = levelData[y][x];
                        this.grid[y][x] = terrainType;
                        
                        // 创建地形对象
                        this.createTerrainAtGrid(x, y, terrainType);
                        
                        // 记录特殊位置
                        this.recordSpecialPosition(x, y, terrainType);
                    }
                }
            }
        }
        
        console.log('Level loaded successfully');
        console.log(`Player spawns: ${this.playerSpawnPoints.length}`);
        console.log(`Enemy spawns: ${this.enemySpawnPoints.length}`);
        console.log(`Base position:`, this.basePosition);
    }
    
    /**
     * 在网格位置创建地形对象
     * @param {number} gridX - 网格X坐标
     * @param {number} gridY - 网格Y坐标
     * @param {number} terrainType - 地形类型ID
     */
    createTerrainAtGrid(gridX, gridY, terrainType) {
        if (terrainType === 0) {
            return; // 空地不需要创建对象
        }
        
        const worldPos = this.gridToWorld(gridX, gridY);
        const terrainTypeName = this.getTerrainTypeName(terrainType);
        
        if (terrainTypeName) {
            const terrain = Terrain.createTerrain(terrainTypeName, worldPos.x, worldPos.y);
            const key = `${gridX}_${gridY}`;
            this.terrainObjects.set(key, terrain);
        }
    }
    
    /**
     * 获取地形类型名称
     * @param {number} typeId - 地形类型ID
     * @returns {string} 地形类型名称
     */
    getTerrainTypeName(typeId) {
        const typeMap = {
            0: null,        // 空地
            1: 'brick',     // 砖墙
            2: 'steel',     // 钢墙
            3: 'grass',     // 草地
            4: 'water',     // 水域
            5: 'base',      // 基地
            6: 'bush',      // 灌木
            8: 'player_spawn',   // 玩家出生点
            9: 'enemy_spawn',    // 敌人出生点
            10: 'powerup_spawn'  // 道具出生点
        };
        
        return typeMap[typeId];
    }
    
    /**
     * 记录特殊位置
     * @param {number} gridX - 网格X坐标
     * @param {number} gridY - 网格Y坐标
     * @param {number} terrainType - 地形类型ID
     */
    recordSpecialPosition(gridX, gridY, terrainType) {
        const worldPos = this.gridToWorld(gridX, gridY);
        
        switch (terrainType) {
            case 5: // 基地
                this.basePosition = worldPos;
                break;
            case 8: // 玩家出生点
                this.playerSpawnPoints.push(worldPos);
                break;
            case 9: // 敌人出生点
                this.enemySpawnPoints.push(worldPos);
                break;
            case 10: // 道具出生点
                this.powerUpSpawnPoints.push(worldPos);
                break;
        }
    }
    
    /**
     * 获取指定位置的地形对象
     * @param {number} worldX - 世界X坐标
     * @param {number} worldY - 世界Y坐标
     * @returns {Terrain|null} 地形对象
     */
    getTerrainAt(worldX, worldY) {
        const gridPos = this.worldToGrid(worldX, worldY);
        const key = `${gridPos.x}_${gridPos.y}`;
        return this.terrainObjects.get(key) || null;
    }
    
    /**
     * 获取所有地形对象
     * @returns {Array} 地形对象数组
     */
    getAllTerrain() {
        return Array.from(this.terrainObjects.values());
    }
    
    /**
     * 检查位置是否可以移动
     * @param {number} worldX - 世界X坐标
     * @param {number} worldY - 世界Y坐标
     * @param {GameObject} entity - 移动的实体
     * @returns {boolean} 是否可以移动
     */
    canMoveTo(worldX, worldY, entity) {
        // 检查地图边界
        if (worldX < this.bounds.left || worldX > this.bounds.right ||
            worldY < this.bounds.top || worldY > this.bounds.bottom) {
            return false;
        }
        
        const terrain = this.getTerrainAt(worldX, worldY);
        if (terrain) {
            return !terrain.blocksMovement(entity);
        }
        
        return true;
    }
    
    /**
     * 检查射线是否被阻挡
     * @param {number} x1 - 起点X坐标
     * @param {number} y1 - 起点Y坐标
     * @param {number} x2 - 终点X坐标
     * @param {number} y2 - 终点Y坐标
     * @param {GameObject} projectile - 发射物
     * @returns {Object} 射线检测结果
     */
    raycast(x1, y1, x2, y2, projectile) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) {
            return { hit: false, distance: 0 };
        }
        
        const stepSize = this.cellSize / 4; // 细化检测
        const steps = Math.ceil(distance / stepSize);
        const stepX = dx / steps;
        const stepY = dy / steps;
        
        for (let i = 0; i <= steps; i++) {
            const currentX = x1 + stepX * i;
            const currentY = y1 + stepY * i;
            
            const terrain = this.getTerrainAt(currentX, currentY);
            if (terrain && terrain.blocksBullet(projectile)) {
                return {
                    hit: true,
                    terrain: terrain,
                    hitPoint: { x: currentX, y: currentY },
                    distance: Math.sqrt((currentX - x1) ** 2 + (currentY - y1) ** 2)
                };
            }
        }
        
        return { hit: false, distance: distance };
    }
    
    /**
     * 获取可用的玩家出生点
     * @returns {Object|null} 出生点坐标
     */
    getPlayerSpawnPoint() {
        if (this.playerSpawnPoints.length > 0) {
            return this.playerSpawnPoints[0]; // 返回第一个出生点
        }
        
        // 如果没有预定义出生点，返回默认位置
        return { x: this.cellSize * 2, y: this.totalHeight - this.cellSize * 2 };
    }
    
    /**
     * 获取随机敌人出生点
     * @returns {Object|null} 出生点坐标
     */
    getRandomEnemySpawnPoint() {
        if (this.enemySpawnPoints.length > 0) {
            const index = Math.floor(Math.random() * this.enemySpawnPoints.length);
            return this.enemySpawnPoints[index];
        }
        
        // 如果没有预定义出生点，返回地图顶部的随机位置
        return {
            x: this.cellSize + Math.random() * (this.totalWidth - this.cellSize * 2),
            y: this.cellSize * 2
        };
    }
    
    /**
     * 获取随机道具出生点
     * @returns {Object|null} 出生点坐标
     */
    getRandomPowerUpSpawnPoint() {
        if (this.powerUpSpawnPoints.length > 0) {
            const index = Math.floor(Math.random() * this.powerUpSpawnPoints.length);
            return this.powerUpSpawnPoints[index];
        }
        
        // 随机选择一个空地位置
        let attempts = 0;
        while (attempts < 50) {
            const x = this.cellSize + Math.random() * (this.totalWidth - this.cellSize * 2);
            const y = this.cellSize + Math.random() * (this.totalHeight - this.cellSize * 2);
            
            if (this.canMoveTo(x, y, null)) {
                return { x, y };
            }
            
            attempts++;
        }
        
        return null;
    }
    
    /**
     * 清理所有地形对象
     */
    clearTerrain() {
        for (const terrain of this.terrainObjects.values()) {
            terrain.destroy();
        }
        this.terrainObjects.clear();
    }
    
    /**
     * 更新地图（处理动态地形）
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        // 更新所有地形对象
        for (const terrain of this.terrainObjects.values()) {
            if (terrain && terrain.active) {
                terrain.update(deltaTime);
            }
        }
        
        // 清理已销毁的地形
        for (const [key, terrain] of this.terrainObjects.entries()) {
            if (terrain.destroyed && !terrain.regenerates) {
                this.terrainObjects.delete(key);
            }
        }
    }
    
    /**
     * 渲染地图
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     * @param {Object} camera - 摄像机信息
     */
    render(ctx, camera = null) {
        // 如果有摄像机信息，只渲染可见区域
        let visibleTerrain = this.terrainObjects.values();
        
        if (camera) {
            visibleTerrain = this.getVisibleTerrain(camera);
        }
        
        // 渲染地形对象
        for (const terrain of visibleTerrain) {
            if (terrain && terrain.visible && !terrain.destroyed) {
                terrain.render(ctx);
            }
        }
    }
    
    /**
     * 获取摄像机可见的地形对象
     * @param {Object} camera - 摄像机信息
     * @returns {Array} 可见地形对象数组
     */
    getVisibleTerrain(camera) {
        const visible = [];
        const margin = this.cellSize; // 额外边距
        
        for (const terrain of this.terrainObjects.values()) {
            if (terrain && 
                terrain.position.x >= camera.x - camera.width / 2 - margin &&
                terrain.position.x <= camera.x + camera.width / 2 + margin &&
                terrain.position.y >= camera.y - camera.height / 2 - margin &&
                terrain.position.y <= camera.y + camera.height / 2 + margin) {
                visible.push(terrain);
            }
        }
        
        return visible;
    }
    
    /**
     * 生成默认测试关卡
     * @returns {Array} 关卡数据
     */
    static generateTestLevel() {
        const width = 52;
        const height = 52;
        const level = [];
        
        // 初始化空地图
        for (let y = 0; y < height; y++) {
            level[y] = [];
            for (let x = 0; x < width; x++) {
                level[y][x] = 0; // 空地
            }
        }
        
        // 添加边界
        for (let x = 0; x < width; x++) {
            level[0][x] = 2; // 钢墙
            level[height - 1][x] = 2;
        }
        for (let y = 0; y < height; y++) {
            level[y][0] = 2; // 钢墙
            level[y][width - 1] = 2;
        }
        
        // 添加一些砖墙障碍
        for (let i = 0; i < 20; i++) {
            const x = 5 + Math.floor(Math.random() * (width - 10));
            const y = 5 + Math.floor(Math.random() * (height - 10));
            level[y][x] = 1; // 砖墙
        }
        
        // 添加玩家出生点
        level[height - 3][2] = 8;
        
        // 添加敌人出生点
        level[2][2] = 9;
        level[2][width - 3] = 9;
        level[2][Math.floor(width / 2)] = 9;
        
        // 添加基地
        level[height - 3][Math.floor(width / 2)] = 5;
        
        // 添加一些草地
        for (let i = 0; i < 10; i++) {
            const x = 3 + Math.floor(Math.random() * (width - 6));
            const y = 3 + Math.floor(Math.random() * (height - 6));
            if (level[y][x] === 0) {
                level[y][x] = 3; // 草地
            }
        }
        
        return level;
    }
    
    /**
     * 获取地图信息
     * @returns {Object} 地图信息
     */
    getMapInfo() {
        return {
            width: this.width,
            height: this.height,
            cellSize: this.cellSize,
            totalWidth: this.totalWidth,
            totalHeight: this.totalHeight,
            terrainCount: this.terrainObjects.size,
            playerSpawns: this.playerSpawnPoints.length,
            enemySpawns: this.enemySpawnPoints.length,
            hasBase: this.basePosition !== null
        };
    }
}

export default Map;