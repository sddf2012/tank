/**
 * 渲染器类
 * 负责管理Canvas渲染和绘图操作
 */
class Renderer {
    constructor(canvas) {
        if (!canvas) {
            throw new Error('Canvas element is required');
        }
        
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // 渲染设置
        this.width = canvas.width;
        this.height = canvas.height;
        this.pixelRatio = window.devicePixelRatio || 1;
        
        // 摄像机设置
        this.camera = {
            x: 0,
            y: 0,
            zoom: 1,
            rotation: 0
        };
        
        // 背景颜色
        this.backgroundColor = '#2c3e50';
        
        // 调试设置
        this.debugMode = false;
        this.showFPS = false;
        this.showColliders = false;
        
        // 性能统计
        this.renderStats = {
            drawCalls: 0,
            verticesRendered: 0,
            texturesUsed: 0
        };
        
        // 初始化渲染器
        this.init();
    }
    
    /**
     * 初始化渲染器
     */
    init() {
        // 设置高DPI显示支持
        this.setupHighDPI();
        
        // 设置渲染状态
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
        
        console.log('Renderer initialized');
        console.log(`Canvas size: ${this.width}x${this.height}`);
        console.log(`Pixel ratio: ${this.pixelRatio}`);
    }
    
    /**
     * 设置高DPI显示支持
     */
    setupHighDPI() {
        const rect = this.canvas.getBoundingClientRect();
        
        // 设置内部分辨率
        this.canvas.width = rect.width * this.pixelRatio;
        this.canvas.height = rect.height * this.pixelRatio;
        
        // 设置显示尺寸
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        
        // 缩放上下文以适应设备像素比
        this.ctx.scale(this.pixelRatio, this.pixelRatio);
        
        // 更新内部尺寸
        this.width = rect.width;
        this.height = rect.height;
    }
    
    /**
     * 清空画布
     * @param {string} color - 背景颜色（可选）
     */
    clear(color = this.backgroundColor) {
        // 重置变换矩阵
        this.ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
        
        // 清空画布
        this.ctx.fillStyle = color;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 重置统计
        this.renderStats.drawCalls = 0;
        this.renderStats.verticesRendered = 0;
        this.renderStats.texturesUsed = 0;
    }
    
    /**
     * 设置摄像机位置
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    setCameraPosition(x, y) {
        this.camera.x = x;
        this.camera.y = y;
    }
    
    /**
     * 设置摄像机缩放
     * @param {number} zoom - 缩放倍数
     */
    setCameraZoom(zoom) {
        this.camera.zoom = Math.max(0.1, Math.min(5, zoom));
    }
    
    /**
     * 设置摄像机旋转
     * @param {number} rotation - 旋转角度（弧度）
     */
    setCameraRotation(rotation) {
        this.camera.rotation = rotation;
    }
    
    /**
     * 应用摄像机变换
     */
    applyCameraTransform() {
        const centerX = this.width / 2;
        const centerY = this.height / 2;
        
        // 移动到画布中心
        this.ctx.translate(centerX, centerY);
        
        // 应用缩放
        this.ctx.scale(this.camera.zoom, this.camera.zoom);
        
        // 应用旋转
        this.ctx.rotate(this.camera.rotation);
        
        // 应用摄像机位置偏移
        this.ctx.translate(-this.camera.x, -this.camera.y);
    }
    
    /**
     * 重置变换矩阵
     */
    resetTransform() {
        this.ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    }
    
    /**
     * 绘制矩形
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} width - 宽度
     * @param {number} height - 高度
     * @param {string} color - 颜色
     * @param {boolean} filled - 是否填充
     */
    drawRect(x, y, width, height, color = '#ffffff', filled = true) {
        this.ctx.fillStyle = color;
        this.ctx.strokeStyle = color;
        
        if (filled) {
            this.ctx.fillRect(x, y, width, height);
        } else {
            this.ctx.strokeRect(x, y, width, height);
        }
        
        this.renderStats.drawCalls++;
        this.renderStats.verticesRendered += 4;
    }
    
    /**
     * 绘制圆形
     * @param {number} x - 中心X坐标
     * @param {number} y - 中心Y坐标
     * @param {number} radius - 半径
     * @param {string} color - 颜色
     * @param {boolean} filled - 是否填充
     */
    drawCircle(x, y, radius, color = '#ffffff', filled = true) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        
        this.ctx.fillStyle = color;
        this.ctx.strokeStyle = color;
        
        if (filled) {
            this.ctx.fill();
        } else {
            this.ctx.stroke();
        }
        
