const TimerManager = {
    activeTimers: [],
    timerInterval: null,
    maxTimers: 5,
    tickInterval: 100,

    init() {
        this.activeTimers = [];
        this.startGlobalTimer();
    },

    startGlobalTimer() {
        if (this.timerInterval) return;

        this.timerInterval = setInterval(() => {
            this.activeTimers.forEach(timer => {
                if (timer.status === 'running' && timer.remainingMs > 0) {
                    timer.remainingMs -= this.tickInterval;

                    if (timer.remainingMs <= 0) {
                        timer.remainingMs = 0;
                        timer.status = 'completed';
                        timer.completedAt = Date.now();
                        this.onTimerComplete(timer);
                    }
                }
            });

            if (typeof App !== 'undefined' && App.updateTimerDisplay) {
                App.updateTimerDisplay();
            }
        }, this.tickInterval);
    },

    addTimer(food, hotpotType, texture) {
        if (this.activeTimers.length >= this.maxTimers) {
            return null;
        }

        const cookingTimeMs = Store.calculateCookingTime(food, hotpotType, texture);

        const timer = {
            id: `timer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            foodId: food.id,
            foodName: food.name,
            foodIcon: food.icon,
            hotpotTypeId: hotpotType.id,
            texture: texture,
            totalMs: cookingTimeMs,
            remainingMs: cookingTimeMs,
            status: 'idle',
            startedAt: null,
            completedAt: null,
            createdAt: Date.now()
        };

        this.activeTimers.push(timer);
        return timer;
    },

    startTimer(timerId) {
        const timer = this.activeTimers.find(t => t.id === timerId);
        if (!timer || timer.status === 'completed') return;

        timer.status = 'running';
        timer.startedAt = Date.now();
    },

    pauseTimer(timerId) {
        const timer = this.activeTimers.find(t => t.id === timerId);
        if (!timer || timer.status !== 'running') return;

        timer.status = 'paused';
    },

    resumeTimer(timerId) {
        const timer = this.activeTimers.find(t => t.id === timerId);
        if (!timer || timer.status !== 'paused') return;

        timer.status = 'running';
    },

    resetTimer(timerId) {
        const timer = this.activeTimers.find(t => t.id === timerId);
        if (!timer) return;

        const food = Store.getFoodById(timer.foodId);
        const hotpotType = Store.getHotpotTypeById(timer.hotpotTypeId);

        if (food && hotpotType) {
            timer.remainingMs = Store.calculateCookingTime(food, hotpotType, timer.texture);
            timer.status = 'idle';
            timer.startedAt = null;
            timer.completedAt = null;
        }
    },

    removeTimer(timerId) {
        const index = this.activeTimers.findIndex(t => t.id === timerId);
        if (index > -1) {
            this.activeTimers.splice(index, 1);
        }
    },

    startAllTimers() {
        this.activeTimers.forEach(timer => {
            if (timer.status !== 'completed') {
                timer.status = 'running';
                if (!timer.startedAt) {
                    timer.startedAt = Date.now();
                }
            }
        });
    },

    pauseAllTimers() {
        this.activeTimers.forEach(timer => {
            if (timer.status === 'running') {
                timer.status = 'paused';
            }
        });
    },

    clearAllTimers() {
        this.activeTimers = [];
    },

    getTimerById(timerId) {
        return this.activeTimers.find(t => t.id === timerId);
    },

    getRunningTimers() {
        return this.activeTimers.filter(t => t.status === 'running');
    },

    getCompletedTimers() {
        return this.activeTimers.filter(t => t.status === 'completed');
    },

    hasRunningTimers() {
        return this.activeTimers.some(t => t.status === 'running');
    },

    hasPausedTimers() {
        return this.activeTimers.some(t => t.status === 'paused');
    },

    canAddMore() {
        return this.activeTimers.length < this.maxTimers;
    },

    onTimerComplete(timer) {
        if (Store.settings.voiceEnabled) {
            this.speak(`${timer.foodName}好了！`);
        }

        if (Store.settings.vibrationEnabled && navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
        }

        if (Store.settings.notificationEnabled) {
            this.showNotification(`${timer.foodName}好了！`, '您的食材已经煮熟，请及时取出！');
        }
    },

    speak(text) {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'zh-CN';
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            speechSynthesis.speak(utterance);
        }
    },

    showNotification(title, body) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, {
                body: body,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🍲</text></svg>',
                tag: 'hotpot-timer'
            });
        }
    },

    formatTime(ms) {
        const totalSeconds = Math.ceil(ms / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    },

    formatTimeDetailed(ms) {
        const totalSeconds = ms / 1000;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = Math.floor(totalSeconds % 60);
        const tenths = Math.floor((ms % 1000) / 100);
        
        if (minutes > 0) {
            return `${minutes}:${seconds.toString().padStart(2, '0')}.${tenths}`;
        }
        return `${seconds}.${tenths}秒`;
    },

    getProgressPercent(timer) {
        if (timer.totalMs === 0) return 0;
        return ((timer.totalMs - timer.remainingMs) / timer.totalMs) * 100;
    }
};

TimerManager.init();
