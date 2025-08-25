/**
 * 输入管理器类
 * 处理键盘、鼠标和触屏输入事件
 */
class InputManager {
    constructor() {
        // 键盘状态
        this.keys = new Map();
        this.keysPressed = new Set();
        this.keysReleased = new Set();
        
        // 鼠标状态
        this.mouse = {
            x: 0,
            y: 0,
            deltaX: 0,
            deltaY: 0,
            leftButton: false,
            rightButton: false,
            middleButton: false,
            wheel: 0
        };
        
        this.mousePressed = new Set();
        this.mouseReleased = new Set();
        
        // 触屏状态
        this.touches = new Map();
        this.touchStarted = new Set();
        this.touchEnded = new Set();
        
        // 游戏手柄状态
        this.gamepads = new Map();
        
        // 输入绑定
        this.keyBindings = new Map();
        this.actionCallbacks = new Map();
        
        // 事件监听器状态
        this.isListening = false;
        
        // 绑定事件处理函数
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleKeyUp = this.handleKeyUp.bind(this);
        this.handleMouseDown = this.handleMouseDown.bind(this);
        this.handleMouseUp = this.handleMouseUp.bind(this);
        this.handleMouseMove = this.handleMouseMove.bind(this);
        this.handleMouseWheel = this.handleMouseWheel.bind(this);
        this.handleTouchStart = this.handleTouchStart.bind(this);
        this.handleTouchMove = this.handleTouchMove.bind(this);
        this.handleTouchEnd = this.handleTouchEnd.bind(this);
        this.handleGamepadConnected = this.handleGamepadConnected.bind(this);
        this.handleGamepadDisconnected = this.handleGamepadDisconnected.bind(this);
        
        // 设置默认按键绑定
        this.setupDefaultBindings();
    }
    
    /**
     * 设置默认按键绑定
     */
    setupDefaultBindings() {
        // 移动控制
        this.bindKey('KeyW', 'moveUp');
        this.bindKey('ArrowUp', 'moveUp');
        this.bindKey('KeyS', 'moveDown');
        this.bindKey('ArrowDown', 'moveDown');
        this.bindKey('KeyA', 'moveLeft');
        this.bindKey('ArrowLeft', 'moveLeft');
        this.bindKey('KeyD', 'moveRight');
        this.bindKey('ArrowRight', 'moveRight');
        
        // 射击控制
        this.bindKey('Space', 'shoot');
        
        // 游戏控制
        this.bindKey('KeyP', 'pause');
        this.bindKey('Escape', 'menu');
        this.bindKey('KeyR', 'restart');
        
        // 调试控制
        this.bindKey('F1', 'toggleDebug');
        this.bindKey('F2', 'toggleFPS');
    }
    
    /**
     * 开始监听输入事件
     * @param {HTMLElement} element - 监听的DOM元素，默认为document
     */
    startListening(element = document) {
        if (this.isListening) {
            console.warn('InputManager is already listening');
            return;
        }
        
        this.targetElement = element;
        
        // 键盘事件
        document.addEventListener('keydown', this.handleKeyDown);
        document.addEventListener('keyup', this.handleKeyUp);
        
        // 鼠标事件
        element.addEventListener('mousedown', this.handleMouseDown);
        element.addEventListener('mouseup', this.handleMouseUp);
        element.addEventListener('mousemove', this.handleMouseMove);
        element.addEventListener('wheel', this.handleMouseWheel);
        
        // 触屏事件
        element.addEventListener('touchstart', this.handleTouchStart, { passive: false });
        element.addEventListener('touchmove', this.handleTouchMove, { passive: false });
        element.addEventListener('touchend', this.handleTouchEnd, { passive: false });
        
        // 游戏手柄事件
        window.addEventListener('gamepadconnected', this.handleGamepadConnected);
        window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
        
        this.isListening = true;
        console.log('InputManager started listening');
    }
    
