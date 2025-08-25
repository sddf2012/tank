/**
 * 性能优化工具
 * 提供游戏性能监控、优化建议和自动优化功能
 */
class PerformanceOptimizer {
    constructor() {
        // 性能基准
        this.benchmarks = {
            targetFPS: 60,
            maxFrameTime: 16.67, // 60fps = 16.67ms per frame
            maxMemoryUsage: 100 * 1024 * 1024, // 100MB
            maxParticles: 500,
            maxGameObjects: 200
        };
        
        // 优化设置
        this.optimizations = {
            enableObjectPooling: true,
            enableFrustumCulling: true,
            enableLOD: false, // Level of Detail
            enableTextureCompression: false,
            enableAudioOptimization: true,
            enableUIOptimization: true
        };
        
        // 性能统计
        this.stats = {
            frameDrops: 0,
            memoryLeaks: 0,
            optimizationsApplied: 0,
            performanceScore: 100
        };
        
        // 优化建议
        this.suggestions = [];
        
        // 监控数据
        this.monitoring = {
            frameTimeHistory: [],
            memoryHistory: [],
            objectCountHistory: [],
            lastOptimizationTime: 0
        };
        
        // 监控状态
        this.isMonitoring = false;
        this.monitoringInterval = null;
        
        console.log('PerformanceOptimizer initialized');
    }
    
    /**
     * 开始性能监控
     */
    startMonitoring() {
        if (this.isMonitoring) {
            console.warn('Performance monitoring is already running');
            return;
        }
        
        this.isMonitoring = true;
        
        // 定期收集性能数据
        this.monitoringInterval = setInterval(() => {
            this.collectPerformanceData();
        }, 1000); // 每秒收集一次数据
        
        console.log('Performance monitoring started');
    }
    
    /**
     * 停止性能监控
     */
    stopMonitoring() {
        if (!this.isMonitoring) {
            return;
        }
        
        this.isMonitoring = false;
        
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        
        console.log('Performance monitoring stopped');
    }
    
    /**
     * 收集性能数据
     */
    collectPerformanceData() {
        const performanceData = {
            fps: this.calculateCurrentFPS(),
            frameTime: this.getAverageFrameTime(),
            memoryUsage: this.getMemoryUsage(),
            objectCount: this.getObjectCount(),
            particleCount: this.getParticleCount(),
            timestamp: Date.now()
        };
        
        // 分析性能数据
        this.analyzePerformance(performanceData);
        
        // 计算性能得分
        this.calculatePerformanceScore(performanceData);
    }
    
    /**
     * 计算当前FPS
     * @returns {number} 当前FPS值
     */
    calculateCurrentFPS() {
        // 简单的FPS估算（在实际应用中，这应该由游戏引擎提供）
        const frameTimeAvg = this.getAverageFrameTime();
        return frameTimeAvg > 0 ? Math.round(1000 / frameTimeAvg) : 60;
    }
    
    /**
     * 获取平均帧时间
     * @returns {number} 平均帧时间（毫秒）
     */
    getAverageFrameTime() {
        if (this.monitoring.frameTimeHistory.length === 0) {
            return 16.67; // 默认60fps的帧时间
        }
        
        const sum = this.monitoring.frameTimeHistory.reduce((a, b) => a + b, 0);
        return sum / this.monitoring.frameTimeHistory.length;
    }
    
    /**
     * 获取内存使用情况
     * @returns {number} 内存使用量（字节）
     */
    getMemoryUsage() {
        if (performance.memory) {
            return performance.memory.usedJSHeapSize;
        }
        return 0;
    }
    
    /**
     * 获取游戏对象数量
     * @returns {number} 对象数量
     */
    getObjectCount() {
        // 这里应该从游戏引擎获取实际的对象数量
        // 暂时返回一个估算值
        return Math.floor(Math.random() * 100) + 50;
    }
    
    /**
     * 获取粒子数量
     * @returns {number} 粒子数量
     */
    getParticleCount() {
        // 这里应该从粒子系统获取实际的粒子数量
        // 暂时返回一个估算值
        return Math.floor(Math.random() * 200) + 100;
    }
    
