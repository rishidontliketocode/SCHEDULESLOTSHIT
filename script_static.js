// Enhanced Student Schedule System - Static JSON Version
// Works directly with JSON files without API server

// Global State Management
let scheduleData = [];
let enrollmentData = [];
let studentsData = [];
let classroomData = {};
let currentStudent = null;
let currentSelectedDate = new Date();
let selectedGroupDate = new Date();
let currentView = 'personal';

// UI State
let searchVisible = false;
let datePickerVisible = false;
let sidebarOpen = false;

// Subject Colors for Dynamic Assignment
const subjectColors = ['iris', 'solar', 'cosmic', 'aurora', 'nebula', 'quantum', 'plasma', 'stellar'];
const subjectColorMap = new Map();

// ============================================================================
// INITIALIZATION AND DATA LOADING
// ============================================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Schedule Matrix Application Starting...');
    
    initializeEventListeners();
    loadApplicationData();
    setDefaultDates();
    
    hideLoadingSpinner();
});

function initializeEventListeners() {
    // Navigation
    document.getElementById('nav-personal').addEventListener('click', () => switchToView('personal'));
    document.getElementById('nav-group').addEventListener('click', () => switchToView('group'));
    
    // Sidebar toggle
    document.getElementById('sidebar-toggle').addEventListener('click', toggleSidebar);
    
    // Login form
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    
    // Control buttons
    document.getElementById('search-toggle').addEventListener('click', toggleSearch);
    document.getElementById('date-picker-toggle').addEventListener('click', toggleDatePicker);
    document.getElementById('refresh-btn').addEventListener('click', refreshData);
    
    // Panel close buttons
    document.getElementById('search-close').addEventListener('click', () => toggleSearch(false));
    document.getElementById('date-picker-close').addEventListener('click', () => toggleDatePicker(false));
    
    // Date navigation
    document.getElementById('prev-day').addEventListener('click', navigateToPreviousDay);
    document.getElementById('next-day').addEventListener('click', navigateToNextDay);
    document.getElementById('date-picker-apply').addEventListener('click', applyDatePicker);
    
    // Group finder
    document.getElementById('add-student-btn').addEventListener('click', addStudentInput);
    document.getElementById('analyze-btn').addEventListener('click', analyzeGroupFreeSlots);
    document.getElementById('clear-inputs-btn').addEventListener('click', clearGroupInputs);
    
    // Search functionality
    document.getElementById('search-input').addEventListener('input', handleSearch);
    
    // Logout
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
}

async function loadApplicationData() {
    try {
        console.log('📡 Loading application data...');
        showLoadingState('Loading application data...');
        
        // Load all data from JSON files
        const [studentsResponse, enrollmentResponse, scheduleResponse, classroomResponse] = await Promise.all([
            fetch('processed_students.json'),
            fetch('processed_enrollment.json'),
            fetch('processed_schedule_with_classrooms.json'),
            fetch('classroom_mapping.json')
        ]);
        
        if (!studentsResponse.ok || !enrollmentResponse.ok || !scheduleResponse.ok || !classroomResponse.ok) {
            throw new Error('Failed to load application data');
        }
        
        studentsData = await studentsResponse.json();
        enrollmentData = await enrollmentResponse.json();
        scheduleData = await scheduleResponse.json();
        classroomData = await classroomResponse.json();
        
        console.log('✅ Application data loaded successfully');
        console.log(`📊 Data Summary: ${studentsData.length} students, ${scheduleData.length} schedule entries`);
        
        hideLoadingSpinner();
        
    } catch (error) {
        console.error('❌ Failed to load application data:', error);
        showError('Failed to load application data. Please ensure all JSON files are present.');
        hideLoadingSpinner();
    }
}

function setDefaultDates() {
    // Set to September 8, 2025 (when we have schedule data)
    const scheduleDate = new Date('2025-09-08');
    const dateStr = scheduleDate.toISOString().split('T')[0];
    
    currentSelectedDate = scheduleDate;
    selectedGroupDate = scheduleDate;
    document.getElementById('group-date-input').value = dateStr;
    document.getElementById('date-picker-input').value = dateStr;
}

// ============================================================================
// AUTHENTICATION AND USER MANAGEMENT
// ============================================================================

