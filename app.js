// ============================================
// 代驾AI管家 - 核心逻辑
// ============================================

const App = {
    // 配置
    config: {
        AMAP_KEY: 'YOUR_AMAP_KEY', // 替换为你的高德Key
        QWEN_KEY: 'YOUR_QWEN_KEY', // 替换为你的千问Key
        city: '广州',
        cityCode: '440100',
        center: [113.264385, 23.129112],
    },

    // 状态
    state: {
        isWorking: false,
        workStartTime: null,
        workOrders: 0,
        workIncome: 0,
        isSpeaking: false,
        currentPeriod: 'dinner',
        currentRange: 'today',
        isVip: false,
        map: null,
        heatmapMap: null,
        incomeChart: null,
        hourChart: null,
        workTimer: null,
    },

    // 城市列表
    cities: [
        { name: '广州', code: '440100', center: [113.264385, 23.129112] },
        { name: '深圳', code: '440300', center: [114.057868, 22.543099] },
        { name: '北京', code: '110000', center: [116.397428, 39.90923] },
        { name: '上海', code: '310000', center: [121.473701, 31.230416] },
        { name: '成都', code: '510100', center: [104.065735, 30.659462] },
        { name: '杭州', code: '330100', center: [120.153576, 30.287459] },
        { name: '武汉', code: '420100', center: [114.298572, 30.584355] },
        { name: '长沙', code: '430100', center: [112.938814, 28.228209] },
        { name: '重庆', code: '500000', center: [106.504962, 29.533155] },
    ],

    // 模拟POI数据（Demo用，真实环境需调高德API）
    poiData: {
        dinner: [
            { name: '天河城商圈', type: '酒吧街', icon: '🍷', rate: '87%', compete: '12人', score: 9.2 },
            { name: '珠江新城酒吧一条街', type: '酒吧', icon: '🍸', rate: '92%', compete: '8人', score: 9.5 },
            { name: '太古汇', type: '高端餐饮', icon: '🍽️', rate: '78%', compete: '15人', score: 8.5 },
            { name: '天河北路', type: '商务餐饮', icon: '🏢', rate: '72%', compete: '10人', score: 8.0 },
            { name: '中华广场', type: '综合娱乐', icon: '🎪', rate: '68%', compete: '20人', score: 7.5 },
            { name: '环市东路酒吧街', type: '酒吧', icon: '🍷', rate: '85%', compete: '9人', score: 9.0 },
            { name: '体育西路', type: 'KTV聚集', icon: '🎤', rate: '80%', compete: '14人', score: 8.3 },
            { name: '滨江路江景餐厅', type: '高端餐饮', icon: '🌙', rate: '75%', compete: '7人', score: 8.8 },
        ],
        snack: [
            { name: '宝业路夜宵城', type: '夜宵', icon: '🍢', rate: '90%', compete: '6人', score: 9.4 },
            { name: '员村烧烤街', type: '烧烤', icon: '🍖', rate: '85%', compete: '8人', score: 9.0 },
            { name: '天河体育中心', type: '酒吧', icon: '🍺', rate: '82%', compete: '11人', score: 8.7 },
            { name: '兴盛路', type: '酒吧街', icon: '🍸', rate: '88%', compete: '7人', score: 9.2 },
            { name: '晓港附近', type: '宵夜档', icon: '🍜', rate: '70%', compete: '5人', score: 8.0 },
            { name: '洛溪食街', type: '大排档', icon: '🦐', rate: '65%', compete: '4人', score: 7.5 },
        ],
        late: [
            { name: '珠江新城', type: '商务代驾', icon: '👔', rate: '95%', compete: '3人', score: 9.8 },
            { name: '天河北', type: '商务代驾', icon: '💼', rate: '88%', compete: '2人', score: 9.5 },
            { name: '环市东', type: '酒吧散场', icon: '🍷', rate: '80%', compete: '4人', score: 8.5 },
            { name: '沿江路', type: '酒吧散场', icon: '🍸', rate: '75%', compete: '5人', score: 8.0 },
        ],
    },

    // AI走位建议模板
    aiSuggestions: {
        dinner: [
            '根据当前时段分析，建议前往【珠江新城酒吧一条街】。该区域18:00-21:00晚餐高峰，出单率约92%，当前竞争司机仅8人。路线：沿天河路向西→体育西路向南→珠江新城。',
            '当前推荐【天河城商圈】，周边KTV和餐饮密集，19:00后订单量显著上升。建议在正佳广场附近等候，该点位单均价约35-50元。注意避开体育东路，当前司机密度较高。',
            '建议前往【环市东路酒吧街】，该区域晚餐后订单集中，预计19:30开始放量。当前竞争较少，是接高单的好时机。单均价40-60元，平均等单时间约15分钟。',
        ],
        snack: [
            '夜宵档推荐【宝业路夜宵城】，22:00-01:00是订单高峰。该区域烧烤+酒吧+KTV密集，出单率90%，等单时间短。当前竞争仅6人，建议尽快到位。',
            '推荐【兴盛路酒吧街】，该区域23:00后进入高潮。大量食客用餐后需要代驾，单均价偏高（45-70元）。建议在兴盛路与天河北交叉口等候。',
            '当前建议前往【员村烧烤街】，该区域夜宵代驾需求大，但司机覆盖不足。出单率85%，竞争仅8人。路线：沿黄埔大道向东→员村。',
        ],
        late: [
            '凌晨档推荐【珠江新城】，商务应酬代驾为主，单均价最高（60-120元）。00:00-02:00是散场高峰，当前竞争极少，是全天最佳出单时段。',
            '凌晨建议守在【天河北商务区】，大量商务宴请结束，高端代驾需求集中。单均价80-150元，虽然单量不如酒吧区，但单均流水远高于其他点位。',
        ],
    },

    // ============================================
    // 初始化
    // ============================================
    init() {
        this.loadCity();
        this.bindEvents();
        this.startClock();
        this.initMap();
        this.updateAISuggestion();
        this.updateDataCenter();
        this.updateManagePage();
    },

    // 加载城市配置
    loadCity() {
        const saved = localStorage.getItem('driver_city');
        if (saved) {
            const city = this.cities.find(c => c.name === saved);
            if (city) {
                this.config.city = city.name;
                this.config.cityCode = city.code;
                this.config.center = city.center;
            }
        }
        document.getElementById('currentCity').textContent = this.config.city + ' ›';
        // 检查VIP状态
        this.state.isVip = localStorage.getItem('driver_vip') === 'true';
        if (this.state.isVip) {
            document.getElementById('userTag').textContent = '👑 VIP会员';
            document.getElementById('userTag').classList.add('vip');
        }
    },

    // 绑定事件
    bindEvents() {
        // 底部导航切换
        document.querySelectorAll('.tab-item').forEach(tab => {
            tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
        });

        // 热力图时段筛选
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.state.currentPeriod = btn.dataset.period;
                this.renderPOIList();
            });
        });

        // 数据中心日期筛选
        document.querySelectorAll('.date-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.state.currentRange = btn.dataset.range;
                this.updateDataCenter();
            });
        });

        // 语音播报
        document.getElementById('voiceBtn').addEventListener('click', () => this.toggleVoice());

        // 刷新AI建议
        document.getElementById('btnRefresh').addEventListener('click', () => this.updateAISuggestion());

        // 导航前往
        document.getElementById('btnNavigate').addEventListener('click', () => this.navigateToBest());

        // 开始接单
        document.getElementById('btnStartWork').addEventListener('click', () => this.startWork());
        document.getElementById('stopWork').addEventListener('click', () => this.stopWork());

        // 会员弹窗
        document.getElementById('menuMember').addEventListener('click', () => {
            document.getElementById('memberModal').style.display = 'block';
        });
        document.getElementById('memberClose').addEventListener('click', () => {
            document.getElementById('memberModal').style.display = 'none';
        });
        document.querySelector('#memberModal .modal-overlay').addEventListener('click', () => {
            document.getElementById('memberModal').style.display = 'none';
        });

        // 城市选择弹窗
        document.getElementById('menuCity').addEventListener('click', () => {
            this.renderCityGrid();
            document.getElementById('cityModal').style.display = 'block';
        });
        document.getElementById('cityClose').addEventListener('click', () => {
            document.getElementById('cityModal').style.display = 'none';
        });
        document.querySelector('#cityModal .modal-overlay').addEventListener('click', () => {
            document.getElementById('cityModal').style.display = 'none';
        });

        // 开通会员按钮（Demo直接开通）
        document.querySelectorAll('.plan-btn').forEach(btn => {
            btn.addEventListener('click', () => this.activateVip());
        });

        // 组队和答题（Demo提示）
        document.getElementById('menuTeam').addEventListener('click', () => alert('🚧 组队返程功能开发中，敬请期待'));
        document.getElementById('menuQuestion').addEventListener('click', () => alert('🚧 答题库功能开发中，敬请期待'));
        document.getElementById('menuSettings').addEventListener('click', () => alert('🚧 设置页面开发中'));
    },

    // ============================================
    // 页面切换
    // ============================================
    switchTab(tabName) {
        document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`page-${tabName}`).classList.add('active');

        if (tabName === 'heatmap') {
            this.initHeatmapMap();
            this.renderPOIList();
        }
        if (tabName === 'data') {
            setTimeout(() => this.initCharts(), 100);
        }
    },

    // ============================================
    // 时钟
    // ============================================
    startClock() {
        const update = () => {
            const now = new Date();
            document.getElementById('currentTime').textContent =
                now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
            // 模拟天气
            const hours = now.getHours();
            if (hours >= 6 && hours < 18) {
                document.getElementById('weather').textContent = '28°C ☀️';
            } else {
                document.getElementById('weather').textContent = '23°C 🌙';
            }
        };
        update();
        setInterval(update, 30000);
    },

    // ============================================
    // 地图初始化
    // ============================================
    initMap() {
        if (this.config.AMAP_KEY === 'YOUR_AMAP_KEY') {
            // Demo模式：显示模拟地图
            this.showDemoMap();
            return;
        }
        this.loadAMapSDK();
    },

    loadAMapSDK() {
        const script = document.createElement('script');
        script.src = `https://webapi.amap.com/maps?v=2.0&key=${this.config.AMAP_KEY}&plugin=AMap.PlaceSearch,AMap.Geocoder`;
        script.onload = () => this.createAMap();
        document.head.appendChild(script);
    },

    createAMap() {
        this.state.map = new AMap.Map('mapContainer', {
            zoom: 14,
            center: this.config.center,
            mapStyle: 'amap://styles/dark',
            resizeEnable: true,
        });
        // 添加定位标记
        this.addLocationMarker();
        // 搜索周边POI
        this.searchNearbyPOI();
    },

    addLocationMarker() {
        const marker = new AMap.Marker({
            position: this.config.center,
            content: '<div style="width:20px;height:20px;border-radius:50%;background:linear-gradient(135deg,#6c5ce7,#a29bfe);border:3px solid #fff;box-shadow:0 0 15px rgba(108,92,231,0.6)"></div>',
            offset: new AMap.Pixel(-10, -10),
        });
        this.state.map.add(marker);
    },

    searchNearbyPOI() {
        if (!this.state.map) return;
        const placeSearch = new AMap.PlaceSearch({
            type: '酒吧|KTV|餐饮服务|娱乐场所',
            pageSize: 20,
            pageIndex: 1,
            city: this.config.city,
        });
        placeSearch.searchNearBy('', this.config.center, 5000, (status, result) => {
            if (status === 'complete' && result.poiList) {
                result.poiList.pois.forEach(poi => {
                    const marker = new AMap.Marker({
                        position: [poi.location.lng, poi.location.lat],
                        title: poi.name,
                    });
                    this.state.map.add(marker);
                });
            }
        });
    },

    // Demo模拟地图
    showDemoMap() {
        const container = document.getElementById('mapContainer');
        container.innerHTML = `
            <div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(135deg,#0f0f23 0%,#1a1a3e 50%,#0f0f23 100%);position:relative;overflow:hidden;">
                <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:radial-gradient(circle at 30% 40%, rgba(108,92,231,0.15) 0%, transparent 50%);"></div>
                <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:radial-gradient(circle at 70% 60%, rgba(162,155,254,0.1) 0%, transparent 40%);"></div>
                <div style="position:relative;z-index:1;text-align:center;">
                    <div style="font-size:60px;margin-bottom:16px;">🗺️</div>
                    <div style="font-size:18px;font-weight:700;color:#fff;margin-bottom:8px;">${this.config.city} · 智能走位</div>
                    <div style="font-size:13px;color:#888;margin-bottom:24px;">Demo模式 · 显示模拟数据</div>
                    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;max-width:300px;">
                        ${this.poiData.dinner.slice(0, 6).map(poi => `
                            <div style="display:flex;align-items:center;gap:6px;background:rgba(255,255,255,0.05);padding:8px 12px;border-radius:20px;font-size:12px;color:#ccc;">
                                <span>${poi.icon}</span>
                                <span>${poi.name}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div style="position:absolute;bottom:20px;left:50%;transform:translateX(-50%);background:rgba(108,92,231,0.15);padding:8px 20px;border-radius:20px;font-size:12px;color:#a29bfe;border:1px solid rgba(108,92,231,0.2);">
                    💡 配置高德API Key后显示真实地图
                </div>
            </div>
        `;
    },

    initHeatmapMap() {
        if (this.config.AMAP_KEY === 'YOUR_AMAP_KEY') {
            const container = document.getElementById('heatmapContainer');
            container.innerHTML = `
                <div style="width:100%;height:300px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0f0f23,#1a1a3e);">
                    <div style="text-align:center;color:#888;">
                        <div style="font-size:40px;margin-bottom:8px;">🔥</div>
                        <div style="font-size:13px;">热力地图 · Demo模式</div>
                        <div style="font-size:11px;color:#666;margin-top:4px;">配置高德Key后显示实时热力</div>
                    </div>
                </div>
            `;
        }
    },

    // ============================================
    // AI走位建议
    // ============================================
    getTimeSlot() {
        const h = new Date().getHours();
        if (h >= 17 && h < 22) return 'dinner';
        if (h >= 22 || h < 2) return 'snack';
        return 'late';
    },

    getTimeSlotName() {
        const slot = this.getTimeSlot();
        return { dinner: '晚餐档', snack: '夜宵档', late: '凌晨档' }[slot];
    },

    updateAISuggestion() {
        const slot = this.getTimeSlot();
        const suggestions = this.aiSuggestions[slot];
        const text = suggestions[Math.floor(Math.random() * suggestions.length)];

        const body = document.getElementById('aiSuggestion');
        body.innerHTML = '<div class="ai-loading">🤔 AI正在分析最佳走位...</div>';

        setTimeout(() => {
            body.textContent = text;
            document.getElementById('timeSlot').textContent = this.getTimeSlotName();

            const poiList = this.poiData[slot];
            const best = poiList[0];
            document.getElementById('orderRate').textContent = best.rate;
            document.getElementById('competition').textContent = best.compete;
        }, 1500);
    },

    // ============================================
    // 语音播报
    // ============================================
    toggleVoice() {
        const btn = document.getElementById('voiceBtn');
        const text = document.getElementById('aiSuggestion').textContent;

        if (this.state.isSpeaking) {
            speechSynthesis.cancel();
            this.state.isSpeaking = false;
            btn.classList.remove('speaking');
            btn.textContent = '🔊';
        } else {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'zh-CN';
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            utterance.onend = () => {
                this.state.isSpeaking = false;
                btn.classList.remove('speaking');
                btn.textContent = '🔊';
            };
            speechSynthesis.speak(utterance);
            this.state.isSpeaking = true;
            btn.classList.add('speaking');
            btn.textContent = '⏹️';
        }
    },

    // ============================================
    // 导航
    // ============================================
    navigateToBest() {
        const slot = this.getTimeSlot();
        const best = this.poiData[slot][0];
        if (this.config.AMAP_KEY !== 'YOUR_AMAP_KEY' && best) {
            window.open(`https://uri.amap.com/navigation?to=${best.name}&city=${this.config.city}`, '_blank');
        } else {
            alert(`🧭 导航前往：${best ? best.name : '暂无推荐'}\n（Demo模式，配置高德Key后可真实导航）`);
        }
    },

    // ============================================
    // POI列表
    // ============================================
    renderPOIList() {
        const list = this.poiData[this.state.currentPeriod];
        const container = document.getElementById('poiItems');
        container.innerHTML = list.map(poi => `
            <div class="poi-item">
                <div class="poi-icon">${poi.icon}</div>
                <div class="poi-info">
                    <div class="poi-name">${poi.name}</div>
                    <div class="poi-address">${poi.type} · 推荐指数 ${poi.score}</div>
                </div>
                <div class="poi-stats">
                    <div class="poi-rate">${poi.rate}</div>
                    <div class="poi-compete">${poi.compete}</div>
                </div>
            </div>
        `).join('');
    },

    // ============================================
    // 数据中心
    // ============================================
    generateDemoData() {
        const range = this.state.currentRange;
        let labels, income, orders;

        if (range === 'today') {
            labels = ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];
            income = [45, 80, 120, 95, 110, 130, 75];
            orders = [1, 2, 3, 2, 3, 3, 2];
        } else if (range === 'week') {
            labels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
            income = [320, 280, 350, 300, 420, 480, 380];
            orders = [8, 7, 9, 8, 11, 13, 10];
        } else {
            labels = ['第1周', '第2周', '第3周', '第4周'];
            income = [2100, 2400, 1900, 2650];
            orders = [55, 62, 50, 68];
        }

        return { labels, income, orders };
    },

    updateDataCenter() {
        const data = this.generateDemoData();
        const totalIncome = data.income.reduce((a, b) => a + b, 0);
        const totalOrders = data.orders.reduce((a, b) => a + b, 0);
        const hours = this.state.currentRange === 'today' ? 6 : this.state.currentRange === 'week' ? 38 : 120;
        const avgHourly = Math.round(totalIncome / hours);

        document.getElementById('todayIncome').textContent = `¥${totalIncome}`;
        document.getElementById('todayOrders').textContent = totalOrders;
        document.getElementById('todayHours').textContent = `${hours}h`;
        document.getElementById('todayAvg').textContent = `¥${avgHourly}/h`;

        // 更新图表
        if (this.state.incomeChart) {
            this.state.incomeChart.data.labels = data.labels;
            this.state.incomeChart.data.datasets[0].data = data.income;
            this.state.incomeChart.update();
        }
    },

    initCharts() {
        const data = this.generateDemoData();

        // 收入趋势图
        const incomeCtx = document.getElementById('incomeChart');
        if (!incomeCtx) return;
        if (this.state.incomeChart) this.state.incomeChart.destroy();

        this.state.incomeChart = new Chart(incomeCtx, {
            type: 'line',
            data: {
                labels: data.labels,
                datasets: [{
                    label: '流水(¥)',
                    data: data.income,
                    borderColor: '#6c5ce7',
                    backgroundColor: 'rgba(108,92,231,0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#a29bfe',
                    pointRadius: 4,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: '#666', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.03)' } },
                    y: { ticks: { color: '#666', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.03)' } },
                },
            },
        });

        // 时段分析饼图
        const hourCtx = document.getElementById('hourChart');
        if (!hourCtx) return;
        if (this.state.hourChart) this.state.hourChart.destroy();

        this.state.hourChart = new Chart(hourCtx, {
            type: 'bar',
            data: {
                labels: ['17-19', '19-21', '21-23', '23-01', '01-03'],
                datasets: [{
                    label: '单均价(¥)',
                    data: [35, 45, 55, 65, 80],
                    backgroundColor: [
                        'rgba(108,92,231,0.6)',
                        'rgba(162,155,254,0.6)',
                        'rgba(253,203,110,0.6)',
                        'rgba(0,184,148,0.6)',
                        'rgba(225,112,85,0.6)',
                    ],
                    borderRadius: 6,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: '#666', font: { size: 10 } }, grid: { display: false } },
                    y: { ticks: { color: '#666', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.03)' } },
                },
            },
        });
    },

    // ============================================
    // 养号管理
    // ============================================
    updateManagePage() {
        const h = new Date().getHours();
        // 动态计算建议上下线时间
        let online, offline;
        if (h < 12) {
            online = '17:00';
            offline = '00:30';
        } else if (h < 17) {
            online = '17:30';
            offline = '01:00';
        } else {
            online = '现在';
            offline = '01:00';
        }
        document.getElementById('onlineTime').textContent = online;
        document.getElementById('offlineTime').textContent = offline;

        // 模拟流水数据
        const todayIncome = Math.floor(Math.random() * 200) + 150;
        document.getElementById('alertIncome').textContent = `¥${todayIncome}`;
        const percent = Math.min((todayIncome / 500) * 100, 100);
        const progressFill = document.getElementById('incomeProgress');
        progressFill.style.width = percent + '%';
        progressFill.className = 'progress-fill' + (percent > 85 ? ' danger' : percent > 65 ? ' warning' : '');
        document.getElementById('alertWarning').style.display = percent > 80 ? 'block' : 'none';
    },

    // ============================================
    // 接单模式
    // ============================================
    startWork() {
        this.state.isWorking = true;
        this.state.workStartTime = Date.now();
        this.state.workOrders = Math.floor(Math.random() * 3);
        this.state.workIncome = Math.floor(Math.random() * 120);
        document.getElementById('workOverlay').style.display = 'flex';

        this.state.workTimer = setInterval(() => {
            const elapsed = Date.now() - this.state.workStartTime;
            const h = Math.floor(elapsed / 3600000);
            const m = Math.floor((elapsed % 3600000) / 60000);
            const s = Math.floor((elapsed % 60000) / 1000);
            document.getElementById('workTimer').textContent =
                `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

            // 模拟接单
            if (Math.random() < 0.02) {
                this.state.workOrders++;
                const addIncome = Math.floor(Math.random() * 40) + 25;
                this.state.workIncome += addIncome;
                document.getElementById('workOrders').textContent = this.state.workOrders;
                document.getElementById('workIncome').textContent = `¥${this.state.workIncome}`;
            }
        }, 1000);

        document.getElementById('workOrders').textContent = this.state.workOrders;
        document.getElementById('workIncome').textContent = `¥${this.state.workIncome}`;
    },

    stopWork() {
        this.state.isWorking = false;
        clearInterval(this.state.workTimer);
        document.getElementById('workOverlay').style.display = 'none';
        alert(`📊 本次接单报告\n\n时长：${document.getElementById('workTimer').textContent}\n单数：${this.state.workOrders}单\n流水：¥${this.state.workIncome}\n时薪：¥${Math.round(this.state.workIncome / Math.max(1, (Date.now() - this.state.workStartTime) / 3600000))}/h`);
    },

    // ============================================
    // 城市选择
    // ============================================
    renderCityGrid() {
        const grid = document.getElementById('cityGrid');
        grid.innerHTML = this.cities.map(city => `
            <div class="city-item ${city.name === this.config.city ? 'active' : ''}" data-city="${city.name}">
                ${city.name}
            </div>
        `).join('');
        grid.querySelectorAll('.city-item').forEach(item => {
            item.addEventListener('click', () => {
                const cityName = item.dataset.city;
                const city = this.cities.find(c => c.name === cityName);
                if (city) {
                    this.config.city = city.name;
                    this.config.cityCode = city.code;
                    this.config.center = city.center;
                    localStorage.setItem('driver_city', cityName);
                    document.getElementById('currentCity').textContent = cityName + ' ›';
                    document.getElementById('cityModal').style.display = 'none';
                    this.showDemoMap();
                    this.updateAISuggestion();
                }
            });
        });
    },

    // ============================================
    // VIP
    // ============================================
    activateVip() {
        this.state.isVip = true;
        localStorage.setItem('driver_vip', 'true');
        document.getElementById('userTag').textContent = '👑 VIP会员';
        document.getElementById('userTag').classList.add('vip');
        document.getElementById('memberModal').style.display = 'none';
        alert('🎉 VIP开通成功！\n\n已解锁全部功能：\n✅ AI智能走位\n✅ 养号提醒\n✅ 数据分析\n✅ 组队返程\n\n（Demo版本，实际支付待接入）');
    },
};

// 启动
document.addEventListener('DOMContentLoaded', () => App.init());