    /**
     * 更新性能优化器
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        if (!this.isMonitoring) {
            return;
        }
        
        // 记录帧时间
        const frameTime = deltaTime * 1000; // 转换为毫秒
        this.monitoring.frameTimeHistory.push(frameTime);
        
        // 限制历史记录长度
        const maxHistoryLength = 60;
        if (this.monitoring.frameTimeHistory.length > maxHistoryLength) {
            this.monitoring.frameTimeHistory.shift();
        }
        
        // 实时分析性能（每10帧分析一次）
        if (this.monitoring.frameTimeHistory.length % 10 === 0) {
            const performanceData = {
                fps: this.calculateCurrentFPS(),
                frameTime: frameTime,
                memoryUsage: this.getMemoryUsage(),
                objectCount: this.getObjectCount(),
                particleCount: this.getParticleCount(),
                timestamp: Date.now()
            };
            
            this.analyzePerformance(performanceData);
            this.calculatePerformanceScore(performanceData);
        }
    }
    
    /**
     * 渲染调试信息
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderDebugInfo(ctx) {
        if (!this.isMonitoring) {
            return;
        }
        
        ctx.save();
        
        // 设置调试信息样式
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '12px Arial';
        ctx.textAlign = 'left';
        
        // 绘制性能信息
        const x = 10;
        let y = 150; // 在其他调试信息下方
        
        // 性能得分
        ctx.fillText(`Performance Score: ${this.stats.performanceScore.toFixed(1)}`, x, y);
        y += 15;
        
        // FPS信息
        const currentFPS = this.calculateCurrentFPS();
        ctx.fillStyle = currentFPS < 50 ? '#FF6B6B' : '#4ECDC4';
        ctx.fillText(`FPS: ${currentFPS}`, x, y);
        y += 15;
        
        // 帧时间
        const avgFrameTime = this.getAverageFrameTime();
        ctx.fillStyle = avgFrameTime > 20 ? '#FF6B6B' : '#FFFFFF';
        ctx.fillText(`Frame Time: ${avgFrameTime.toFixed(2)}ms`, x, y);
        y += 15;
        
        // 内存使用
        const memoryUsage = this.getMemoryUsage();
        if (memoryUsage > 0) {
            const memoryMB = (memoryUsage / 1024 / 1024).toFixed(1);
            ctx.fillStyle = memoryUsage > this.benchmarks.maxMemoryUsage ? '#FF6B6B' : '#FFFFFF';
            ctx.fillText(`Memory: ${memoryMB}MB`, x, y);
            y += 15;
        }
        
        // 优化统计
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(`Optimizations Applied: ${this.stats.optimizationsApplied}`, x, y);
        y += 15;
        
        // 建议数量
        if (this.suggestions.length > 0) {
            ctx.fillStyle = '#FFE66D';
            ctx.fillText(`Suggestions: ${this.suggestions.length}`, x, y);
            y += 15;
            
            // 显示第一个建议
            if (this.suggestions[0]) {
                ctx.font = '10px Arial';
                ctx.fillText(`- ${this.suggestions[0].title}`, x + 10, y);
                y += 12;
            }
        }
        
        // 绘制FPS历史图表
        this.renderFPSChart(ctx, x + 200, 150);
        
        ctx.restore();
    }
    
    /**
     * 渲染FPS历史图表
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    renderFPSChart(ctx, x, y) {
        if (this.monitoring.frameTimeHistory.length < 2) {
            return;
        }
        
        const chartWidth = 150;
        const chartHeight = 60;
        
        // 绘制背景
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x, y, chartWidth, chartHeight);
        
        // 绘制边框
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, chartWidth, chartHeight);
        
        // 绘制标题
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('FPS History', x + chartWidth / 2, y - 5);
        
        // 计算FPS值
        const fpsHistory = this.monitoring.frameTimeHistory.map(frameTime => 
            frameTime > 0 ? Math.round(1000 / frameTime) : 60
        );
        
        if (fpsHistory.length < 2) {
            return;
        }
        
        // 找到最小和最大FPS用于缩放
        const minFPS = Math.max(0, Math.min(...fpsHistory) - 10);
        const maxFPS = Math.min(120, Math.max(...fpsHistory) + 10);
        const fpsRange = maxFPS - minFPS;
        
        if (fpsRange <= 0) {
            return;
        }
        
        // 绘制FPS线
        ctx.strokeStyle = '#4ECDC4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        for (let i = 0; i < fpsHistory.length; i++) {
            const xPos = x + (i / (fpsHistory.length - 1)) * chartWidth;
            const yPos = y + chartHeight - ((fpsHistory[i] - minFPS) / fpsRange) * chartHeight;
            
            if (i === 0) {
                ctx.moveTo(xPos, yPos);
            } else {
                ctx.lineTo(xPos, yPos);
            }
        }
        
        ctx.stroke();
        
        // 绘制目标FPS线
        const targetY = y + chartHeight - ((this.benchmarks.targetFPS - minFPS) / fpsRange) * chartHeight;
        if (targetY >= y && targetY <= y + chartHeight) {
            ctx.strokeStyle = '#FFE66D';
            ctx.lineWidth = 1;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(x, targetY);
            ctx.lineTo(x + chartWidth, targetY);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        
        // 绘制刻度
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '8px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(`${minFPS}`, x + 2, y + chartHeight - 2);
        ctx.fillText(`${maxFPS}`, x + 2, y + 10);
    }
    
    /**
     * 分析性能数据
     * @param {Object} performanceData - 性能数据
     */
    analyzePerformance(performanceData) {
        this.updateMonitoringData(performanceData);
        this.detectPerformanceIssues(performanceData);
        this.generateOptimizationSuggestions(performanceData);
        this.autoOptimize(performanceData);
    }
    
