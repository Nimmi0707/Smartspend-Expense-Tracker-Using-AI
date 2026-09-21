// SmartSpend AI Expense Tracker - Main JavaScript File

class SmartSpend {
    constructor() {
        this.expenses = [];
        this.currentTab = 'dashboard';
        this.apiKey = '';
        this.charts = {};
        this.lastSummaryDate = null;
        this.lastWeeklySummaryDate = null;
        
        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.setupDateDefaults();
        this.updateDashboard();
        this.checkForAutoSummaries();
        this.loadSettings();
    }

    // Data Management
    loadData() {
        const savedExpenses = localStorage.getItem('smartspend_expenses');
        if (savedExpenses) {
            this.expenses = JSON.parse(savedExpenses);
        }

        const savedApiKey = localStorage.getItem('smartspend_api_key');
        if (savedApiKey) {
            this.apiKey = savedApiKey;
            document.getElementById('apiKey').value = savedApiKey;
        }

        const savedLastSummary = localStorage.getItem('smartspend_last_summary');
        if (savedLastSummary) {
            this.lastSummaryDate = savedLastSummary;
        }

        const savedLastWeeklySummary = localStorage.getItem('smartspend_last_weekly_summary');
        if (savedLastWeeklySummary) {
            this.lastWeeklySummaryDate = savedLastWeeklySummary;
        }
    }

    saveData() {
        localStorage.setItem('smartspend_expenses', JSON.stringify(this.expenses));
        if (this.apiKey) {
            localStorage.setItem('smartspend_api_key', this.apiKey);
        }
        if (this.lastSummaryDate) {
            localStorage.setItem('smartspend_last_summary', this.lastSummaryDate);
        }
        if (this.lastWeeklySummaryDate) {
            localStorage.setItem('smartspend_last_weekly_summary', this.lastWeeklySummaryDate);
        }
    }

