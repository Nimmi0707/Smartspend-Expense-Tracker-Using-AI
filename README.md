# SmartSpend 💸 – AI Expense Tracker

SmartSpend is a responsive web-based expense tracker that helps users record,
organize, analyze, and visualize everyday expenses.

The application supports **Indian Rupee (₹)** and includes dashboard analytics,
expense management, smart categorization, spending insights, reports, search,
and data export.

## ✨ Features

### 📊 Interactive Dashboard
- Total monthly spending
- Daily average spending
- Top spending category
- Category-wise expense visualization
- Monthly spending trends
- Recent expenses overview

### 📝 Expense Management
- Add, edit, and delete expenses
- Expense categories
- Date and amount tracking
- Real-time expense search
- Indian Rupee (₹) support
- Browser-based data persistence using LocalStorage

### 🤖 Smart AI Categorization
- Built-in local keyword and pattern-based categorization
- Works without an API key
- Optional Hugging Face integration for advanced text classification
- Automatic fallback to local categorization if the online AI service is unavailable

### 🧠 Spending Insights
- Spending pattern analysis
- Category-based insights
- Weekly and monthly summaries
- Spending trend analysis
- Suggestions based on expense history

### 📈 Data Visualization
- Interactive category-wise pie chart
- Monthly spending bar chart
- Dynamic dashboard updates

### ⚙️ Settings & Data Management
- Dark and light mode
- Optional AI service configuration
- Export expenses to CSV
- JSON backup and restore
- Reset expense data

## 🎨 Design
- Modern responsive interface
- Mobile-friendly layout
- Clean dashboard
- Smooth animations and transitions
- Dark mode
- Professional charts and icons
- Accessible form controls

## 🛠️ Technologies Used
- **HTML5** – application structure
- **CSS3** – styling and responsive design
- **JavaScript (ES6+)** – application logic and interactivity
- **Chart.js** – data visualization
- **Font Awesome** – icons
- **LocalStorage** – client-side data persistence
- **Hugging Face API** – optional advanced categorization

## 📂 Project Structure

```text
SmartSpend-Expense-Tracker-Using-AI/
│
├── index.html
├── style.css
├── script.js
└── README.md
```

## 🚀 How to Run

1. Download or clone the repository.
2. Open `index.html` in a modern web browser.
3. Add expenses from the **Add Expense** tab.
4. Use **AI Suggest Category** to automatically categorize an expense.
5. Explore the Dashboard, Insights, and Reports sections.

No installation or build process is required.

## 🔐 Security Note

**Never commit API keys, Hugging Face tokens, passwords, or other secrets to GitHub.**

This repository contains **no hard-coded Hugging Face token**.

If you choose to use the optional Hugging Face integration:
- Enter your own token through the Settings page.
- Do not paste the token into `index.html`, `script.js`, `README.md`, or any other source file.
- Use the minimum permissions required.
- For production applications, use a backend/server-side proxy instead of exposing API credentials in browser code.

## 🔒 Privacy

Expense records are stored in the browser using LocalStorage.

If optional Hugging Face categorization is enabled, the expense description is
sent to the Hugging Face API for classification. Do not enter sensitive or
confidential information into the application.

## 📤 Export & Backup

SmartSpend supports:
- CSV export for spreadsheet analysis
- JSON export for backup
- JSON import for restoring expense data

## 🌐 Browser Support

Works with modern versions of:
- Google Chrome
- Microsoft Edge
- Mozilla Firefox
- Safari
- Mobile browsers

## 👩‍💻 Author

**Nimmi Singh**

M.Tech CSE | Web Development | AI & Machine Learning

---

⭐ If you find this project useful, consider giving the repository a star.