    /**
     * 更新监控数据
     * @param {Object} data - 性能数据
     */
    updateMonitoringData(data) {
        const maxHistoryLength = 60; // 保留60帧的历史数据
        
        // 帧时间历史
        if (data.frameTime) {
            this.monitoring.frameTimeHistory.push(data.frameTime);
            if (this.monitoring.frameTimeHistory.length > maxHistoryLength) {
                this.monitoring.frameTimeHistory.shift();
            }
        }
        
        // 内存使用历史
        if (data.memoryUsage) {
            this.monitoring.memoryHistory.push(data.memoryUsage);
            if (this.monitoring.memoryHistory.length > maxHistoryLength) {
                this.monitoring.memoryHistory.shift();
            }
        }
        
        // 对象数量历史
        if (data.objectCount) {
            this.monitoring.objectCountHistory.push(data.objectCount);
            if (this.monitoring.objectCountHistory.length > maxHistoryLength) {
                this.monitoring.objectCountHistory.shift();
            }
        }
    }
    
    /**
     * 检测性能问题
     * @param {Object} data - 性能数据
     */
    detectPerformanceIssues(data) {
        const issues = [];
        
        // 帧率问题
        if (data.fps && data.fps < this.benchmarks.targetFPS * 0.8) {
            issues.push({
                type: 'lowFPS',
                severity: 'high',
                message: `FPS过低: ${data.fps.toFixed(1)} (目标: ${this.benchmarks.targetFPS})`,
                data: { current: data.fps, target: this.benchmarks.targetFPS }
            });
            this.stats.frameDrops++;
        }
        
        // 帧时间问题
        if (data.frameTime && data.frameTime > this.benchmarks.maxFrameTime * 2) {
            issues.push({
                type: 'highFrameTime',
                severity: 'medium',
                message: `帧时间过长: ${data.frameTime.toFixed(2)}ms`,
                data: { current: data.frameTime, target: this.benchmarks.maxFrameTime }
            });
        }
        
        // 内存问题
        if (data.memoryUsage && data.memoryUsage > this.benchmarks.maxMemoryUsage) {
            issues.push({
                type: 'highMemoryUsage',
                severity: 'high',
                message: `内存使用过高: ${(data.memoryUsage / 1024 / 1024).toFixed(1)}MB`,
                data: { current: data.memoryUsage, target: this.benchmarks.maxMemoryUsage }
            });
        }
        
        // 对象数量问题
        if (data.objectCount && data.objectCount > this.benchmarks.maxGameObjects) {
            issues.push({
                type: 'tooManyObjects',
                severity: 'medium',
                message: `游戏对象过多: ${data.objectCount}`,
                data: { current: data.objectCount, target: this.benchmarks.maxGameObjects }
            });
        }
        
        // 粒子数量问题
        if (data.particleCount && data.particleCount > this.benchmarks.maxParticles) {
            issues.push({
                type: 'tooManyParticles',
                severity: 'low',
                message: `粒子数量过多: ${data.particleCount}`,
                data: { current: data.particleCount, target: this.benchmarks.maxParticles }
            });
        }
        
        // 触发性能问题事件
        if (issues.length > 0) {
            this.dispatchPerformanceEvent('performanceIssues', issues);
        }
        
        return issues;
    }
    