async function handleLogin(event) {
    event.preventDefault();
    
    const rollNumber = document.getElementById('roll-number').value.trim().toUpperCase();
    
    // Validation
    if (!rollNumber) {
        showError('Please enter your roll number');
        return;
    }
    
    if (!/^2024MBA\d{3}$/.test(rollNumber)) {
        showError('Invalid roll number format. Use: 2024MBAXXX');
        return;
    }
    
    try {
        showLoadingSpinner('Authenticating student...');
        hideError();
        
        // Find student in enrollment data
        currentStudent = enrollmentData.find(entry => entry.roll_number === rollNumber);
        
        if (!currentStudent) {
            showError('Roll number not found. Please check and try again.');
            hideLoadingSpinner();
            return;
        }
        
        // Get student info
        const studentInfo = studentsData.find(s => s.roll_number === rollNumber);
        
        console.log('✅ Student authenticated:', rollNumber);
        console.log('📚 Enrolled courses:', Object.keys(currentStudent.enrolled_courses).length);
        
        // Update UI
        hideLoadingSpinner();
        showScheduleInterface();
        updateUserProfile(studentInfo);
        generateDateSelector();
        loadPersonalSchedule();
        
    } catch (error) {
        console.error('❌ Authentication error:', error);
        showError('Authentication failed. Please try again.');
        hideLoadingSpinner();
    }
}

function updateUserProfile(studentInfo) {
    const profileSection = document.getElementById('user-profile');
    const logoutBtn = document.getElementById('logout-btn');
    
    if (studentInfo) {
        document.getElementById('profile-name').textContent = studentInfo.name;
        document.getElementById('profile-id').textContent = studentInfo.roll_number;
        
        const initials = studentInfo.name.split(' ')
            .map(word => word[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
        document.getElementById('profile-initials').textContent = initials || 'ST';
    }
    
    profileSection.style.display = 'flex';
    logoutBtn.style.display = 'flex';
}

function handleLogout() {
    currentStudent = null;
    
    document.getElementById('landing-section').style.display = 'block';
    document.getElementById('schedule-section').style.display = 'none';
    document.getElementById('user-profile').style.display = 'none';
    document.getElementById('logout-btn').style.display = 'none';
    
    document.getElementById('roll-number').value = '';
    hideError();
    
    console.log('👋 User logged out');
}

// ============================================================================
// NAVIGATION AND VIEW MANAGEMENT
// ============================================================================

function switchToView(viewName) {
    currentView = viewName;
    
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    document.getElementById(`nav-${viewName}`).classList.add('active');
    
    if (viewName === 'personal') {
        document.getElementById('personal-schedule').style.display = 'block';
        document.getElementById('group-schedule').style.display = 'none';
        document.getElementById('page-title').textContent = 'Personal Schedule';
        document.getElementById('page-subtitle').textContent = 'View your personalized timetable';
    } else if (viewName === 'group') {
        document.getElementById('personal-schedule').style.display = 'none';
        document.getElementById('group-schedule').style.display = 'block';
        document.getElementById('page-title').textContent = 'Find Free Slots';
        document.getElementById('page-subtitle').textContent = 'Discover common availability among students';
    }
    
    console.log(`🔄 Switched to ${viewName} view`);
}

function showScheduleInterface() {
    document.getElementById('landing-section').style.display = 'none';
    document.getElementById('schedule-section').style.display = 'block';
}

function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
    const sidebar = document.getElementById('sidebar');
    
    if (sidebarOpen) {
        sidebar.classList.add('open');
    } else {
        sidebar.classList.remove('open');
    }
}

// ============================================================================
// DATE NAVIGATION AND MANAGEMENT
// ============================================================================

function generateDateSelector() {
    const selector = document.getElementById('date-selector');
    selector.innerHTML = '';
    
    // Generate dates around the current selected date
    const baseDate = new Date(currentSelectedDate);
    
    for (let i = -3; i <= 3; i++) {
        const date = new Date(baseDate);
        date.setDate(baseDate.getDate() + i);
        
        const dateBtn = createDateButton(date);
        selector.appendChild(dateBtn);
    }
    
    updateCurrentDate(currentSelectedDate);
}

function createDateButton(date) {
    const dateBtn = document.createElement('button');
    dateBtn.className = 'date-btn';
    dateBtn.onclick = () => updateCurrentDate(date);
    
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    dateBtn.innerHTML = `
        <div class="date-day">${dayNames[date.getDay()]}</div>
        <div class="date-num">${date.getDate()}</div>
    `;
    
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
        dateBtn.classList.add('today');
    }
    
    return dateBtn;
}

