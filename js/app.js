const App = {
    selectedHotpotType: null,
    selectedTexture: 'crispy',
    selectedFoodCategory: '',
    selectedHotpotCategory: '',
    editingFoodId: null,
    editingHotpotId: null,

    init() {
        this.initFormSelects();
        this.bindEvents();
        this.renderHotpotTypes();
        this.renderFoods();
        this.updateSettings();
        this.updateStatistics();
        this.checkNotificationPermission();
    },

    initFormSelects() {
        const foodCategorySelect = document.getElementById('food-category');
        if (foodCategorySelect) {
            foodCategorySelect.innerHTML = '<option value="">请选择分类</option>' +
                HotpotData.foodCategories.map(cat =>
                    `<option value="${cat.id}">${cat.icon} ${cat.name}</option>`
                ).join('');
        }

        const hotpotCategorySelect = document.getElementById('hotpot-category-select');
        if (hotpotCategorySelect) {
            hotpotCategorySelect.innerHTML = '<option value="">请选择分类</option>' +
                HotpotData.hotpotCategories.map(cat =>
                    `<option value="${cat.id}">${cat.icon} ${cat.name}</option>`
                ).join('');
        }
    },

    bindEvents() {
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        document.querySelectorAll('.manager-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchManagerTab(e.target.dataset.manager));
        });

        document.querySelectorAll('.texture-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.texture-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.selectedTexture = e.target.dataset.texture || e.target.dataset.addTexture;
                this.renderFoods();
            });
        });

        document.querySelectorAll('.texture-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.texture-option').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                Store.updateSettings({ defaultTexture: e.target.dataset.defaultTexture });
            });
        });

        document.getElementById('food-search').addEventListener('input', (e) => {
            this.renderFoods(e.target.value);
        });

        document.getElementById('hotpot-search').addEventListener('input', (e) => {
            this.renderHotpotList(e.target.value);
        });

        document.getElementById('food-manage-search').addEventListener('input', (e) => {
            this.renderFoodList(e.target.value);
        });

        document.getElementById('hotpot-filter').addEventListener('change', (e) => {
            this.renderHotpotList(document.getElementById('hotpot-search').value, e.target.value);
        });

        document.getElementById('food-filter').addEventListener('change', (e) => {
            this.renderFoodList(document.getElementById('food-manage-search').value, e.target.value);
        });

        document.getElementById('pause-all-btn').addEventListener('click', () => {
            TimerManager.pauseAllTimers();
            this.updateTimerDisplay();
        });

        document.getElementById('resume-all-btn').addEventListener('click', () => {
            TimerManager.startAllTimers();
            this.updateTimerDisplay();
        });

        document.getElementById('clear-all-btn').addEventListener('click', () => {
            if (confirm('确定要清空所有计时器吗？')) {
                TimerManager.clearAllTimers();
                this.updateTimerDisplay();
                this.updateMainView();
            }
        });

        document.querySelector('.btn-add-more').addEventListener('click', () => {
            this.openModal('add-more-modal');
            this.renderAddMoreFoods();
        });

        document.getElementById('add-more-search').addEventListener('input', (e) => {
            this.renderAddMoreFoods(e.target.value);
        });

        document.querySelectorAll('.modal-close, [data-close]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modalId = e.target.dataset.close || e.target.closest('.modal-overlay').id;
                this.closeModal(modalId);
            });
        });

        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });

        document.getElementById('add-hotpot-btn').addEventListener('click', () => {
            this.editingHotpotId = null;
            document.getElementById('hotpot-modal-title').textContent = '添加火锅类型';
            this.resetHotpotForm();
            this.openModal('add-hotpot-modal');
        });

        document.getElementById('add-food-btn').addEventListener('click', () => {
            this.editingFoodId = null;
            document.getElementById('food-modal-title').textContent = '添加食材';
            this.resetFoodForm();
            this.openModal('add-food-modal');
        });

        document.getElementById('hotpot-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveHotpotType();
        });

        document.getElementById('food-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveFood();
        });

        document.getElementById('food-icon').addEventListener('input', (e) => {
            document.getElementById('food-icon-preview').textContent = e.target.value || '🍽️';
        });

        document.getElementById('voice-toggle').addEventListener('change', (e) => {
            Store.updateSettings({ voiceEnabled: e.target.checked });
        });

        document.getElementById('vibration-toggle').addEventListener('change', (e) => {
            Store.updateSettings({ vibrationEnabled: e.target.checked });
        });

        document.getElementById('notification-toggle').addEventListener('change', async (e) => {
            if (e.target.checked && Notification.permission !== 'granted') {
                const granted = await this.requestNotificationPermission();
                if (!granted) {
                    e.target.checked = false;
                    return;
                }
            }
            Store.updateSettings({ notificationEnabled: e.target.checked });
        });

        document.getElementById('request-permission-btn').addEventListener('click', async () => {
            await this.requestNotificationPermission();
        });

        document.getElementById('export-btn').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('import-btn').addEventListener('click', () => {
            this.openModal('import-modal');
        });

        document.getElementById('confirm-import-btn').addEventListener('click', () => {
            this.importData();
        });

        document.getElementById('reset-btn').addEventListener('click', () => {
            if (confirm('确定要重置所有自定义数据吗？此操作不可恢复！')) {
                Store.resetCustomData();
                this.updateSettings();
                this.updateStatistics();
                this.renderHotpotTypes();
                this.renderFoods();
                this.renderHotpotList();
                this.renderFoodList();
                alert('数据已重置');
            }
        });

        this.initSpicinessSelector();
    },

    initSpicinessSelector() {
        const container = document.getElementById('spiciness-selector');
        container.innerHTML = '';
        for (let i = 0; i <= 5; i++) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = i;
            btn.dataset.spiciness = i;
            btn.addEventListener('click', (e) => {
                container.querySelectorAll('button').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
            if (i === 0) btn.classList.add('active');
            container.appendChild(btn);
        }
    },

    switchTab(tabId) {
        document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');

        document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
        document.getElementById(`${tabId}-page`).classList.add('active');

        if (tabId === 'data') {
            const activeManagerTab = document.querySelector('.manager-tab.active');
            if (activeManagerTab) {
                const managerId = activeManagerTab.dataset.manager;
                if (managerId === 'hotpot') {
                    this.renderHotpotList();
                } else {
                    this.renderFoodList();
                }
            } else {
                this.renderHotpotList();
            }
        }
    },

    switchManagerTab(managerId) {
        document.querySelectorAll('.manager-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector(`[data-manager="${managerId}"]`).classList.add('active');

        document.querySelectorAll('.manager-panel').forEach(panel => panel.classList.remove('active'));
        document.getElementById(`${managerId}-manager`).classList.add('active');

        if (managerId === 'hotpot') {
            this.renderHotpotList();
        } else {
            this.renderFoodList();
        }
    },

    renderHotpotTypes(category = '') {
        const container = document.getElementById('hotpot-grid');
        const categoryTabs = document.getElementById('hotpot-category-tabs');
        const types = Store.getAllHotpotTypes();
        const categories = [
            { id: '', name: '全部', icon: '🍲' },
            ...HotpotData.hotpotCategories
        ];

        categoryTabs.innerHTML = categories.map(cat => `
            <button class="category-tab ${cat.id === category ? 'active' : ''}" data-category="${cat.id}">
                ${cat.icon} ${cat.name}
            </button>
        `).join('');

        categoryTabs.querySelectorAll('.category-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                categoryTabs.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                this.renderHotpotTypes(e.target.dataset.category);
            });
        });

        const filteredTypes = category ? types.filter(t => t.category === category) : types;

        container.innerHTML = filteredTypes.map(type => `
            <div class="hotpot-card ${this.selectedHotpotType?.id === type.id ? 'selected' : ''}" data-id="${type.id}">
                <div class="hotpot-header">
                    <span class="hotpot-name">${type.name}</span>
                    ${type.isCustom ? '<span class="custom-badge">自定义</span>' : ''}
                </div>
                <p class="hotpot-desc">${type.description}</p>
                <div class="hotpot-meta">
                    <span>🌡️ ${type.temperature}°C</span>
                    <span class="spiciness level-${type.spiciness}">🌶️ ${type.spiciness}</span>
                </div>
                <div class="hotpot-features">
                    ${type.features.slice(0, 3).map(f => `<span class="feature-tag">${f}</span>`).join('')}
                </div>
                ${this.selectedHotpotType?.id === type.id ? '<div class="selected-indicator">✓ 已选择</div>' : ''}
            </div>
        `).join('');

        container.querySelectorAll('.hotpot-card').forEach(card => {
            card.addEventListener('click', () => {
                const type = Store.getHotpotTypeById(card.dataset.id);
                this.selectHotpotType(type);
            });
        });
    },

    selectHotpotType(type) {
        this.selectedHotpotType = type;
        this.renderHotpotTypes(this.selectedHotpotCategory);
        document.getElementById('empty-state').style.display = 'none';
        document.getElementById('food-selector').style.display = 'block';
        this.renderFoods();
    },

    renderFoods(search = '') {
        const container = document.getElementById('food-grid');
        const categoryTabs = document.getElementById('food-category-tabs');
        const foods = Store.getAllFoods();
        const categories = [
            { id: '', name: '全部', icon: '🍽️' },
            ...HotpotData.foodCategories
        ];

        categoryTabs.innerHTML = categories.map(cat => `
            <button class="category-tab ${cat.id === this.selectedFoodCategory ? 'active' : ''}" data-category="${cat.id}">
                ${cat.icon} ${cat.name}
            </button>
        `).join('');

        categoryTabs.querySelectorAll('.category-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                categoryTabs.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                this.selectedFoodCategory = e.target.dataset.category;
                this.renderFoods(search);
            });
        });

        let filteredFoods = foods;
        if (this.selectedFoodCategory) {
            filteredFoods = filteredFoods.filter(f => f.category === this.selectedFoodCategory);
        }
        if (search.trim()) {
            const keyword = search.toLowerCase();
            filteredFoods = filteredFoods.filter(f =>
                f.name.toLowerCase().includes(keyword) ||
                f.tags.some(t => t.toLowerCase().includes(keyword))
            );
        }

        const canAdd = TimerManager.canAddMore();

        container.innerHTML = filteredFoods.map(food => {
            let displayTime = food.cookingTime[this.selectedTexture];
            let adjustedTime = null;
            
            if (this.selectedHotpotType) {
                const adjustedMs = Store.calculateCookingTime(food, this.selectedHotpotType, this.selectedTexture);
                const baseMs = displayTime * 1000;
                adjustedTime = adjustedMs;
                displayTime = Math.round(adjustedMs / 1000);
            }

            return `
            <div class="food-card ${!canAdd ? 'disabled' : ''}" data-id="${food.id}">
                <div class="food-icon">${food.icon}</div>
                <div class="food-info">
                    <span class="food-name">${food.name}</span>
                    <span class="food-time">${this.formatCookingTimeDetailed(displayTime, adjustedTime)}</span>
                </div>
                <div class="food-tags">
                    ${food.tags.slice(0, 2).map(t => `<span class="food-tag">${t}</span>`).join('')}
                </div>
                ${food.isCustom ? '<div class="custom-indicator">自定义</div>' : ''}
            </div>
        `}).join('');

        container.querySelectorAll('.food-card').forEach(card => {
            card.addEventListener('click', () => {
                if (!TimerManager.canAddMore()) return;
                const food = Store.getFoodById(card.dataset.id);
                this.addFoodToTimer(food);
            });
        });
    },

    formatCookingTime(seconds) {
        if (seconds < 60) return `${seconds}秒`;
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        if (remainingSeconds === 0) return `${minutes}分钟`;
        return `${minutes}分${remainingSeconds}秒`;
    },

    formatCookingTimeDetailed(seconds, adjustedMs) {
        if (!adjustedMs) {
            return this.formatCookingTime(seconds);
        }
        
        const totalSeconds = adjustedMs / 1000;
        const minutes = Math.floor(totalSeconds / 60);
        const secs = Math.floor(totalSeconds % 60);
        const tenths = Math.floor((adjustedMs % 1000) / 100);
        
        if (minutes > 0) {
            if (secs === 0) {
                return `${minutes}分钟`;
            }
            return `${minutes}分${secs}.${tenths}秒`;
        }
        return `${secs}.${tenths}秒`;
    },

    addFoodToTimer(food) {
        if (!this.selectedHotpotType) {
            alert('请先选择火锅类型');
            return;
        }

        const timer = TimerManager.addTimer(food, this.selectedHotpotType, this.selectedTexture);
        if (timer) {
            this.updateMainView();
            this.updateTimerDisplay();
        } else {
            alert('最多同时计时5个食材');
        }
    },

    updateMainView() {
        const hasTimers = TimerManager.activeTimers.length > 0;

        if (hasTimers) {
            document.getElementById('hotpot-selector').style.display = 'none';
            document.getElementById('food-selector').style.display = 'none';
            document.getElementById('active-timers').style.display = 'block';
            document.getElementById('empty-state').style.display = 'none';
            document.getElementById('add-more-section').style.display = TimerManager.canAddMore() ? 'block' : 'none';
        } else {
            document.getElementById('hotpot-selector').style.display = 'block';
            document.getElementById('food-selector').style.display = this.selectedHotpotType ? 'block' : 'none';
            document.getElementById('active-timers').style.display = 'none';
            document.getElementById('empty-state').style.display = this.selectedHotpotType ? 'none' : 'block';
        }
    },

    updateTimerDisplay() {
        const container = document.getElementById('timers-grid');
        const timers = TimerManager.activeTimers;

        const existingCards = container.querySelectorAll('.timer-card');
        const existingIds = new Set([...existingCards].map(c => c.dataset.id));
        const currentIds = new Set(timers.map(t => t.id));

        const needsFullRender = existingCards.length !== timers.length || 
            ![...existingIds].every(id => currentIds.has(id));

        if (needsFullRender) {
            container.innerHTML = timers.map(timer => this.renderTimerCard(timer)).join('');
            this.bindTimerCardEvents();
        } else {
            timers.forEach(timer => {
                const card = container.querySelector(`[data-id="${timer.id}"]`);
                if (card) {
                    this.updateTimerCardContent(card, timer);
                }
            });
        }

        const hasRunning = TimerManager.hasRunningTimers();
        const hasPaused = TimerManager.hasPausedTimers();

        document.getElementById('pause-all-btn').style.display = hasRunning ? 'inline-block' : 'none';
        document.getElementById('resume-all-btn').style.display = hasPaused && !hasRunning ? 'inline-block' : 'none';
    },

    bindTimerCardEvents() {
        const container = document.getElementById('timers-grid');
        
        container.onclick = (e) => {
            const card = e.target.closest('.timer-card');
            if (!card) return;
            
            const timerId = card.dataset.id;
            
            if (e.target.closest('.btn-start')) {
                TimerManager.startTimer(timerId);
                this.updateTimerDisplay();
            } else if (e.target.closest('.btn-pause')) {
                TimerManager.pauseTimer(timerId);
                this.updateTimerDisplay();
            } else if (e.target.closest('.btn-resume')) {
                TimerManager.resumeTimer(timerId);
                this.updateTimerDisplay();
            } else if (e.target.closest('.btn-reset')) {
                TimerManager.resetTimer(timerId);
                this.updateTimerDisplay();
            } else if (e.target.closest('.btn-remove')) {
                TimerManager.removeTimer(timerId);
                this.updateTimerDisplay();
                this.updateMainView();
            }
        };
    },

    updateTimerCardContent(card, timer) {
        const circumference = 2 * Math.PI * 45;
        const progressPercent = TimerManager.getProgressPercent(timer);
        const progressOffset = circumference * (1 - progressPercent / 100);
        const formattedTime = TimerManager.formatTime(timer.remainingMs);
        const detailedTime = TimerManager.formatTimeDetailed(timer.remainingMs);

        const timeValue = card.querySelector('.time-value');
        if (timeValue) {
            timeValue.textContent = timer.status === 'running' ? detailedTime : formattedTime;
        }

        const progressCircle = card.querySelector('.time-progress');
        if (progressCircle) {
            progressCircle.setAttribute('stroke-dashoffset', progressOffset);
        }

        const progressFill = card.querySelector('.progress-fill');
        if (progressFill) {
            progressFill.style.width = `${progressPercent}%`;
        }

        card.className = `timer-card status-${timer.status} ${timer.status === 'completed' ? 'pulse-animation' : ''}`;
    },

    renderTimerCard(timer) {
        const circumference = 2 * Math.PI * 45;
        const progressPercent = TimerManager.getProgressPercent(timer);
        const progressOffset = circumference * (1 - progressPercent / 100);
        const formattedTime = TimerManager.formatTime(timer.remainingMs);
        const detailedTime = TimerManager.formatTimeDetailed(timer.remainingMs);

        const statusText = {
            idle: '等待中',
            running: '计时中',
            paused: '已暂停',
            completed: '已完成'
        };

        let actionsHtml = '';
        if (timer.status === 'idle') {
            actionsHtml = '<button class="btn-start">▶ 开始</button>';
        } else if (timer.status === 'running') {
            actionsHtml = '<button class="btn-pause">⏸ 暂停</button>';
        } else if (timer.status === 'paused') {
            actionsHtml = '<button class="btn-resume">▶ 继续</button>';
        } else if (timer.status === 'completed') {
            actionsHtml = '<button class="btn-reset">🔄 重置</button>';
        }

        return `
            <div class="timer-card status-${timer.status} ${timer.status === 'completed' ? 'pulse-animation' : ''}" data-id="${timer.id}">
                <div class="timer-header">
                    <span class="food-icon">${timer.foodIcon}</span>
                    <span class="food-name">${timer.foodName}</span>
                    <span class="status-badge ${timer.status}">${statusText[timer.status]}</span>
                </div>
                <div class="timer-display">
                    <div class="time-circle">
                        <svg viewBox="0 0 100 100">
                            <circle class="time-bg" cx="50" cy="50" r="45" fill="none" stroke-width="8"/>
                            <circle class="time-progress" cx="50" cy="50" r="45" fill="none" stroke-width="8"
                                stroke-dasharray="${circumference}" stroke-dashoffset="${progressOffset}"/>
                        </svg>
                        <div class="time-text">
                            <span class="time-value">${timer.status === 'running' ? detailedTime : formattedTime}</span>
                            <span class="time-label">${timer.texture === 'crispy' ? '脆嫩' : '软糯'}</span>
                        </div>
                    </div>
                </div>
                <div class="timer-progress-bar">
                    <div class="progress-fill" style="width: ${progressPercent}%"></div>
                </div>
                <div class="timer-actions">
                    ${actionsHtml}
                    <button class="btn-remove">✕ 移除</button>
                </div>
            </div>
        `;
    },

    renderAddMoreFoods(search = '') {
        const container = document.getElementById('add-more-food-grid');
        const categoryTabs = document.getElementById('add-more-category-tabs');
        const foods = Store.getAllFoods();
        const categories = [
            { id: '', name: '全部', icon: '🍽️' },
            ...HotpotData.foodCategories
        ];

        let selectedCategory = '';

        categoryTabs.innerHTML = categories.map(cat => `
            <button class="category-tab ${cat.id === selectedCategory ? 'active' : ''}" data-category="${cat.id}">
                ${cat.icon} ${cat.name}
            </button>
        `).join('');

        categoryTabs.querySelectorAll('.category-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                categoryTabs.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                selectedCategory = e.target.dataset.category;
                this.renderAddMoreFoodsFiltered(search, selectedCategory);
            });
        });

        this.renderAddMoreFoodsFiltered(search, selectedCategory);
    },

    renderAddMoreFoodsFiltered(search, category) {
        const container = document.getElementById('add-more-food-grid');
        let foods = Store.getAllFoods();

        if (category) {
            foods = foods.filter(f => f.category === category);
        }
        if (search.trim()) {
            const keyword = search.toLowerCase();
            foods = foods.filter(f =>
                f.name.toLowerCase().includes(keyword) ||
                f.tags.some(t => t.toLowerCase().includes(keyword))
            );
        }

        const canAdd = TimerManager.canAddMore();

        container.innerHTML = foods.map(food => `
            <div class="food-card ${!canAdd ? 'disabled' : ''}" data-id="${food.id}">
                <div class="food-icon">${food.icon}</div>
                <div class="food-info">
                    <span class="food-name">${food.name}</span>
                    <span class="food-time">${this.formatCookingTime(food.cookingTime[this.selectedTexture])}</span>
                </div>
            </div>
        `).join('');

        container.querySelectorAll('.food-card').forEach(card => {
            card.addEventListener('click', () => {
                if (!TimerManager.canAddMore()) return;
                const food = Store.getFoodById(card.dataset.id);
                const timer = TimerManager.addTimer(food, this.selectedHotpotType, this.selectedTexture);
                if (timer) {
                    this.closeModal('add-more-modal');
                    this.updateTimerDisplay();
                    this.updateMainView();
                }
            });
        });
    },

    renderHotpotList(search = '', category = '') {
        const container = document.getElementById('hotpot-list');
        const filterSelect = document.getElementById('hotpot-filter');
        let types = Store.getAllHotpotTypes();

        if (filterSelect.options.length <= 1) {
            const categories = [{ id: '', name: '全部分类', icon: '' }, ...HotpotData.hotpotCategories];
            filterSelect.innerHTML = categories.map(cat =>
                `<option value="${cat.id}">${cat.icon ? cat.icon + ' ' : ''}${cat.name}</option>`
            ).join('');
        }

        if (category) {
            types = types.filter(t => t.category === category);
        }
        if (search.trim()) {
            const keyword = search.toLowerCase();
            types = types.filter(t =>
                t.name.toLowerCase().includes(keyword) ||
                t.description.toLowerCase().includes(keyword)
            );
        }

        const factorLabels = {
            meat: '肉类',
            offal: '内脏',
            seafood: '海鲜',
            vegetable: '蔬菜',
            tofu: '豆制品',
            mushroom: '菌菇'
        };

        container.innerHTML = types.map(type => {
            const factorsHtml = Object.entries(type.adjustmentFactors || {}).map(([key, value]) => 
                `<span class="factor-tag">${factorLabels[key] || key}: ${value}</span>`
            ).join('');

            return `
            <div class="data-item" data-id="${type.id}">
                <div class="item-main">
                    <div class="item-header">
                        <span class="item-name">${type.name}</span>
                        ${type.isCustom ? '<span class="custom-badge">自定义</span>' : ''}
                        ${type.isModified ? '<span class="modified-badge">已修改</span>' : ''}
                        <span class="category-badge">${this.getCategoryName(type.category)}</span>
                    </div>
                    <p class="item-desc">${type.description}</p>
                    <div class="item-meta">
                        <span>🌡️ ${type.temperature}°C</span>
                        <span>🌶️ 辣度 ${type.spiciness}</span>
                    </div>
                    <div class="item-factors">
                        <span class="factors-label">⏱️ 烹饪时间调整系数：</span>
                        <div class="factors-tags">${factorsHtml}</div>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="btn-edit" data-action="edit">✏️ 编辑</button>
                    ${type.isCustom ? '<button class="btn-delete" data-action="delete">🗑️ 删除</button>' : ''}
                    ${type.isModified ? '<button class="btn-reset" data-action="reset">🔄 恢复默认</button>' : ''}
                </div>
            </div>
        `}).join('');

        container.querySelectorAll('.data-item').forEach(item => {
            const id = item.dataset.id;
            const type = Store.getHotpotTypeById(id);

            item.querySelector('.btn-edit')?.addEventListener('click', () => {
                this.editHotpotType(type);
            });

            item.querySelector('.btn-delete')?.addEventListener('click', () => {
                if (confirm('确定要删除这个火锅类型吗？')) {
                    Store.deleteHotpotType(id);
                    this.renderHotpotList();
                    this.renderHotpotTypes();
                    this.updateStatistics();
                    this.showToast('火锅类型已删除', 'success');
                }
            });

            item.querySelector('.btn-reset')?.addEventListener('click', () => {
                if (confirm('确定要恢复此火锅类型的默认设置吗？您的修改将会丢失。')) {
                    Store.resetHotpotTypeToDefault(id);
                    this.renderHotpotList();
                    this.renderHotpotTypes();
                    this.showToast('已恢复默认设置', 'success');
                }
            });
        });
    },

    renderFoodList(search = '', category = '') {
        const container = document.getElementById('food-manage-list');
        const filterSelect = document.getElementById('food-filter');
        let foods = Store.getAllFoods();

        if (filterSelect.options.length <= 1) {
            const categories = [{ id: '', name: '全部分类', icon: '' }, ...HotpotData.foodCategories];
            filterSelect.innerHTML = categories.map(cat =>
                `<option value="${cat.id}">${cat.icon ? cat.icon + ' ' : ''}${cat.name}</option>`
            ).join('');
        }

        if (category) {
            foods = foods.filter(f => f.category === category);
        }
        if (search.trim()) {
            const keyword = search.toLowerCase();
            foods = foods.filter(f =>
                f.name.toLowerCase().includes(keyword) ||
                f.description.toLowerCase().includes(keyword) ||
                f.tags.some(t => t.toLowerCase().includes(keyword))
            );
        }

        container.innerHTML = foods.map(food => `
            <div class="data-item" data-id="${food.id}">
                <div class="item-main">
                    <div class="item-header">
                        <span class="food-icon">${food.icon}</span>
                        <span class="item-name">${food.name}</span>
                        ${food.isCustom ? '<span class="custom-badge">自定义</span>' : ''}
                    </div>
                    <p class="item-desc">${food.description}</p>
                    <div class="item-meta">
                        <span>脆嫩: ${food.cookingTime.crispy}秒</span>
                        <span>软糯: ${food.cookingTime.soft}秒</span>
                    </div>
                    <div class="item-tags">
                        ${food.tags.slice(0, 3).map(t => `<span class="tag">${t}</span>`).join('')}
                    </div>
                </div>
                ${food.isCustom ? `
                    <div class="item-actions">
                        <button class="btn-edit" data-action="edit">✏️ 编辑</button>
                        <button class="btn-delete" data-action="delete">🗑️ 删除</button>
                    </div>
                ` : ''}
            </div>
        `).join('');

        container.querySelectorAll('.data-item').forEach(item => {
            const id = item.dataset.id;
            const food = Store.getFoodById(id);

            item.querySelector('.btn-edit')?.addEventListener('click', () => {
                this.editFood(food);
            });

            item.querySelector('.btn-delete')?.addEventListener('click', () => {
                if (confirm('确定要删除这个食材吗？')) {
                    Store.deleteFood(id);
                    this.renderFoodList();
                    this.renderFoods();
                    this.updateStatistics();
                }
            });
        });
    },

    getCategoryName(categoryId) {
        const cat = HotpotData.hotpotCategories.find(c => c.id === categoryId);
        return cat ? cat.name : categoryId;
    },

    editHotpotType(type) {
        this.editingHotpotId = type.id;
        document.getElementById('hotpot-modal-title').textContent = '编辑火锅类型';

        document.getElementById('hotpot-name').value = type.name;
        document.getElementById('hotpot-category-select').value = type.category;
        document.getElementById('hotpot-subcategory').value = type.subCategory || '';
        document.getElementById('hotpot-description').value = type.description;
        document.getElementById('hotpot-temperature').value = type.temperature;

        const spicinessSelector = document.getElementById('spiciness-selector');
        spicinessSelector.querySelectorAll('button').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.spiciness) === type.spiciness);
        });

        document.getElementById('factor-meat').value = type.adjustmentFactors.meat;
        document.getElementById('factor-offal').value = type.adjustmentFactors.offal;
        document.getElementById('factor-seafood').value = type.adjustmentFactors.seafood;
        document.getElementById('factor-vegetable').value = type.adjustmentFactors.vegetable;
        document.getElementById('factor-tofu').value = type.adjustmentFactors.tofu;
        document.getElementById('factor-mushroom').value = type.adjustmentFactors.mushroom;

        this.openModal('add-hotpot-modal');
    },

    editFood(food) {
        this.editingFoodId = food.id;
        document.getElementById('food-modal-title').textContent = '编辑食材';

        document.getElementById('food-name').value = food.name;
        document.getElementById('food-category').value = food.category;
        document.getElementById('food-subcategory').value = food.subCategory || '';
        document.getElementById('food-icon').value = food.icon;
        document.getElementById('food-icon-preview').textContent = food.icon;
        document.getElementById('food-description').value = food.description;
        document.getElementById('food-crispy-time').value = food.cookingTime.crispy;
        document.getElementById('food-soft-time').value = food.cookingTime.soft;
        document.getElementById('food-tips').value = food.tips || '';

        this.openModal('add-food-modal');
    },

    resetHotpotForm() {
        document.getElementById('hotpot-form').reset();
        const iconPreview = document.getElementById('hotpot-icon-preview');
        if (iconPreview) {
            iconPreview.textContent = '🍲';
        }
        this.initSpicinessSelector();
    },

    resetFoodForm() {
        document.getElementById('food-form').reset();
        document.getElementById('food-icon-preview').textContent = '🍽️';
    },

    saveHotpotType() {
        const spicinessSelector = document.getElementById('spiciness-selector');
        const activeSpiciness = spicinessSelector.querySelector('button.active');
        const spiciness = activeSpiciness ? parseInt(activeSpiciness.dataset.spiciness) : 0;

        const typeData = {
            name: document.getElementById('hotpot-name').value,
            category: document.getElementById('hotpot-category-select').value,
            subCategory: document.getElementById('hotpot-subcategory').value,
            description: document.getElementById('hotpot-description').value,
            temperature: parseInt(document.getElementById('hotpot-temperature').value),
            spiciness: spiciness,
            features: [],
            baseIngredients: [],
            adjustmentFactors: {
                meat: parseFloat(document.getElementById('factor-meat').value),
                offal: parseFloat(document.getElementById('factor-offal').value),
                seafood: parseFloat(document.getElementById('factor-seafood').value),
                vegetable: parseFloat(document.getElementById('factor-vegetable').value),
                tofu: parseFloat(document.getElementById('factor-tofu').value),
                mushroom: parseFloat(document.getElementById('factor-mushroom').value)
            },
            recommendedFoods: [],
            oilRatio: 0.2
        };

        if (this.editingHotpotId) {
            Store.updateHotpotType(this.editingHotpotId, typeData);
            this.showToast('火锅类型已更新', 'success');
        } else {
            Store.addHotpotType(typeData);
            this.showToast('火锅类型已添加', 'success');
        }

        this.closeModal('add-hotpot-modal');
        this.renderHotpotList();
        this.renderHotpotTypes();
        this.updateStatistics();
    },

    saveFood() {
        const foodData = {
            name: document.getElementById('food-name').value,
            category: document.getElementById('food-category').value,
            subCategory: document.getElementById('food-subcategory').value,
            icon: document.getElementById('food-icon').value || '🍽️',
            description: document.getElementById('food-description').value,
            cookingTime: {
                crispy: parseInt(document.getElementById('food-crispy-time').value),
                soft: parseInt(document.getElementById('food-soft-time').value)
            },
            tips: document.getElementById('food-tips').value,
            features: [],
            tags: []
        };

        if (this.editingFoodId) {
            Store.updateFood(this.editingFoodId, foodData);
        } else {
            Store.addFood(foodData);
        }

        this.closeModal('add-food-modal');
        this.renderFoodList();
        this.renderFoods();
        this.updateStatistics();
    },

    updateSettings() {
        document.getElementById('voice-toggle').checked = Store.settings.voiceEnabled;
        document.getElementById('vibration-toggle').checked = Store.settings.vibrationEnabled;
        document.getElementById('notification-toggle').checked = Store.settings.notificationEnabled;

        document.querySelectorAll('.texture-option').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.defaultTexture === Store.settings.defaultTexture);
        });
    },

    updateStatistics() {
        const stats = Store.getStatistics();
        document.getElementById('stat-hotpot-types').textContent = stats.totalHotpotTypes;
        document.getElementById('stat-foods').textContent = stats.totalFoods;
        document.getElementById('stat-custom-hotpot').textContent = stats.customHotpotTypesCount;
        document.getElementById('stat-custom-foods').textContent = stats.customFoodsCount;
    },

    checkNotificationPermission() {
        const notice = document.getElementById('permission-notice');
        if ('Notification' in window) {
            if (Notification.permission === 'default') {
                notice.style.display = 'block';
            } else {
                notice.style.display = 'none';
            }
        }
    },

    async requestNotificationPermission() {
        if (!('Notification' in window)) {
            alert('您的浏览器不支持通知功能');
            return false;
        }

        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            document.getElementById('permission-notice').style.display = 'none';
            return true;
        } else {
            alert('无法获取通知权限，请在浏览器设置中允许通知');
            return false;
        }
    },

    exportData() {
        const data = Store.exportData();
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `hotpot-timer-data-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    importData() {
        const dataStr = document.getElementById('import-data').value;
        try {
            const data = JSON.parse(dataStr);
            Store.importData(data);
            this.closeModal('import-modal');
            this.updateSettings();
            this.updateStatistics();
            this.renderHotpotTypes();
            this.renderFoods();
            this.renderHotpotList();
            this.renderFoodList();
            this.showToast('数据导入成功！', 'success');
        } catch (e) {
            this.showToast('数据格式错误，请检查导入的数据', 'error');
        }
    },

    showToast(message, type = 'info') {
        const existingToast = document.querySelector('.toast-notification');
        if (existingToast) {
            existingToast.remove();
        }

        const toast = document.createElement('div');
        toast.className = `toast-notification toast-${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
            <span class="toast-message">${message}</span>
        `;
        document.body.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    },

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