    // Event Listeners Setup
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Expense Form
        document.getElementById('expenseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense();
        });

        // AI Suggest Button
        document.getElementById('aiSuggestBtn').addEventListener('click', () => {
            this.suggestCategory();
        });

        // Search
        document.getElementById('searchExpenses').addEventListener('input', (e) => {
            this.filterExpenses(e.target.value);
        });

        // AI Insights
        document.getElementById('generateInsightsBtn').addEventListener('click', () => {
            this.generateInsights();
        });

        // Settings
        document.getElementById('apiKey').addEventListener('change', (e) => {
            this.apiKey = e.target.value;
            this.saveData();
            this.updateAIStatus();
        });

        document.getElementById('darkMode').addEventListener('change', (e) => {
            this.toggleDarkMode(e.target.checked);
        });

        // Export/Import
        document.getElementById('exportCsvBtn').addEventListener('click', () => {
            this.exportToCSV();
        });

        document.getElementById('exportJsonBtn').addEventListener('click', () => {
            this.exportToJSON();
        });

        document.getElementById('importJsonBtn').addEventListener('click', () => {
            document.getElementById('importFile').click();
        });

        document.getElementById('importFile').addEventListener('change', (e) => {
            this.importFromJSON(e.target.files[0]);
        });

        document.getElementById('resetDataBtn').addEventListener('click', () => {
            this.resetAllData();
        });

        // Modal
        const modal = document.getElementById('editModal');
        const closeBtn = document.querySelector('.close');
        const cancelBtn = document.getElementById('cancelEdit');

        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        cancelBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });

        document.getElementById('editExpenseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateExpense();
        });
    }

    // Tab Management
    switchTab(tabName) {
    // Update navigation
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content visibility
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    this.currentTab = tabName;

    // Load tab-specific data dynamically
    switch (tabName) {
        case 'dashboard':
            this.updateDashboard();
            break;

        case 'add-expense':
            this.renderExpensesTable();
            break;

        case 'reports':
            // Generate daily and weekly summaries every time user visits
            this.generateDailySummary();
            this.generateWeeklySummary();
            break;

        default:
            break;
    }
}


    // Date Setup
    setupDateDefaults() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('expenseDate').value = today;
    }

    // Expense Management
    async addExpense() {
        const title = document.getElementById('expenseTitle').value.trim();
        const amount = parseFloat(document.getElementById('expenseAmount').value);
        const date = document.getElementById('expenseDate').value;
        const category = document.getElementById('expenseCategory').value;

        if (!title || !amount || !date || !category) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        const expense = {
            id: Date.now().toString(),
            title,
            amount,
            date,
            category,
            createdAt: new Date().toISOString()
        };

        this.expenses.unshift(expense);
        this.saveData();
        this.updateDashboard();
        this.renderExpensesTable();
        this.renderRecentExpenses();

        // Clear form
        document.getElementById('expenseForm').reset();
        this.setupDateDefaults();

        this.showNotification('Expense added successfully!', 'success');
    }

    async suggestCategory() {
        const title = document.getElementById('expenseTitle').value.trim();
        if (!title) {
            this.showNotification('Please enter an expense title first', 'error');
            return;
        }

        const suggestBtn = document.getElementById('aiSuggestBtn');
        const originalText = suggestBtn.innerHTML;
        suggestBtn.innerHTML = '<div class="loading"></div> Suggesting...';
        suggestBtn.disabled = true;

        try {
            const result = await this.getCategorySuggestion(title);
            document.getElementById('expenseCategory').value = result.category;
            this.showNotification(`AI suggested category: ${result.category} (via ${result.service})`, 'success');
        } catch (error) {
            console.error('AI suggestion error:', error);
            this.showNotification('Failed to get AI suggestion. Please try again.', 'error');
        } finally {
            suggestBtn.innerHTML = originalText;
            suggestBtn.disabled = false;
        }
    }

    async getCategorySuggestion(description) {
        // Hugging Face is optional. If no key is configured, use the
        // built-in local classifier so the feature always works.
        if (this.apiKey && this.apiKey.trim() !== '') {
            try {
                const result = await this.getHuggingFaceSuggestion(description);
                if (result && result !== "Other") {
                    return { category: result, service: 'Hugging Face' };
                }
            } catch (error) {
                console.warn('Hugging Face unavailable; using local AI fallback.', error);
            }
        }

        const localResult = this.getLocalAISuggestion(description);
        return { category: localResult, service: 'Smart Local AI' };
    }

    async getHuggingFaceSuggestion(description) {
        if (!this.apiKey) {
            throw new Error('No API key provided');
        }

        const API_URL = "https://api-inference.huggingface.co/models/facebook/bart-large-mnli";
        
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${this.apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                inputs: description,
                parameters: {
                    candidate_labels: ["Food", "Travel", "Shopping", "Bills", "Entertainment", "Health", "Other"]
                }
            })
        });

        if (!response.ok) {
            throw new Error(`Hugging Face API request failed: ${response.status}`);
        }

        const result = await response.json();
        return result?.labels?.[0] || "Other";
    }

    getLocalAISuggestion(description) {
        // Enhanced local AI with better pattern matching
        const text = description.toLowerCase();
        
        const patterns = {
            "Food": [
                /food|restaurant|grocery|meal|lunch|dinner|breakfast|coffee|pizza|burger|cafe|market|supermarket|dining|eat|kitchen|cook|delivery|takeout/i,
                /\b(mcdonald|kfc|subway|starbucks|domino|pizza hut)\b/i
            ],
            "Travel": [
                /flight|hotel|taxi|uber|lyft|gas|fuel|parking|train|bus|airport|travel|trip|vacation|car rental|metro|subway/i,
                /\b(airline|booking|expedia|booking\.com|airbnb)\b/i
            ],
            "Shopping": [
                /shopping|store|mall|amazon|clothes|shoes|electronics|gadget|online|purchase|retail|fashion|apparel/i,
                /\b(target|walmart|best buy|apple store|nike|adidas)\b/i
            ],
            "Bills": [
                /bill|electricity|water|internet|phone|rent|mortgage|insurance|utility|subscription|payment|due/i,
                /\b(verizon|att|comcast|netflix|spotify|hulu|disney)\b/i
            ],
            "Entertainment": [
                /movie|cinema|netflix|spotify|game|concert|theater|entertainment|fun|party|bar|club|alcohol/i,
                /\b(steam|playstation|xbox|nintendo|youtube|twitch)\b/i
            ],
            "Health": [
                /doctor|hospital|pharmacy|medicine|health|medical|dentist|clinic|therapy|gym|fitness|vitamin|supplement/i,
                /\b(cvs|walgreens|rite aid|kaiser|blue cross)\b/i
            ]
        };

        // Score each category based on pattern matches
        const scores = {};
        for (const [category, categoryPatterns] of Object.entries(patterns)) {
            scores[category] = 0;
            for (const pattern of categoryPatterns) {
                if (pattern.test(text)) {
                    scores[category]++;
                }
            }
        }

        // Return category with highest score, or "Other" if no matches
        const bestCategory = Object.keys(scores).reduce((a, b) => scores[a] > scores[b] ? a : b);
        return scores[bestCategory] > 0 ? bestCategory : "Other";
    }

    editExpense(id) {
        const expense = this.expenses.find(e => e.id === id);
        if (!expense) return;

        document.getElementById('editExpenseId').value = expense.id;
        document.getElementById('editExpenseTitle').value = expense.title;
        document.getElementById('editExpenseAmount').value = expense.amount;
        document.getElementById('editExpenseDate').value = expense.date;
        document.getElementById('editExpenseCategory').value = expense.category;

        document.getElementById('editModal').style.display = 'block';
    }

    updateExpense() {
        const id = document.getElementById('editExpenseId').value;
        const title = document.getElementById('editExpenseTitle').value.trim();
        const amount = parseFloat(document.getElementById('editExpenseAmount').value);
        const date = document.getElementById('editExpenseDate').value;
        const category = document.getElementById('editExpenseCategory').value;

        if (!title || !amount || !date || !category) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        const expenseIndex = this.expenses.findIndex(e => e.id === id);
        if (expenseIndex === -1) return;

        this.expenses[expenseIndex] = {
            ...this.expenses[expenseIndex],
            title,
            amount,
            date,
            category
        };

        this.saveData();
        this.updateDashboard();
        this.renderExpensesTable();
        this.renderRecentExpenses();

        document.getElementById('editModal').style.display = 'none';
        this.showNotification('Expense updated successfully!', 'success');
    }

    deleteExpense(id) {
        if (!confirm('Are you sure you want to delete this expense?')) return;

        this.expenses = this.expenses.filter(e => e.id !== id);
        this.saveData();
        this.updateDashboard();
        this.renderExpensesTable();
        this.renderRecentExpenses();

        this.showNotification('Expense deleted successfully!', 'success');
    }

    // Table Rendering
    renderExpensesTable() {
        const tbody = document.getElementById('expensesTableBody');
        const searchTerm = document.getElementById('searchExpenses').value.toLowerCase();

        let filteredExpenses = this.expenses;
        if (searchTerm) {
            filteredExpenses = this.expenses.filter(expense => 
                expense.title.toLowerCase().includes(searchTerm) ||
                expense.category.toLowerCase().includes(searchTerm) ||
                expense.amount.toString().includes(searchTerm)
            );
        }

        if (filteredExpenses.length === 0) {
            tbody.innerHTML = '<tr class="no-data-row"><td colspan="5">No expenses found</td></tr>';
            return;
        }

        tbody.innerHTML = filteredExpenses.map(expense => `
            <tr>
                <td>${this.formatDate(expense.date)}</td>
                <td>${this.escapeHtml(expense.title)}</td>
                <td><span class="category-badge">${this.escapeHtml(expense.category)}</span></td>
                <td class="expense-amount">₹${expense.amount.toFixed(2)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit-btn" onclick="smartSpend.editExpense('${expense.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete-btn" onclick="smartSpend.deleteExpense('${expense.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    filterExpenses(searchTerm) {
        this.renderExpensesTable();
    }

    // Dashboard Updates
    updateDashboard() {
        this.updateSummaryCards();
        this.updateCharts();
        this.renderRecentExpenses();
    }

    updateSummaryCards() {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const monthlyExpenses = this.expenses.filter(e => e.date.startsWith(currentMonth));
        
        const totalMonthly = monthlyExpenses.reduce((sum, e) => sum + e.amount, 0);
        const daysInMonth = new Date().getDate();
        const dailyAverage = daysInMonth > 0 ? totalMonthly / daysInMonth : 0;

        // Top category
        const categoryTotals = {};
        monthlyExpenses.forEach(e => {
            categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
        });

        const topCategory = Object.keys(categoryTotals).reduce((a, b) => 
            categoryTotals[a] > categoryTotals[b] ? a : b, 'None'
        );

        document.getElementById('totalMonthly').textContent = `₹${totalMonthly.toFixed(2)}`;
        document.getElementById('dailyAverage').textContent = `₹${dailyAverage.toFixed(2)}`;
        document.getElementById('topCategory').textContent = topCategory;
    }

    updateCharts() {
        this.updatePieChart();
        this.updateBarChart();
    }

    updatePieChart() {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const monthlyExpenses = this.expenses.filter(e => e.date.startsWith(currentMonth));
        
        const categoryTotals = {};
        monthlyExpenses.forEach(e => {
            categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
        });

        const categories = Object.keys(categoryTotals);
        const amounts = Object.values(categoryTotals);

        const ctx = document.getElementById('pieChart').getContext('2d');
        
        if (this.charts.pie) {
            this.charts.pie.destroy();
        }

        this.charts.pie = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: categories,
                datasets: [{
                    data: amounts,
                    backgroundColor: [
                        '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
                        '#8b5cf6', '#06b6d4', '#84cc16'
                    ],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    updateBarChart() {
        const currentYear = new Date().getFullYear();
        const monthlyData = {};

        // Initialize all months
        for (let i = 1; i <= 12; i++) {
            const month = `${currentYear}-${i.toString().padStart(2, '0')}`;
            monthlyData[month] = 0;
        }

        // Calculate monthly totals
        this.expenses.forEach(e => {
            if (e.date.startsWith(currentYear)) {
                const month = e.date.slice(0, 7);
                monthlyData[month] = (monthlyData[month] || 0) + e.amount;
            }
        });

        const months = Object.keys(monthlyData).map(m => {
            const date = new Date(m + '-01');
            return date.toLocaleDateString('en-US', { month: 'short' });
        });
        const amounts = Object.values(monthlyData);

        const ctx = document.getElementById('barChart').getContext('2d');
        
        if (this.charts.bar) {
            this.charts.bar.destroy();
        }

        this.charts.bar = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: months,
                datasets: [{
                    label: 'Monthly Spending',
                    data: amounts,
                    backgroundColor: '#3b82f6',
                    borderColor: '#2563eb',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '₹' + value.toFixed(0);
                            }
                        }
                    }
                }
            }
        });
    }

    renderRecentExpenses() {
        const recentExpenses = this.expenses.slice(0, 5);
        const container = document.getElementById('recentExpensesList');

        if (recentExpenses.length === 0) {
            container.innerHTML = '<p class="no-data">No expenses yet. Add your first expense!</p>';
            return;
        }

        container.innerHTML = recentExpenses.map(expense => `
            <div class="expense-item">
                <div class="expense-info">
                    <div class="expense-title">${this.escapeHtml(expense.title)}</div>
                    <div class="expense-meta">${this.escapeHtml(expense.category)} • ${this.formatDate(expense.date)}</div>
                </div>
                <div class="expense-amount">₹${expense.amount.toFixed(2)}</div>
            </div>
        `).join('');
    }

    // AI Insights
    async generateInsights() {
        if (this.expenses.length === 0) {
            this.showNotification('Add some expenses first to generate insights', 'error');
            return;
        }

        const insightsBtn = document.getElementById('generateInsightsBtn');
        const originalText = insightsBtn.innerHTML;
        insightsBtn.innerHTML = '<div class="loading"></div> Generating...';
        insightsBtn.disabled = true;

        try {
            const insights = await this.getAIInsights();
            this.displayInsights(insights);
        } catch (error) {
            console.error('AI insights error:', error);
            this.showNotification('Failed to generate insights. Please try again.', 'error');
        } finally {
            insightsBtn.innerHTML = originalText;
            insightsBtn.disabled = false;
        }
    }

    async getAIInsights() {
        // For demo purposes, we'll generate mock insights based on expense data
        // In a real implementation, you would send this data to an AI service
        
        const currentWeek = this.getCurrentWeekExpenses();
        const currentMonth = this.getCurrentMonthExpenses();
        
        const insights = [];

        // Insight 1: Spending trend
        if (currentWeek.length > 0) {
            const weekTotal = currentWeek.reduce((sum, e) => sum + e.amount, 0);
            const avgDaily = weekTotal / 7;
            
            if (avgDaily > 2000) {
                insights.push({
                    title: "High Daily Spending",
                    content: `Your average daily spending this week is ₹${avgDaily.toFixed(2)}. Consider reviewing your expenses to identify areas for savings.`
                });
            } else {
                insights.push({
                    title: "Good Spending Control",
                    content: `Great job! Your average daily spending of ₹${avgDaily.toFixed(2)} shows good financial discipline.`
                });
            }
        }

        // Insight 2: Category analysis
        const categoryTotals = {};
        currentMonth.forEach(e => {
            categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
        });

        const topCategory = Object.keys(categoryTotals).reduce((a, b) => 
            categoryTotals[a] > categoryTotals[b] ? a : b, null
        );

        if (topCategory) {
            const topAmount = categoryTotals[topCategory];
            const totalMonthly = Object.values(categoryTotals).reduce((a, b) => a + b, 0);
            const percentage = (topAmount / totalMonthly * 100).toFixed(1);

            insights.push({
                title: "Top Spending Category",
                content: `${topCategory} accounts for ${percentage}% of your monthly spending (₹${topAmount.toFixed(2)}). Consider if this aligns with your financial goals.`
            });
        }

        // Insight 3: Consistency check
        if (currentMonth.length >= 7) {
            const dailySpending = {};
            currentMonth.forEach(e => {
                const day = e.date;
                dailySpending[day] = (dailySpending[day] || 0) + e.amount;
            });

            const amounts = Object.values(dailySpending);
            const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
            const variance = amounts.reduce((sum, amount) => sum + Math.pow(amount - avg, 2), 0) / amounts.length;
            const stdDev = Math.sqrt(variance);

            if (stdDev < avg * 0.3) {
                insights.push({
                    title: "Consistent Spending Pattern",
                    content: "Your spending shows good consistency. This predictability can help with better budget planning."
                });
            } else {
                insights.push({
                    title: "Variable Spending Pattern",
                    content: "Your spending varies significantly day to day. Consider tracking patterns to identify triggers for higher spending days."
                });
            }
        }

        // If no insights generated, provide a general one
        if (insights.length === 0) {
            insights.push({
                title: "Getting Started",
                content: "Keep adding expenses to get personalized insights about your spending habits and financial patterns."
            });
        }

        return insights;
    }

    displayInsights(insights) {
        const container = document.getElementById('insightsContent');
        
        container.innerHTML = insights.map(insight => `
            <div class="insight-item">
                <h4>${this.escapeHtml(insight.title)}</h4>
                <p>${this.escapeHtml(insight.content)}</p>
            </div>
        `).join('');
    }

    // Auto Summaries
    checkForAutoSummaries() {
        const today = new Date().toISOString().split('T')[0];
        
        // Daily summary
        if (this.lastSummaryDate !== today) {
            this.generateDailySummary();
            this.lastSummaryDate = today;
            this.saveData();
        }

        // Weekly summary (every 7 days)
        const lastWeeklyDate = this.lastWeeklySummaryDate ? new Date(this.lastWeeklySummaryDate) : null;
        const daysSinceLastWeekly = lastWeeklyDate ? 
            Math.floor((new Date() - lastWeeklyDate) / (1000 * 60 * 60 * 24)) : 7;

        if (daysSinceLastWeekly >= 7) {
            this.generateWeeklySummary();
            this.lastWeeklySummaryDate = today;
            this.saveData();
        }
    }

    generateDailySummary() {
        const today = new Date().toISOString().split('T')[0];
        const todayExpenses = this.expenses.filter(e => e.date === today);
        
        if (todayExpenses.length === 0) return;

        const total = todayExpenses.reduce((sum, e) => sum + e.amount, 0);
        const categoryTotals = {};
        todayExpenses.forEach(e => {
            categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
        });

        const topCategory = Object.keys(categoryTotals).reduce((a, b) => 
            categoryTotals[a] > categoryTotals[b] ? a : b
        );

        const summary = {
            date: today,
            total: total,
            count: todayExpenses.length,
            topCategory: topCategory,
            categories: categoryTotals
        };

        this.displayDailySummary(summary);
    }

    generateWeeklySummary() {
        const weekExpenses = this.getCurrentWeekExpenses();
        
        if (weekExpenses.length === 0) return;

        const total = weekExpenses.reduce((sum, e) => sum + e.amount, 0);
        const categoryTotals = {};
        weekExpenses.forEach(e => {
            categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
        });

        const topCategory = Object.keys(categoryTotals).reduce((a, b) => 
            categoryTotals[a] > categoryTotals[b] ? a : b
        );

        const summary = {
            weekStart: this.getWeekStart(),
            total: total,
            count: weekExpenses.length,
            topCategory: topCategory,
            categories: categoryTotals,
            dailyAverage: total / 7
        };

        this.displayWeeklySummary(summary);
    }

    displayDailySummary(summary) {
        const container = document.getElementById('dailySummary');
        container.innerHTML = `
            <div class="summary-stats">
                <p><strong>Date:</strong> ${this.formatDate(summary.date)}</p>
                <p><strong>Total Spent:</strong> ₹${summary.total.toFixed(2)}</p>
                <p><strong>Expenses:</strong> ${summary.count}</p>
                <p><strong>Top Category:</strong> ${summary.topCategory}</p>
            </div>
        `;
    }

    displayWeeklySummary(summary) {
        const container = document.getElementById('weeklySummary');
        container.innerHTML = `
            <div class="summary-stats">
                <p><strong>Week of:</strong> ${this.formatDate(summary.weekStart)}</p>
                <p><strong>Total Spent:</strong> ₹${summary.total.toFixed(2)}</p>
                <p><strong>Daily Average:</strong> ₹${summary.dailyAverage.toFixed(2)}</p>
                <p><strong>Expenses:</strong> ${summary.count}</p>
                <p><strong>Top Category:</strong> ${summary.topCategory}</p>
            </div>
        `;
    }

    // Settings Management
    loadSettings() {
        const darkMode = localStorage.getItem('smartspend_dark_mode') === 'true';
        document.getElementById('darkMode').checked = darkMode;
        this.toggleDarkMode(darkMode);
        this.updateAIStatus();
    }

    updateAIStatus() {
        const hfStatus = document.getElementById('hfStatus');
        const hfIndicator = hfStatus.querySelector('.status-indicator');
        const hfText = hfStatus.querySelector('span:last-child');
        
        if (this.apiKey && this.apiKey.trim() !== '') {
            hfIndicator.className = 'status-indicator active';
            hfText.textContent = 'Hugging Face: Ready';
        } else {
            hfIndicator.className = 'status-indicator inactive';
            hfText.textContent = 'Hugging Face: Not configured';
        }
    }

    toggleDarkMode(enabled) {
        if (enabled) {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
        localStorage.setItem('smartspend_dark_mode', enabled.toString());
    }

    // Export/Import
    exportToCSV() {
        if (this.expenses.length === 0) {
            this.showNotification('No expenses to export', 'error');
            return;
        }

        const headers = ['Date', 'Title', 'Category', 'Amount'];
        const csvContent = [
            headers.join(','),
            ...this.expenses.map(expense => [
                expense.date,
                `"${expense.title}"`,
                expense.category,
                expense.amount
            ].join(','))
        ].join('\n');

        this.downloadFile(csvContent, 'smartspend_expenses.csv', 'text/csv');
        this.showNotification('Expenses exported to CSV successfully!', 'success');
    }

    exportToJSON() {
        const data = {
            expenses: this.expenses,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };

        this.downloadFile(JSON.stringify(data, null, 2), 'smartspend_backup.json', 'application/json');
        this.showNotification('Data exported to JSON successfully!', 'success');
    }

    importFromJSON(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.expenses && Array.isArray(data.expenses)) {
                    this.expenses = data.expenses;
                    this.saveData();
                    this.updateDashboard();
                    this.renderExpensesTable();
                    this.showNotification('Data imported successfully!', 'success');
                } else {
                    this.showNotification('Invalid file format', 'error');
                }
            } catch (error) {
                this.showNotification('Error reading file', 'error');
            }
        };
        reader.readAsText(file);
    }

    resetAllData() {
        if (!confirm('Are you sure you want to delete ALL data? This action cannot be undone.')) {
            return;
        }

        this.expenses = [];
        this.apiKey = '';
        this.lastSummaryDate = null;
        this.lastWeeklySummaryDate = null;
        
        localStorage.removeItem('smartspend_expenses');
        localStorage.removeItem('smartspend_api_key');
        localStorage.removeItem('smartspend_last_summary');
        localStorage.removeItem('smartspend_last_weekly_summary');
        localStorage.removeItem('smartspend_dark_mode');

        document.getElementById('apiKey').value = '';
        document.getElementById('darkMode').checked = false;
        document.documentElement.removeAttribute('data-theme');

        this.updateDashboard();
        this.renderExpensesTable();
        this.showNotification('All data has been reset', 'success');
    }

    // Utility Functions
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            z-index: 10000;
            animation: slideIn 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    getCurrentWeekExpenses() {
        const today = new Date();
        const weekStart = this.getWeekStart();
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        return this.expenses.filter(expense => {
            const expenseDate = new Date(expense.date);
            return expenseDate >= new Date(weekStart) && expenseDate <= weekEnd;
        });
    }

    getCurrentMonthExpenses() {
        const currentMonth = new Date().toISOString().slice(0, 7);
        return this.expenses.filter(e => e.date.startsWith(currentMonth));
    }

    getWeekStart() {
        const today = new Date();
        const dayOfWeek = today.getDay();
        const diff = today.getDate() - dayOfWeek;
        const weekStart = new Date(today.setDate(diff));
        return weekStart.toISOString().split('T')[0];
    }
}

// Add notification animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    
    .category-badge {
        background: #e0e7ff;
        color: #3730a3;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-size: 0.8rem;
        font-weight: 500;
    }
    
    [data-theme="dark"] .category-badge {
        background: #3730a3;
        color: #e0e7ff;
    }
`;
document.head.appendChild(style);

// Initialize the app
let smartSpend;
document.addEventListener('DOMContentLoaded', () => {
    smartSpend = new SmartSpend();
});