function updateCurrentDate(date) {
    currentSelectedDate = new Date(date);
    
    document.querySelectorAll('.date-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const dateButtons = document.querySelectorAll('.date-btn');
    const targetDate = date.getDate();
    
    dateButtons.forEach(btn => {
        const btnDate = parseInt(btn.querySelector('.date-num').textContent);
        if (btnDate === targetDate) {
            btn.classList.add('active');
        }
    });
    
    updateDateDisplay(date);
    
    if (currentStudent) {
        loadPersonalSchedule();
    }
}

function updateDateDisplay(date) {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    
    const formattedDate = `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
    const dayName = dayNames[date.getDay()];
    
    document.getElementById('current-date').textContent = formattedDate;
    document.getElementById('current-day').textContent = dayName;
}

function navigateToPreviousDay() {
    const newDate = new Date(currentSelectedDate);
    newDate.setDate(newDate.getDate() - 1);
    updateCurrentDate(newDate);
    generateDateSelector();
}

function navigateToNextDay() {
    const newDate = new Date(currentSelectedDate);
    newDate.setDate(newDate.getDate() + 1);
    updateCurrentDate(newDate);
    generateDateSelector();
}

// ============================================================================
// SCHEDULE DISPLAY AND RENDERING
// ============================================================================

function loadPersonalSchedule() {
    if (!currentStudent) {
        console.warn('⚠️ No student logged in');
        return;
    }
    
    try {
        const dateStr = currentSelectedDate.toISOString().split('T')[0];
        console.log(`📅 Loading schedule for ${currentStudent.roll_number} on ${dateStr}`);
        
        const scheduleForDate = getStudentScheduleForDate(currentStudent.roll_number, dateStr);
        renderPersonalSchedule(scheduleForDate);
        
    } catch (error) {
        console.error('❌ Error loading personal schedule:', error);
        showNoClasses();
    }
}

function getStudentScheduleForDate(rollNumber, date) {
    const enrollment = enrollmentData.find(e => e.roll_number === rollNumber);
    if (!enrollment) return [];
    
    const enrolledCourses = enrollment.enrolled_courses;
    const studentSchedule = [];
    
    scheduleData.forEach(entry => {
        if (entry.date !== date) return;
        
        const relevantClasses = {};
        
        Object.entries(entry.classes).forEach(([timeSlot, classInfo]) => {
            let shouldInclude = false;
            
            if (classInfo.type === 'event') {
                // Only include events once - prefer the first section (Section A)
                shouldInclude = entry.section === 'Section A';
            } else {
                const courseCode = classInfo.subject;
                if (enrolledCourses[courseCode]) {
                    const studentSection = enrolledCourses[courseCode].section.toLowerCase().replace(/\s+/g, ' ').trim();
                    const scheduleSection = entry.section.toLowerCase().replace(/\s+/g, ' ').trim();
                    
                    // Improved section matching with exact patterns
                    if (studentSection === scheduleSection || 
                        (studentSection === 'single section' && scheduleSection === 'single section') ||
                        (studentSection === 'section a' && scheduleSection === 'section a') ||
                        (studentSection === 'section b' && scheduleSection === 'section b') ||
                        // Handle variations like "SECTION A" vs "Section A"
                        (studentSection.replace('section', '').trim() === scheduleSection.replace('section', '').trim() && 
                         (studentSection.includes('section') && scheduleSection.includes('section')))) {
                        shouldInclude = true;
                    }
                }
            }
            
            if (shouldInclude) {
                relevantClasses[timeSlot] = classInfo;
            }
        });
        
        if (Object.keys(relevantClasses).length > 0) {
            studentSchedule.push({
                date: entry.date,
                day: entry.day,
                section: entry.section,
                classes: relevantClasses
            });
        }
    });
    
    return studentSchedule;
}

function renderPersonalSchedule(scheduleData) {
    const container = document.getElementById('schedule-cards');
    const noClassesMsg = document.getElementById('no-classes');
    
    container.innerHTML = '';
    
    if (!scheduleData || scheduleData.length === 0) {
        showNoClasses();
        return;
    }
    
    noClassesMsg.style.display = 'none';
    
    const dayClasses = [];
    
    scheduleData.forEach(entry => {
        Object.entries(entry.classes).forEach(([timeSlot, classInfo]) => {
            dayClasses.push({
                timeSlot,
                ...classInfo
            });
        });
    });
    
    dayClasses.sort((a, b) => a.time_start.localeCompare(b.time_start));
    
    dayClasses.forEach(classInfo => {
        const card = createScheduleCard(classInfo);
        container.appendChild(card);
    });
    
    console.log(`📚 Rendered ${dayClasses.length} classes for the day`);
}

function createScheduleCard(classInfo) {
    const card = document.createElement('div');
    card.className = `schedule-card ${getSubjectColorClass(classInfo.subject)}`;
    
    const timeFormatted = formatTimeRange(classInfo.time_start, classInfo.time_end);
    const typeEmoji = getTypeEmoji(classInfo.type);
    
    card.innerHTML = `
        <div class="card-header">
            <div class="card-time">${timeFormatted}</div>
            <div class="card-duration">90 min</div>
        </div>
        <div class="card-subject">
            ${typeEmoji} ${classInfo.display}
        </div>
        <div class="card-location">
            <span class="location-icon">📍</span>
            <span>Room ${classInfo.classroom}</span>
        </div>
    `;
    
    return card;
}

function getSubjectColorClass(subject) {
    if (!subjectColorMap.has(subject)) {
        const colorIndex = subjectColorMap.size % subjectColors.length;
        subjectColorMap.set(subject, subjectColors[colorIndex]);
    }
    return subjectColorMap.get(subject);
}

function getTypeEmoji(type) {
    switch (type) {
        case 'lecture': return '📚';
        case 'exam': return '📝';
        case 'event': return '🎉';
        default: return '📋';
    }
}

function formatTimeRange(startTime, endTime) {
    const formatTime = (time) => {
        const [hours, minutes] = time.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
        return `${displayHour}:${minutes} ${ampm}`;
    };
    
    return `${formatTime(startTime)} - ${formatTime(endTime)}`;
}

function showNoClasses() {
    document.getElementById('schedule-cards').innerHTML = '';
    document.getElementById('no-classes').style.display = 'block';
}

// ============================================================================
// GROUP FREE SLOTS FUNCTIONALITY
// ============================================================================

function addStudentInput() {
    const studentsList = document.getElementById('students-list');
    const newRow = document.createElement('div');
    newRow.className = 'student-input-row';
    
    newRow.innerHTML = `
        <input type="text" class="student-input" placeholder="2024MBA001" maxlength="10">
        <button class="remove-student-btn" onclick="removeStudentInput(this)">×</button>
    `;
    
    studentsList.appendChild(newRow);
    
    const newInput = newRow.querySelector('.student-input');
    newInput.focus();
    
    newInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.toUpperCase();
    });
}

function removeStudentInput(button) {
    const row = button.parentElement;
    const studentsList = document.getElementById('students-list');
    
    if (studentsList.children.length > 1) {
        row.remove();
    } else {
        row.querySelector('.student-input').value = '';
    }
}

function clearGroupInputs() {
    const studentsList = document.getElementById('students-list');
    
    while (studentsList.children.length > 1) {
        studentsList.removeChild(studentsList.lastChild);
    }
    
    studentsList.querySelector('.student-input').value = '';
    document.getElementById('results-area').style.display = 'none';
    
    console.log('🧹 Cleared group inputs');
}

function analyzeGroupFreeSlots() {
    const rollNumbers = getGroupRollNumbers();
    const dateInput = document.getElementById('group-date-input').value;
    
    if (rollNumbers.length < 2) {
        alert('Please enter at least 2 student roll numbers');
        return;
    }
    
    if (!dateInput) {
        alert('Please select a date for analysis');
        return;
    }
    
    const invalidRollNumbers = rollNumbers.filter(roll => !/^2024MBA\d{3}$/.test(roll));
    if (invalidRollNumbers.length > 0) {
        alert(`Invalid roll number format: ${invalidRollNumbers.join(', ')}`);
        return;
    }
    
    try {
        console.log('🔍 Analyzing group free slots...', { rollNumbers, date: dateInput });
        
        const result = calculateGroupFreeSlots(rollNumbers, dateInput);
        displayGroupAnalysisResults(result);
        
    } catch (error) {
        console.error('❌ Error analyzing group free slots:', error);
        alert('Failed to analyze group free slots. Please try again.');
    }
}

function getGroupRollNumbers() {
    const inputs = document.querySelectorAll('.student-input');
    const rollNumbers = [];
    
    inputs.forEach(input => {
        const value = input.value.trim().toUpperCase();
        if (value) {
            rollNumbers.push(value);
        }
    });
    
    return [...new Set(rollNumbers)];
}

function calculateGroupFreeSlots(rollNumbers, date) {
    const timeSlots = [
        '08:00 AM- 09:30 AM',
        '10:00 AM - 11:30 AM', 
        '12:00 PM - 1:30 PM',
        '02:30 PM - 04:00PM',
        '4:30PM - 06:00PM',
        '6:30 PM - 8:00PM',
        '8:30PM - 10:00 PM'
    ];
    
    const studentSchedules = {};
    rollNumbers.forEach(rollNumber => {
        const schedule = getStudentScheduleForDate(rollNumber, date);
        
        // Merge all classes from all schedule entries for this date
        const allClasses = {};
        schedule.forEach(entry => {
            if (entry.date === date) {
                Object.assign(allClasses, entry.classes);
            }
        });
        
        studentSchedules[rollNumber] = allClasses;
    });
    
    const freeSlots = [];
    timeSlots.forEach(timeSlot => {
        const allFree = rollNumbers.every(rollNumber => 
            !studentSchedules[rollNumber][timeSlot]
        );
        
        if (allFree) {
            freeSlots.push(timeSlot);
        }
    });
    
    return {
        date: date,
        roll_numbers: rollNumbers,
        free_slots: freeSlots,
        individual_schedules: studentSchedules
    };
}

function displayGroupAnalysisResults(result) {
    const resultsArea = document.getElementById('results-area');
    const resultsDate = document.getElementById('results-date');
    const freeSlotsDisplay = document.getElementById('free-slots-display');
    const individualSchedules = document.getElementById('individual-schedules');
    
    const formattedDate = new Date(result.date).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    resultsDate.textContent = `Date: ${formattedDate}`;
    
    freeSlotsDisplay.innerHTML = '';
    
    if (result.free_slots.length === 0) {
        freeSlotsDisplay.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--light-void);">
                <div style="font-size: 2rem; margin-bottom: 1rem;">😔</div>
                <h3>No Common Free Slots</h3>
                <p>These students don't have any common free time on this date.</p>
            </div>
        `;
    } else {
        const freeSlotsTitle = document.createElement('h4');
        freeSlotsTitle.textContent = `Common Free Slots (${result.free_slots.length})`;
        freeSlotsTitle.style.cssText = 'color: var(--aether-white); margin-bottom: 1rem; font-weight: 600;';
        freeSlotsDisplay.appendChild(freeSlotsTitle);
        
        result.free_slots.forEach(slot => {
            const slotItem = document.createElement('div');
            slotItem.className = 'free-slot-item';
            
            const timeFormatted = formatTimeSlot(slot);
            slotItem.innerHTML = `
                <span>${timeFormatted}</span>
                <span>✅ All Free</span>
            `;
            
            freeSlotsDisplay.appendChild(slotItem);
        });
    }
    
    individualSchedules.innerHTML = '';
    
    const schedulesTitle = document.createElement('h4');
    schedulesTitle.textContent = 'Individual Schedules';
    schedulesTitle.style.cssText = 'color: var(--aether-white); margin-bottom: 1rem; font-weight: 600;';
    individualSchedules.appendChild(schedulesTitle);
    
    result.roll_numbers.forEach(rollNumber => {
        const studentSchedule = result.individual_schedules[rollNumber];
        const scheduleDiv = createIndividualScheduleDisplay(rollNumber, studentSchedule);
        individualSchedules.appendChild(scheduleDiv);
    });
    
    resultsArea.style.display = 'block';
    
    console.log('📊 Group analysis results displayed');
}

