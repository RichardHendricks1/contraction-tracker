// 宫缩记录应用
class ContractionTracker {
    constructor() {
        this.contractions = [];
        this.activeContraction = null;
        this.timerInterval = null;
        
        this.initializeElements();
        this.loadFromStorage();
        this.bindEvents();
        this.updateUI();
        this.renderRecentList();
    }

    // 初始化DOM元素引用
    initializeElements() {
        this.contractionButton = document.getElementById('contractionButton');
        this.buttonText = document.getElementById('buttonText');
        this.statusCard = document.getElementById('statusCard');
        this.statusIcon = document.getElementById('statusIcon');
        this.statusTitle = document.getElementById('statusTitle');
        this.statusTime = document.getElementById('statusTime');
        this.currentDuration = document.getElementById('currentDuration');
        this.durationValue = document.getElementById('durationValue');
        this.clearHistoryBtn = document.getElementById('clearHistoryBtn');
        this.recentList = document.getElementById('recentList');

        // 统计元素
        this.lastDuration = document.getElementById('lastDuration');
        this.lastInterval = document.getElementById('lastInterval');
        this.hourlyCount = document.getElementById('hourlyCount');
        this.avgDuration = document.getElementById('avgDuration');
    }

    // 从localStorage加载数据
    loadFromStorage() {
        const saved = localStorage.getItem('contraction_data');
        if (saved) {
            const data = JSON.parse(saved);
            this.contractions = data.contractions || [];
        }
    }

    // 保存数据到localStorage
    saveToStorage() {
        localStorage.setItem('contraction_data', JSON.stringify({
            contractions: this.contractions
        }));
    }

    // 绑定事件
    bindEvents() {
        this.contractionButton.addEventListener('click', () => this.toggleContraction());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
    }

    // 切换宫缩记录状态
    toggleContraction() {
        if (this.activeContraction) {
            this.stopContraction();
        } else {
            this.startContraction();
        }
    }

    // 开始记录宫缩
    startContraction() {
        this.activeContraction = {
            startTime: new Date().toISOString(),
            endTime: null,
            duration: null
        };

        this.updateUI();
        this.startTimer();

        // 播放提示音（可选）
        this.playSound('start');
    }

    // 停止记录宫缩
    stopContraction() {
        if (!this.activeContraction) return;

        const now = new Date();
        this.activeContraction.endTime = now.toISOString();
        const start = new Date(this.activeContraction.startTime);
        this.activeContraction.duration = Math.floor((now - start) / 1000); // 秒

        this.contractions.push(this.activeContraction);
        this.activeContraction = null;

        this.saveToStorage();
        this.stopTimer();
        this.updateUI();
        this.renderRecentList();

        // 播放提示音（可选）
        this.playSound('stop');
    }

    // 开始计时器
    startTimer() {
        this.stopTimer();
        this.timerInterval = setInterval(() => {
            this.updateDurationDisplay();
        }, 100);
    }

    // 停止计时器
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    // 更新持续时间显示
    updateDurationDisplay() {
        if (!this.activeContraction) return;

        const now = new Date();
        const start = new Date(this.activeContraction.startTime);
        const duration = Math.floor((now - start) / 1000);
        
        const minutes = Math.floor(duration / 60);
        const seconds = duration % 60;
        
        this.durationValue.textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    // 更新UI状态
    updateUI() {
        if (this.activeContraction) {
            // 宫缩进行中
            this.statusCard.classList.add('active');
            this.statusIcon.textContent = '🎯';
            this.statusTitle.textContent = '宫缩进行中';
            this.statusTime.textContent = new Date(this.activeContraction.startTime).toLocaleTimeString('zh-CN');
            this.currentDuration.style.display = 'block';
            this.contractionButton.setAttribute('active', '');
            this.buttonText.textContent = '结束宫缩';
        } else {
            // 没有宫缩
            this.statusCard.classList.remove('active');
            this.statusIcon.textContent = '😴';
            this.statusTitle.textContent = '未开始记录';
            this.statusTime.textContent = '--:--';
            this.currentDuration.style.display = 'none';
            this.contractionButton.removeAttribute('active');
            this.buttonText.textContent = '开始记录宫缩';
        }

        this.updateStats();
    }

    // 更新统计数据
    updateStats() {
        if (this.contractions.length === 0) {
            this.lastDuration.textContent = '--';
            this.lastInterval.textContent = '--';
            this.hourlyCount.textContent = '0';
            this.avgDuration.textContent = '--';
            return;
        }

        const last = this.contractions[this.contractions.length - 1];
        
        // 本次持续时间
        this.lastDuration.textContent = last.duration;

        // 距离上次宫缩的间隔
        if (this.contractions.length > 1) {
            const prevLast = this.contractions[this.contractions.length - 2];
            const prevEnd = new Date(prevLast.endTime);
            const currStart = new Date(last.startTime);
            const interval = Math.floor((currStart - prevEnd) / 1000 / 60); // 分钟
            this.lastInterval.textContent = interval;
        } else {
            this.lastInterval.textContent = '--';
        }

        // 1小时内的宫缩次数
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const hourly = this.contractions.filter(c => new Date(c.startTime) >= oneHourAgo).length;
        this.hourlyCount.textContent = hourly;

        // 平均持续时间
        const totalDuration = this.contractions.reduce((sum, c) => sum + c.duration, 0);
        const avg = Math.round(totalDuration / this.contractions.length);
        this.avgDuration.textContent = avg;

        // 警告提示
        if (hourly >= 6) {
            this.hourlyCount.style.color = '#f44336';
        } else {
            this.hourlyCount.style.color = '#4a4a4a';
        }
    }

    // 渲染最近记录
    renderRecentList() {
        if (this.contractions.length === 0) {
            this.recentList.innerHTML = `
                <div class="empty-history">
                    <div class="empty-icon">📝</div>
                    <p>还没有记录<br>点击"开始记录宫缩"开始第一次记录</p>
                </div>
            `;
            return;
        }

        // 按开始时间倒序排列，显示最近10条
        const recent = [...this.contractions].reverse().slice(0, 10);

        this.recentList.innerHTML = recent.map((c, index) => {
            const start = new Date(c.startTime);
            const end = new Date(c.endTime);
            
            const timeStr = start.toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });

            const duration = c.duration;
            const minutes = Math.floor(duration / 60);
            const seconds = duration % 60;
            const durationStr = minutes > 0 
                ? `${minutes}分${seconds}秒`
                : `${seconds}秒`;

            // 计算间隔（如果是第二条及以后）
            let intervalStr = '';
            if (index < recent.length - 1) {
                const next = recent[index + 1];
                const nextEnd = new Date(next.endTime);
                const currStart = start;
                const interval = Math.floor((currStart - nextEnd) / 1000 / 60);
                intervalStr = `间隔 ${interval} 分钟`;
            }

            return `
                <div class="recent-item">
                    <div class="recent-info">
                        <div class="recent-time">${timeStr}</div>
                        <div class="recent-details">${intervalStr || '首次记录'}</div>
                    </div>
                    <div class="recent-duration">${durationStr}</div>
                </div>
            `;
        }).join('');
    }

    // 清空历史记录
    clearHistory() {
        if (!confirm('确定要清空所有宫缩记录吗？')) return;

        this.contractions = [];
        this.activeContraction = null;
        this.saveToStorage();
        this.stopTimer();
        this.updateUI();
        this.renderRecentList();
    }

    // 播放提示音（可选）
    playSound(type) {
        // 这里可以添加提示音播放逻辑
        // 需要音频文件支持
        console.log(`Sound: ${type}`);
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new ContractionTracker();
});