    /**
     * 停止监听输入事件
     */
    stopListening() {
        if (!this.isListening) {
            console.warn('InputManager is not listening');
            return;
        }
        
        // 移除键盘事件
        document.removeEventListener('keydown', this.handleKeyDown);
        document.removeEventListener('keyup', this.handleKeyUp);
        
        // 移除鼠标事件
        if (this.targetElement) {
            this.targetElement.removeEventListener('mousedown', this.handleMouseDown);
            this.targetElement.removeEventListener('mouseup', this.handleMouseUp);
            this.targetElement.removeEventListener('mousemove', this.handleMouseMove);
            this.targetElement.removeEventListener('wheel', this.handleMouseWheel);
            
            // 移除触屏事件
            this.targetElement.removeEventListener('touchstart', this.handleTouchStart);
            this.targetElement.removeEventListener('touchmove', this.handleTouchMove);
            this.targetElement.removeEventListener('touchend', this.handleTouchEnd);
        }
        
        // 移除游戏手柄事件
        window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
        window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
        
        this.isListening = false;
        console.log('InputManager stopped listening');
    }
    
    /**
     * 更新输入状态（每帧调用）
     */
    update() {
        // 清空本帧的按键状态
        this.keysPressed.clear();
        this.keysReleased.clear();
        this.mousePressed.clear();
        this.mouseReleased.clear();
        this.touchStarted.clear();
        this.touchEnded.clear();
        
        // 重置鼠标移动增量
        this.mouse.deltaX = 0;
        this.mouse.deltaY = 0;
        this.mouse.wheel = 0;
        
        // 更新游戏手柄状态
        this.updateGamepads();
    }
    
    /**
     * 绑定按键到动作
     * @param {string} key - 按键代码
     * @param {string} action - 动作名称
     */
    bindKey(key, action) {
        this.keyBindings.set(key, action);
    }
    
    /**
     * 解绑按键
     * @param {string} key - 按键代码
     */
    unbindKey(key) {
        this.keyBindings.delete(key);
    }
    
    /**
     * 设置动作回调
     * @param {string} action - 动作名称
     * @param {Function} callback - 回调函数
     */
    setActionCallback(action, callback) {
        this.actionCallbacks.set(action, callback);
    }
    
    /**
     * 移除动作回调
     * @param {string} action - 动作名称
     */
    removeActionCallback(action) {
        this.actionCallbacks.delete(action);
    }
    
    /**
     * 检查按键是否被按下
     * @param {string} key - 按键代码
     * @returns {boolean} 是否被按下
     */
    isKeyDown(key) {
        return this.keys.get(key) || false;
    }
    
    /**
     * 检查按键是否刚被按下
     * @param {string} key - 按键代码
     * @returns {boolean} 是否刚被按下
     */
    isKeyPressed(key) {
        return this.keysPressed.has(key);
    }
    
    /**
     * 检查按键是否刚被释放
     * @param {string} key - 按键代码
     * @returns {boolean} 是否刚被释放
     */
    isKeyReleased(key) {
        return this.keysReleased.has(key);
    }
    
    /**
     * 检查动作是否处于激活状态
     * @param {string} action - 动作名称
     * @returns {boolean} 是否激活
     */
    isActionActive(action) {
        for (const [key, boundAction] of this.keyBindings) {
            if (boundAction === action && this.isKeyDown(key)) {
                return true;
            }
        }
        return false;
    }
    
    /**
     * 检查动作是否刚被触发
     * @param {string} action - 动作名称
     * @returns {boolean} 是否刚被触发
     */
    isActionPressed(action) {
        for (const [key, boundAction] of this.keyBindings) {
            if (boundAction === action && this.isKeyPressed(key)) {
                return true;
            }
        }
        return false;
    }
    
    /**
     * 获取鼠标位置
     * @returns {Object} 鼠标坐标 {x, y}
     */
    getMousePosition() {
        return { x: this.mouse.x, y: this.mouse.y };
    }
    