function createIndividualScheduleDisplay(rollNumber, schedule) {
    const container = document.createElement('div');
    container.className = 'individual-schedule';
    
    const studentName = getStudentName(rollNumber);
    
    const header = document.createElement('div');
    header.className = 'schedule-student-name';
    header.textContent = `${studentName} (${rollNumber})`;
    container.appendChild(header);
    
    const itemsContainer = document.createElement('div');
    itemsContainer.className = 'schedule-items';
    
    if (Object.keys(schedule).length === 0) {
        const noClasses = document.createElement('div');
        noClasses.style.cssText = 'color: var(--fog-gray); font-style: italic; padding: 1rem; text-align: center;';
        noClasses.textContent = 'No classes scheduled';
        itemsContainer.appendChild(noClasses);
    } else {
        // Define the correct chronological order of time slots
        const timeSlotOrder = [
            '08:00 AM- 09:30 AM',
            '10:00 AM - 11:30 AM', 
            '12:00 PM - 1:30 PM',
            '02:30 PM - 04:00PM',
            '4:30PM - 06:00PM',
            '6:30 PM - 8:00PM',
            '8:30PM - 10:00 PM'
        ];
        
        // Sort schedule entries by time slot order
        const sortedEntries = Object.entries(schedule).sort(([timeSlotA], [timeSlotB]) => {
            const indexA = timeSlotOrder.indexOf(timeSlotA);
            const indexB = timeSlotOrder.indexOf(timeSlotB);
            return indexA - indexB;
        });
        
        sortedEntries.forEach(([timeSlot, classInfo]) => {
            const item = document.createElement('div');
            item.className = 'schedule-item';
            
            const timeFormatted = formatTimeSlot(timeSlot);
            
            item.innerHTML = `
                <span class="schedule-item-time">${timeFormatted}</span>
                <span class="schedule-item-subject">${classInfo.display}</span>
            `;
            
            itemsContainer.appendChild(item);
        });
    }
    
    container.appendChild(itemsContainer);
    return container;
}