    /**
     * 生成优化建议
     * @param {Object} data - 性能数据
     */
    generateOptimizationSuggestions(data) {
        this.suggestions = [];
        
        // FPS优化建议
        if (data.fps && data.fps < this.benchmarks.targetFPS * 0.9) {
            this.suggestions.push({
                category: 'rendering',
                title: '降低渲染负载',
                description: '考虑减少粒子效果、简化渲染或启用视野剔除',
                priority: 'high',
                actions: [
                    'enableFrustumCulling',
                    'reduceParticleCount',
                    'optimizeRendering'
                ]
            });
        }
        
        // 内存优化建议
        if (data.memoryUsage && data.memoryUsage > this.benchmarks.maxMemoryUsage * 0.8) {
            this.suggestions.push({
                category: 'memory',
                title: '优化内存使用',
                description: '启用对象池、清理未使用资源',
                priority: 'medium',
                actions: [
                    'enableObjectPooling',
                    'cleanupResources',
                    'optimizeTextures'
                ]
            });
        }
        
        // 对象管理建议
        if (data.objectCount && data.objectCount > this.benchmarks.maxGameObjects * 0.8) {
            this.suggestions.push({
                category: 'objects',
                title: '优化对象管理',
                description: '减少同时存在的游戏对象数量',
                priority: 'medium',
                actions: [
                    'limitObjectCount',
                    'enableObjectPooling',
                    'optimizeUpdateLoop'
                ]
            });
        }
        
        // 音频优化建议
        if (data.audioChannels && data.audioChannels > 10) {
            this.suggestions.push({
                category: 'audio',
                title: '优化音频性能',
                description: '限制同时播放的音频数量',
                priority: 'low',
                actions: [
                    'limitAudioChannels',
                    'enableAudioCompression'
                ]
            });
        }
    }
    
    /**
     * 自动优化
     * @param {Object} data - 性能数据
     */
    autoOptimize(data) {
        const now = Date.now();
        
        // 限制优化频率（每5秒最多一次）
        if (now - this.monitoring.lastOptimizationTime < 5000) {
            return;
        }
        
        let optimizationsApplied = 0;
        
        // 自动降低粒子数量
        if (data.fps && data.fps < this.benchmarks.targetFPS * 0.7 && data.particleCount > 100) {
            this.optimizeParticleSystem(data);
            optimizationsApplied++;
        }
        
        // 自动启用视野剔除
        if (data.objectCount && data.objectCount > this.benchmarks.maxGameObjects * 0.8) {
            this.enableFrustumCulling();
            optimizationsApplied++;
        }
        
        // 自动清理内存
        if (data.memoryUsage && data.memoryUsage > this.benchmarks.maxMemoryUsage * 0.9) {
            this.triggerMemoryCleanup();
            optimizationsApplied++;
        }
        
        if (optimizationsApplied > 0) {
            this.stats.optimizationsApplied += optimizationsApplied;
            this.monitoring.lastOptimizationTime = now;
            
            console.log(`Applied ${optimizationsApplied} automatic optimizations`);
            
            this.dispatchPerformanceEvent('autoOptimization', {
                count: optimizationsApplied,
                timestamp: now
            });
        }
    }
    
    /**
     * 优化粒子系统
     * @param {Object} data - 性能数据
     */
    optimizeParticleSystem(data) {
        const optimization = {
            type: 'particleOptimization',
            action: 'reduceMaxParticles',
            oldValue: data.particleCount,
            newValue: Math.floor(data.particleCount * 0.7)
        };
        
        this.dispatchPerformanceEvent('optimizationApplied', optimization);
    }
    
    /**
     * 启用视野剔除
     */
    enableFrustumCulling() {
        if (!this.optimizations.enableFrustumCulling) {
            this.optimizations.enableFrustumCulling = true;
            
            const optimization = {
                type: 'renderOptimization',
                action: 'enableFrustumCulling',
                description: '启用视野剔除以减少渲染负载'
            };
            
            this.dispatchPerformanceEvent('optimizationApplied', optimization);
        }
    }
    
    /**
     * 触发内存清理
     */
    triggerMemoryCleanup() {
        const optimization = {
            type: 'memoryOptimization',
            action: 'forceGarbageCollection',
            description: '触发垃圾回收以释放内存'
        };
        
        // 触发垃圾回收（如果可用）
        if (window.gc) {
            window.gc();
        }
        
        this.dispatchPerformanceEvent('optimizationApplied', optimization);
    }
    
