# 🎓 Enhanced Student Schedule System

A complete student schedule management system with glassmorphism design.

## 🚀 Quick Start

### Prerequisites
- Python 3.6 or higher
- Web browser (Chrome, Firefox, Safari, Edge)

### Running the Application

1. **Start the Server**:
   ```bash
   python run_server.py
   ```
   Or alternatively:
   ```bash
   python -m http.server 8001
   ```

2. **Open in Browser**:
   - Go to: http://localhost:8001/index.html
   - The application will load automatically

## ✨ Features

- **Personal Schedule**: View individual student timetables
- **Group Free Slots**: Find common free time among multiple students
- **Search**: Search for specific students or courses
- **Date Navigation**: Navigate through different dates
- **Event Management**: View campus events
- **Responsive Design**: Glassmorphism UI design

## 🧪 Test Cases

**Test Personal Schedule**:
- Login: `2024MBA200`
- Date: September 8, 2025
- Should show: FP class at 8:30PM-10:00PM

**Test Group Free Slots**:
- Students: `2024MBA220, 2024MBA221, 2024MBA222`
- Date: September 8, 2025
- Should show: 1 common free slot at 08:00 AM-09:30 AM

## 📁 File Structure

- `index.html` - Main application interface
- `styles.css` - Glassmorphism styling with earth tone palette
- `script_static.js` - Application logic and functionality
- `processed_*.json` - Processed student and schedule data
- `data_processor_v2.py` - Data processing script (if needed)
- `*.csv` - Source data files

## 🔄 Reprocessing Data (Optional)

If you need to update the data:

```bash
python data_processor_v2.py
```

This will regenerate the JSON files from the CSV sources.

## 🎯 System Status

- ✅ All 325 students processed
- ✅ 251 schedule entries with 641 lectures
- ✅ Section matching works for all variations
- ✅ Group free slots functionality working
- ✅ Events properly filtered
- ✅ System Health Score: 70.2/100

## 🔧 Troubleshooting

**Port Issues**: If port 8001 is busy, the server will automatically try 8002, 8003, etc.

**Data Issues**: All data is pre-processed and ready to use. No additional setup required.

**Browser Cache**: Hard refresh (Ctrl+F5) if you see old data.

---

**System is fully functional and ready for production use!** 🚀