function getStudentName(rollNumber) {
    const student = studentsData.find(s => s.roll_number === rollNumber);
    return student ? student.name : `Student ${rollNumber.slice(-3)}`;
}

function formatTimeSlot(timeSlot) {
    const timeRanges = {
        '08:00 AM- 09:30 AM': '8:00 AM - 9:30 AM',
        '10:00 AM - 11:30 AM': '10:00 AM - 11:30 AM',
        '12:00 PM - 1:30 PM': '12:00 PM - 1:30 PM',
        '02:30 PM - 04:00PM': '2:30 PM - 4:00 PM',
        '4:30PM - 06:00PM': '4:30 PM - 6:00 PM',
        '6:30 PM - 8:00PM': '6:30 PM - 8:00 PM',
        '8:30PM - 10:00 PM': '8:30 PM - 10:00 PM'
    };
    
    return timeRanges[timeSlot] || timeSlot;
}

// ============================================================================
// SEARCH FUNCTIONALITY
// ============================================================================

function toggleSearch(show = null) {
    searchVisible = show !== null ? show : !searchVisible;
    
    const panel = document.getElementById('search-panel');
    const datePanel = document.getElementById('date-picker-panel');
    
    if (searchVisible) {
        panel.style.display = 'block';
        datePanel.style.display = 'none';
        datePickerVisible = false;
        
        setTimeout(() => {
            document.getElementById('search-input').focus();
        }, 100);
    } else {
        panel.style.display = 'none';
    }
}