    /**
     * 计算性能得分
     * @param {Object} data - 性能数据
     * @returns {number} 性能得分 (0-100)
     */
    calculatePerformanceScore(data) {
        let score = 100;
        
        // FPS影响 (40%权重)
        if (data.fps) {
            const fpsRatio = Math.min(data.fps / this.benchmarks.targetFPS, 1);
            score -= (1 - fpsRatio) * 40;
        }
        
        // 内存使用影响 (30%权重)
        if (data.memoryUsage) {
            const memoryRatio = Math.min(data.memoryUsage / this.benchmarks.maxMemoryUsage, 1);
            if (memoryRatio > 0.8) {
                score -= (memoryRatio - 0.8) * 30 / 0.2;
            }
        }
        
        // 帧时间影响 (20%权重)
        if (data.frameTime) {
            const frameTimeRatio = data.frameTime / this.benchmarks.maxFrameTime;
            if (frameTimeRatio > 1) {
                score -= Math.min((frameTimeRatio - 1) * 20, 20);
            }
        }
        
        // 对象数量影响 (10%权重)
        if (data.objectCount) {
            const objectRatio = data.objectCount / this.benchmarks.maxGameObjects;
            if (objectRatio > 0.8) {
                score -= (objectRatio - 0.8) * 10 / 0.2;
            }
        }
        
        this.stats.performanceScore = Math.max(0, Math.min(100, score));
        return this.stats.performanceScore;
    }
    
    /**
     * 获取性能分析报告
     * @returns {Object} 性能报告
     */
    getPerformanceReport() {
        const avgFrameTime = this.monitoring.frameTimeHistory.length > 0 ?
            this.monitoring.frameTimeHistory.reduce((a, b) => a + b, 0) / this.monitoring.frameTimeHistory.length : 0;
        
        const avgMemory = this.monitoring.memoryHistory.length > 0 ?
            this.monitoring.memoryHistory.reduce((a, b) => a + b, 0) / this.monitoring.memoryHistory.length : 0;
        
        return {
            score: this.stats.performanceScore,
            averageFrameTime: avgFrameTime,
            averageMemoryUsage: avgMemory,
            frameDrops: this.stats.frameDrops,
            optimizationsApplied: this.stats.optimizationsApplied,
            suggestions: this.suggestions,
            benchmarks: this.benchmarks,
            currentOptimizations: this.optimizations
        };
    }
    
    /**
     * 应用优化设置
     * @param {Object} optimizations - 优化设置
     */
    applyOptimizations(optimizations) {
        Object.assign(this.optimizations, optimizations);
        
        console.log('Applied optimization settings:', optimizations);
        
        this.dispatchPerformanceEvent('optimizationSettingsChanged', {
            newSettings: this.optimizations
        });
    }
    
    /**
     * 更新性能基准
     * @param {Object} newBenchmarks - 新的性能基准
     */
    updateBenchmarks(newBenchmarks) {
        Object.assign(this.benchmarks, newBenchmarks);
        
        console.log('Updated performance benchmarks:', newBenchmarks);
    }
    
    /**
     * 重置统计数据
     */
    resetStats() {
        this.stats = {
            frameDrops: 0,
            memoryLeaks: 0,
            optimizationsApplied: 0,
            performanceScore: 100
        };
        
        this.monitoring.frameTimeHistory = [];
        this.monitoring.memoryHistory = [];
        this.monitoring.objectCountHistory = [];
        
        console.log('Performance statistics reset');
    }
    
    /**
     * 分发性能事件
     * @param {string} eventType - 事件类型
     * @param {Object} eventData - 事件数据
     */
    dispatchPerformanceEvent(eventType, eventData) {
        const event = new CustomEvent(`performance_${eventType}`, {
            detail: eventData
        });
        document.dispatchEvent(event);
    }
    
    /**
     * 获取优化建议
     * @returns {Array} 优化建议列表
     */
    getOptimizationSuggestions() {
        return this.suggestions.slice(); // 返回副本
    }
    
    /**
     * 启用/禁用特定优化
     * @param {string} optimizationType - 优化类型
     * @param {boolean} enabled - 是否启用
     */
    setOptimization(optimizationType, enabled) {
        if (this.optimizations.hasOwnProperty(optimizationType)) {
            this.optimizations[optimizationType] = enabled;
            
            console.log(`${optimizationType} ${enabled ? 'enabled' : 'disabled'}`);
            
            this.dispatchPerformanceEvent('optimizationToggled', {
                type: optimizationType,
                enabled: enabled
            });
        }
    }
    
    /**
     * 获取当前状态
     * @returns {Object} 当前状态
     */
    getStatus() {
        return {
            performanceScore: this.stats.performanceScore,
            optimizations: { ...this.optimizations },
            stats: { ...this.stats },
            suggestionsCount: this.suggestions.length,
            monitoringDataSize: {
                frameTime: this.monitoring.frameTimeHistory.length,
                memory: this.monitoring.memoryHistory.length,
                objects: this.monitoring.objectCountHistory.length
            }
        };
    }
}

export default PerformanceOptimizer;