        this.renderStats.drawCalls++;
        this.renderStats.verticesRendered += 8; // 近似圆形顶点数
    }
    
    /**
     * 绘制线段
     * @param {number} x1 - 起点X坐标
     * @param {number} y1 - 起点Y坐标
     * @param {number} x2 - 终点X坐标
     * @param {number} y2 - 终点Y坐标
     * @param {string} color - 颜色
     * @param {number} width - 线条宽度
     */
    drawLine(x1, y1, x2, y2, color = '#ffffff', width = 1) {
        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = width;
        this.ctx.stroke();
        
        this.renderStats.drawCalls++;
        this.renderStats.verticesRendered += 2;
    }
    
    /**
     * 绘制图像
     * @param {HTMLImageElement} image - 图像对象
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} width - 宽度（可选）
     * @param {number} height - 高度（可选）
     * @param {number} rotation - 旋转角度（可选）
     */
    drawImage(image, x, y, width = null, height = null, rotation = 0) {
        if (!image || !image.complete) {
            return;
        }
        
        const drawWidth = width || image.width;
        const drawHeight = height || image.height;
        
        this.ctx.save();
        
        if (rotation !== 0) {
            this.ctx.translate(x + drawWidth / 2, y + drawHeight / 2);
            this.ctx.rotate(rotation);
            this.ctx.translate(-drawWidth / 2, -drawHeight / 2);
            this.ctx.drawImage(image, 0, 0, drawWidth, drawHeight);
        } else {
            this.ctx.drawImage(image, x, y, drawWidth, drawHeight);
        }
        
        this.ctx.restore();
        
        this.renderStats.drawCalls++;
        this.renderStats.texturesUsed++;
    }
    
    /**
     * 绘制文本
     * @param {string} text - 文本内容
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {string} color - 颜色
     * @param {string} font - 字体
     * @param {string} align - 对齐方式
     */
    drawText(text, x, y, color = '#ffffff', font = '16px Arial', align = 'left') {
        this.ctx.fillStyle = color;
        this.ctx.font = font;
        this.ctx.textAlign = align;
        this.ctx.fillText(text, x, y);
        
        this.renderStats.drawCalls++;
    }
    
    /**
     * 开始绘制调试信息
     */
    beginDebugDraw() {
        if (!this.debugMode) return;
        
        this.ctx.save();
        this.resetTransform();
    }
    
    /**
     * 结束绘制调试信息
     */
    endDebugDraw() {
        if (!this.debugMode) return;
        
        this.ctx.restore();
    }
    
    /**
     * 绘制调试信息
     * @param {number} fps - 当前FPS
     */
    drawDebugInfo(fps = 0) {
        if (!this.debugMode) return;
        
        this.beginDebugDraw();
        
        const debugY = 20;
        const lineHeight = 20;
        let currentY = debugY;
        
        // FPS信息
        if (this.showFPS) {
            this.drawText(`FPS: ${fps}`, 10, currentY, '#00ff00', '14px monospace');
            currentY += lineHeight;
        }
        
        // 渲染统计
        this.drawText(`Draw Calls: ${this.renderStats.drawCalls}`, 10, currentY, '#ffff00', '12px monospace');
        currentY += lineHeight;
        
        this.drawText(`Vertices: ${this.renderStats.verticesRendered}`, 10, currentY, '#ffff00', '12px monospace');
        currentY += lineHeight;
        
        this.drawText(`Textures: ${this.renderStats.texturesUsed}`, 10, currentY, '#ffff00', '12px monospace');
        currentY += lineHeight;
        
        // 摄像机信息
        this.drawText(`Camera: (${this.camera.x.toFixed(1)}, ${this.camera.y.toFixed(1)}) Zoom: ${this.camera.zoom.toFixed(2)}`, 
                     10, currentY, '#00ffff', '12px monospace');
        
        this.endDebugDraw();
    }
    
    /**
     * 设置调试模式
     * @param {boolean} enabled - 是否启用调试模式
     */
    setDebugMode(enabled) {
        this.debugMode = enabled;
    }
    
    /**
     * 设置是否显示FPS
     * @param {boolean} show - 是否显示FPS
     */
    setShowFPS(show) {
        this.showFPS = show;
    }
    
    /**
     * 设置是否显示碰撞体
     * @param {boolean} show - 是否显示碰撞体
     */
    setShowColliders(show) {
        this.showColliders = show;
    }
    
    /**
     * 获取渲染统计信息
     * @returns {Object} 渲染统计
     */
    getRenderStats() {
        return { ...this.renderStats };
    }
    
    /**
     * 调整画布大小
     * @param {number} width - 新宽度
     * @param {number} height - 新高度
     */
    resize(width, height) {
        this.canvas.width = width;
        this.canvas.height = height;
        this.width = width;
        this.height = height;
        
        this.setupHighDPI();
        console.log(`Renderer resized to ${width}x${height}`);
    }
    
    /**
     * 截屏
     * @returns {string} 图像数据URL
     */
    takeScreenshot() {
        return this.canvas.toDataURL('image/png');
    }
}

export default Renderer;