function toggleDatePicker(show = null) {
    datePickerVisible = show !== null ? show : !datePickerVisible;
    
    const panel = document.getElementById('date-picker-panel');
    const searchPanel = document.getElementById('search-panel');
    
    if (datePickerVisible) {
        panel.style.display = 'block';
        searchPanel.style.display = 'none';
        searchVisible = false;
        
        const dateStr = currentSelectedDate.toISOString().split('T')[0];
        document.getElementById('date-picker-input').value = dateStr;
    } else {
        panel.style.display = 'none';
    }
}

function applyDatePicker() {
    const dateInput = document.getElementById('date-picker-input');
    const selectedDate = new Date(dateInput.value);
    
    if (selectedDate) {
        updateCurrentDate(selectedDate);
        generateDateSelector();
        toggleDatePicker(false);
        
        console.log(`📅 Date picker applied: ${selectedDate.toDateString()}`);
    }
}

function handleSearch() {
    const query = document.getElementById('search-input').value.trim().toLowerCase();
    const resultsContainer = document.getElementById('search-results');
    
    if (query.length < 2) {
        resultsContainer.innerHTML = '';
        return;
    }
    
    if (!currentStudent) {
        resultsContainer.innerHTML = '<div style="padding: 1rem; color: var(--light-void);">Please log in first</div>';
        return;
    }
    
    const enrolledCourses = Object.keys(currentStudent.enrolled_courses);
    const matchingResults = [];
    
    scheduleData.forEach(entry => {
        Object.entries(entry.classes).forEach(([timeSlot, classInfo]) => {
            if (enrolledCourses.includes(classInfo.subject)) {
                const subject = classInfo.subject.toLowerCase();
                const display = classInfo.display.toLowerCase();
                
                if (subject.includes(query) || display.includes(query)) {
                    matchingResults.push({
                        date: entry.date,
                        day: entry.day,
                        timeSlot,
                        classInfo
                    });
                }
            }
        });
    });
    
    displaySearchResults(matchingResults, query);
}