    /**
     * 获取鼠标移动增量
     * @returns {Object} 鼠标移动增量 {deltaX, deltaY}
     */
    getMouseDelta() {
        return { deltaX: this.mouse.deltaX, deltaY: this.mouse.deltaY };
    }
    
    /**
     * 检查鼠标按钮是否被按下
     * @param {number} button - 鼠标按钮（0=左键, 1=中键, 2=右键）
     * @returns {boolean} 是否被按下
     */
    isMouseButtonDown(button) {
        switch (button) {
            case 0: return this.mouse.leftButton;
            case 1: return this.mouse.middleButton;
            case 2: return this.mouse.rightButton;
            default: return false;
        }
    }
    
    /**
     * 获取触摸点信息
     * @param {number} id - 触摸点ID
     * @returns {Object|null} 触摸点信息
     */
    getTouch(id) {
        return this.touches.get(id) || null;
    }
    
    /**
     * 获取所有触摸点
     * @returns {Array} 触摸点数组
     */
    getAllTouches() {
        return Array.from(this.touches.values());
    }
    
    /**
     * 键盘按下事件处理
     * @param {KeyboardEvent} event - 键盘事件
     */
    handleKeyDown(event) {
        const key = event.code;
        
        if (!this.keys.get(key)) {
            this.keysPressed.add(key);
            this.keys.set(key, true);
            
            // 触发动作回调
            const action = this.keyBindings.get(key);
            if (action) {
                const callback = this.actionCallbacks.get(action);
                if (callback) {
                    callback('keydown', action, key);
                }
            }
        }
        
        // 阻止某些按键的默认行为
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
            event.preventDefault();
        }
    }
    
    /**
     * 键盘释放事件处理
     * @param {KeyboardEvent} event - 键盘事件
     */
    handleKeyUp(event) {
        const key = event.code;
        
        if (this.keys.get(key)) {
            this.keysReleased.add(key);
            this.keys.set(key, false);
            
            // 触发动作回调
            const action = this.keyBindings.get(key);
            if (action) {
                const callback = this.actionCallbacks.get(action);
                if (callback) {
                    callback('keyup', action, key);
                }
            }
        }
    }
    
    /**
     * 鼠标按下事件处理
     * @param {MouseEvent} event - 鼠标事件
     */
    handleMouseDown(event) {
        this.updateMousePosition(event);
        this.mousePressed.add(event.button);
        
        switch (event.button) {
            case 0: this.mouse.leftButton = true; break;
            case 1: this.mouse.middleButton = true; break;
            case 2: this.mouse.rightButton = true; break;
        }
        
        event.preventDefault();
    }
    
    /**
     * 鼠标释放事件处理
     * @param {MouseEvent} event - 鼠标事件
     */
    handleMouseUp(event) {
        this.updateMousePosition(event);
        this.mouseReleased.add(event.button);
        
        switch (event.button) {
            case 0: this.mouse.leftButton = false; break;
            case 1: this.mouse.middleButton = false; break;
            case 2: this.mouse.rightButton = false; break;
        }
    }
    
    /**
     * 鼠标移动事件处理
     * @param {MouseEvent} event - 鼠标事件
     */
    handleMouseMove(event) {
        const oldX = this.mouse.x;
        const oldY = this.mouse.y;
        
        this.updateMousePosition(event);
        
        this.mouse.deltaX = this.mouse.x - oldX;
        this.mouse.deltaY = this.mouse.y - oldY;
    }
    
    /**
     * 鼠标滚轮事件处理
     * @param {WheelEvent} event - 滚轮事件
     */
    handleMouseWheel(event) {
        this.mouse.wheel = event.deltaY;
        event.preventDefault();
    }
    
    /**
     * 更新鼠标位置
     * @param {MouseEvent} event - 鼠标事件
     */
    updateMousePosition(event) {
        const rect = this.targetElement.getBoundingClientRect();
        this.mouse.x = event.clientX - rect.left;
        this.mouse.y = event.clientY - rect.top;
    }
    
    /**
     * 触摸开始事件处理
     * @param {TouchEvent} event - 触摸事件
     */
    handleTouchStart(event) {
        for (const touch of event.changedTouches) {
            const touchInfo = this.createTouchInfo(touch);
            this.touches.set(touch.identifier, touchInfo);
            this.touchStarted.add(touch.identifier);
        }
        
        event.preventDefault();
    }
    
    /**
     * 触摸移动事件处理
     * @param {TouchEvent} event - 触摸事件
     */
    handleTouchMove(event) {
        for (const touch of event.changedTouches) {
            const existing = this.touches.get(touch.identifier);
            if (existing) {
                const newTouchInfo = this.createTouchInfo(touch);
                newTouchInfo.deltaX = newTouchInfo.x - existing.x;
                newTouchInfo.deltaY = newTouchInfo.y - existing.y;
                this.touches.set(touch.identifier, newTouchInfo);
            }
        }
        
        event.preventDefault();
    }
    
    /**
     * 触摸结束事件处理
     * @param {TouchEvent} event - 触摸事件
     */
    handleTouchEnd(event) {
        for (const touch of event.changedTouches) {
            this.touches.delete(touch.identifier);
            this.touchEnded.add(touch.identifier);
        }
        
        event.preventDefault();
    }
    
    /**
     * 创建触摸信息对象
     * @param {Touch} touch - 触摸对象
     * @returns {Object} 触摸信息
     */
    createTouchInfo(touch) {
        const rect = this.targetElement.getBoundingClientRect();
        return {
            id: touch.identifier,
            x: touch.clientX - rect.left,
            y: touch.clientY - rect.top,
            deltaX: 0,
            deltaY: 0,
            force: touch.force || 0
        };
    }
    
    /**
     * 游戏手柄连接事件处理
     * @param {GamepadEvent} event - 游戏手柄事件
     */
    handleGamepadConnected(event) {
        this.gamepads.set(event.gamepad.index, {
            id: event.gamepad.id,
            index: event.gamepad.index,
            buttons: new Array(event.gamepad.buttons.length).fill(false),
            axes: new Array(event.gamepad.axes.length).fill(0)
        });
        
        console.log(`Gamepad connected: ${event.gamepad.id}`);
    }
    
    /**
     * 游戏手柄断开事件处理
     * @param {GamepadEvent} event - 游戏手柄事件
     */
    handleGamepadDisconnected(event) {
        this.gamepads.delete(event.gamepad.index);
        console.log(`Gamepad disconnected: ${event.gamepad.id}`);
    }
    
    /**
     * 更新游戏手柄状态
     */
    updateGamepads() {
        const gamepads = navigator.getGamepads();
        
        for (let i = 0; i < gamepads.length; i++) {
            const gamepad = gamepads[i];
            if (gamepad && this.gamepads.has(i)) {
                const stored = this.gamepads.get(i);
                
                // 更新按钮状态
                for (let j = 0; j < gamepad.buttons.length; j++) {
                    stored.buttons[j] = gamepad.buttons[j].pressed;
                }
                
                // 更新摇杆状态
                for (let j = 0; j < gamepad.axes.length; j++) {
                    stored.axes[j] = gamepad.axes[j];
                }
            }
        }
    }
    
    /**
     * 获取游戏手柄状态
     * @param {number} index - 游戏手柄索引
     * @returns {Object|null} 游戏手柄状态
     */
    getGamepad(index) {
        return this.gamepads.get(index) || null;
    }
    
    /**
     * 清理输入管理器
     */
    cleanup() {
        this.stopListening();
        
        // 清空所有状态
        this.keys.clear();
        this.keysPressed.clear();
        this.keysReleased.clear();
        this.mousePressed.clear();
        this.mouseReleased.clear();
        this.touches.clear();
        this.touchStarted.clear();
        this.touchEnded.clear();
        this.gamepads.clear();
        this.keyBindings.clear();
        this.actionCallbacks.clear();
        
        console.log('InputManager cleaned up');
    }
}

export default InputManager;