const Store = {
    customHotpotTypes: [],
    customFoods: [],
    hotpotOverrides: {},
    settings: {
        voiceEnabled: true,
        vibrationEnabled: true,
        notificationEnabled: true,
        defaultTexture: 'crispy'
    },

    init() {
        this.loadFromStorage();
    },

    loadFromStorage() {
        try {
            const savedTypes = localStorage.getItem('hotpot-custom-types');
            const savedFoods = localStorage.getItem('hotpot-custom-foods');
            const savedSettings = localStorage.getItem('hotpot-settings');
            const savedOverrides = localStorage.getItem('hotpot-overrides');

            if (savedTypes) {
                this.customHotpotTypes = JSON.parse(savedTypes);
            }
            if (savedFoods) {
                this.customFoods = JSON.parse(savedFoods);
            }
            if (savedSettings) {
                this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
            }
            if (savedOverrides) {
                this.hotpotOverrides = JSON.parse(savedOverrides);
            }
        } catch (e) {
            console.error('Failed to load from storage:', e);
        }
    },

    saveToStorage() {
        try {
            localStorage.setItem('hotpot-custom-types', JSON.stringify(this.customHotpotTypes));
            localStorage.setItem('hotpot-custom-foods', JSON.stringify(this.customFoods));
            localStorage.setItem('hotpot-settings', JSON.stringify(this.settings));
            localStorage.setItem('hotpot-overrides', JSON.stringify(this.hotpotOverrides));
        } catch (e) {
            console.error('Failed to save to storage:', e);
        }
    },

    getAllHotpotTypes() {
        const defaultTypes = HotpotData.defaultHotpotTypes.map(type => {
            if (this.hotpotOverrides[type.id]) {
                return { ...type, ...this.hotpotOverrides[type.id], isModified: true };
            }
            return type;
        });
        return [...defaultTypes, ...this.customHotpotTypes];
    },

    getHotpotTypeById(id) {
        return this.getAllHotpotTypes().find(t => t.id === id);
    },

    getDefaultHotpotTypeById(id) {
        return HotpotData.defaultHotpotTypes.find(t => t.id === id);
    },

    isDefaultHotpotType(id) {
        return HotpotData.defaultHotpotTypes.some(t => t.id === id);
    },

    getAllFoods() {
        return [...HotpotData.defaultFoods, ...this.customFoods];
    },

    getFoodById(id) {
        return this.getAllFoods().find(f => f.id === id);
    },

    addHotpotType(typeData) {
        const newType = {
            ...typeData,
            id: `custom-hotpot-${Date.now()}`,
            isCustom: true,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        this.customHotpotTypes.push(newType);
        this.saveToStorage();
        return newType;
    },

    updateHotpotType(id, updates) {
        if (this.isDefaultHotpotType(id)) {
            this.hotpotOverrides[id] = {
                ...this.hotpotOverrides[id],
                ...updates,
                updatedAt: Date.now()
            };
            this.saveToStorage();
            return this.getHotpotTypeById(id);
        }
        const index = this.customHotpotTypes.findIndex(t => t.id === id);
        if (index !== -1) {
            this.customHotpotTypes[index] = {
                ...this.customHotpotTypes[index],
                ...updates,
                updatedAt: Date.now()
            };
            this.saveToStorage();
            return this.customHotpotTypes[index];
        }
        return null;
    },

    resetHotpotTypeToDefault(id) {
        if (this.isDefaultHotpotType(id)) {
            delete this.hotpotOverrides[id];
            this.saveToStorage();
            return true;
        }
        return false;
    },

    deleteHotpotType(id) {
        const index = this.customHotpotTypes.findIndex(t => t.id === id);
        if (index !== -1) {
            this.customHotpotTypes.splice(index, 1);
            this.saveToStorage();
            return true;
        }
        return false;
    },

    addFood(foodData) {
        const newFood = {
            ...foodData,
            id: `custom-food-${Date.now()}`,
            isCustom: true,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        this.customFoods.push(newFood);
        this.saveToStorage();
        return newFood;
    },

    updateFood(id, updates) {
        const index = this.customFoods.findIndex(f => f.id === id);
        if (index !== -1) {
            this.customFoods[index] = {
                ...this.customFoods[index],
                ...updates,
                updatedAt: Date.now()
            };
            this.saveToStorage();
            return this.customFoods[index];
        }
        return null;
    },

    deleteFood(id) {
        const index = this.customFoods.findIndex(f => f.id === id);
        if (index !== -1) {
            this.customFoods.splice(index, 1);
            this.saveToStorage();
            return true;
        }
        return false;
    },

    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        this.saveToStorage();
    },

    getStatistics() {
        const allHotpotTypes = this.getAllHotpotTypes();
        const allFoods = this.getAllFoods();

        return {
            totalHotpotTypes: allHotpotTypes.length,
            totalFoods: allFoods.length,
            customHotpotTypesCount: this.customHotpotTypes.length,
            customFoodsCount: this.customFoods.length
        };
    },

    exportData() {
        return {
            customHotpotTypes: this.customHotpotTypes,
            customFoods: this.customFoods,
            settings: this.settings,
            exportTime: Date.now()
        };
    },

    importData(data) {
        if (data.customHotpotTypes) {
            this.customHotpotTypes = data.customHotpotTypes.map(t => ({
                ...t,
                isCustom: true,
                updatedAt: Date.now()
            }));
        }
        if (data.customFoods) {
            this.customFoods = data.customFoods.map(f => ({
                ...f,
                isCustom: true,
                updatedAt: Date.now()
            }));
        }
        if (data.settings) {
            this.settings = { ...this.settings, ...data.settings };
        }
        this.saveToStorage();
    },

    resetCustomData() {
        this.customHotpotTypes = [];
        this.customFoods = [];
        this.settings = {
            voiceEnabled: true,
            vibrationEnabled: true,
            notificationEnabled: true,
            defaultTexture: 'crispy'
        };
        this.saveToStorage();
    },

    calculateCookingTime(food, hotpotType, texture) {
        const baseTime = food.cookingTime[texture];
        const category = food.category;

        let factor = 1.0;
        if (category === 'meat' || category === 'beef-special') {
            factor = hotpotType.adjustmentFactors.meat;
        } else if (category === 'offal') {
            factor = hotpotType.adjustmentFactors.offal;
        } else if (category === 'seafood') {
            factor = hotpotType.adjustmentFactors.seafood;
        } else if (category === 'vegetable') {
            factor = hotpotType.adjustmentFactors.vegetable;
        } else if (category === 'tofu') {
            factor = hotpotType.adjustmentFactors.tofu;
        } else if (category === 'mushroom') {
            factor = hotpotType.adjustmentFactors.mushroom;
        } else if (category === 'balls') {
            factor = hotpotType.adjustmentFactors.meat;
        } else if (category === 'noodle') {
            factor = hotpotType.adjustmentFactors.vegetable;
        } else {
            factor = hotpotType.adjustmentFactors.meat;
        }

        return Math.round(baseTime * factor * 1000);
    },

    calculateCookingTimeSeconds(food, hotpotType, texture) {
        return Math.round(this.calculateCookingTime(food, hotpotType, texture) / 1000);
    }
};

Store.init();