function displaySearchResults(results, query) {
    const resultsContainer = document.getElementById('search-results');
    
    if (results.length === 0) {
        resultsContainer.innerHTML = `
            <div style="padding: 1rem; color: var(--light-void); text-align: center;">
                No results found for "${query}"
            </div>
        `;
        return;
    }
    
    resultsContainer.innerHTML = '';
    
    const groupedResults = {};
    results.forEach(result => {
        if (!groupedResults[result.date]) {
            groupedResults[result.date] = [];
        }
        groupedResults[result.date].push(result);
    });
    
    Object.entries(groupedResults).forEach(([date, dateResults]) => {
        const dateGroup = document.createElement('div');
        dateGroup.style.cssText = 'margin-bottom: 1rem; padding: 1rem; background: rgba(109, 85, 255, 0.05); border-radius: var(--radius-md);';
        
        const dateHeader = document.createElement('div');
        dateHeader.style.cssText = 'font-weight: 600; color: var(--deep-void); margin-bottom: 0.5rem; cursor: pointer;';
        dateHeader.textContent = `${new Date(date).toLocaleDateString()} (${dateResults[0].day})`;
        dateHeader.onclick = () => {
            updateCurrentDate(new Date(date));
            generateDateSelector();
            toggleSearch(false);
        };
        
        dateGroup.appendChild(dateHeader);
        
        dateResults.forEach(result => {
            const resultItem = document.createElement('div');
            resultItem.style.cssText = 'padding: 0.5rem; margin: 0.25rem 0; background: rgba(249, 250, 255, 0.5); border-radius: var(--radius-sm); cursor: pointer; transition: all 0.3s ease;';
            
            const timeFormatted = formatTimeSlot(result.timeSlot);
            resultItem.innerHTML = `
                <div style="font-size: 0.9rem; color: var(--light-void);">${timeFormatted}</div>
                <div style="font-weight: 500; color: var(--deep-void);">${result.classInfo.display}</div>
            `;
            
            resultItem.onclick = () => {
                updateCurrentDate(new Date(result.date));
                generateDateSelector();
                toggleSearch(false);
            };
            
            resultItem.onmouseenter = () => {
                resultItem.style.background = 'rgba(109, 85, 255, 0.1)';
            };
            
            resultItem.onmouseleave = () => {
                resultItem.style.background = 'rgba(249, 250, 255, 0.5)';
            };
            
            dateGroup.appendChild(resultItem);
        });
        
        resultsContainer.appendChild(dateGroup);
    });
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function showLoadingSpinner(message = 'Loading...') {
    const spinner = document.getElementById('loading-spinner');
    const text = spinner.querySelector('.loading-text');
    
    text.textContent = message;
    spinner.style.display = 'flex';
}

function hideLoadingSpinner() {
    document.getElementById('loading-spinner').style.display = 'none';
}

function showError(message) {
    const errorDiv = document.getElementById('error-message');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
}

function hideError() {
    document.getElementById('error-message').style.display = 'none';
}

function showLoadingState(message) {
    console.log(`🔄 ${message}`);
}

async function refreshData() {
    console.log('🔄 Refreshing application data...');
    await loadApplicationData();
    
    if (currentStudent) {
        loadPersonalSchedule();
    }
    
    console.log('✅ Data refreshed successfully');
}

// Make removeStudentInput global
window.removeStudentInput = removeStudentInput;