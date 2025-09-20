// JavaScript for Rural School Attendance System

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Show dashboard by default
    showSection('dashboard');
    
    // Initialize event listeners
    initializeNavigation();
    initializeAttendanceSystem();
    initializeStudentManagement();
    initializeReports();
    initializeModals();
    
    // Set current date
    setCurrentDate();
    
    console.log('Rural School Attendance System initialized successfully');
}

// Navigation functionality
function initializeNavigation() {
    // Sidebar navigation
    const sidebarLinks = document.querySelectorAll('.sidebar .nav-link');
    sidebarLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetSection = this.getAttribute('href').substring(1);
            showSection(targetSection);
            
            // Update active states
            sidebarLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // Top navbar navigation
    const navbarLinks = document.querySelectorAll('.navbar-nav .nav-link');
    navbarLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetSection = this.getAttribute('href').substring(1);
            showSection(targetSection);
            
            // Update active states
            navbarLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// Show specific section
function showSection(sectionId) {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });
    
    // Show target section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Update page title
    updatePageTitle(sectionId);
}

function updatePageTitle(sectionId) {
    const titles = {
        'dashboard': 'Dashboard - Rural School Attendance',
        'attendance': 'Take Attendance - Rural School Attendance',
        'students': 'Manage Students - Rural School Attendance',
        'reports': 'Reports - Rural School Attendance',
        'settings': 'Settings - Rural School Attendance'
    };
    
    document.title = titles[sectionId] || 'Rural School Attendance System';
}

// Attendance System functionality
function initializeAttendanceSystem() {
    // Class selection change handler
    const classSelect = document.getElementById('classSelect');
    if (classSelect) {
        classSelect.addEventListener('change', function() {
            loadStudentsForClass(this.value);
        });
    }
    
    // Bulk actions
    const markAllPresentBtn = document.querySelector('.btn-success[type="button"]');
    if (markAllPresentBtn) {
        markAllPresentBtn.addEventListener('click', markAllPresent);
    }
    
    const markAllAbsentBtn = document.querySelector('.btn-danger[type="button"]');
    if (markAllAbsentBtn) {
        markAllAbsentBtn.addEventListener('click', markAllAbsent);
    }
    
    const resetBtn = document.querySelector('.btn-secondary[type="button"]');
    if (resetBtn) {
        resetBtn.addEventListener('click', resetAttendance);
    }
    
    // Save attendance
    const saveBtn = document.querySelector('.btn-success[type="button"]');
    if (saveBtn) {
        saveBtn.addEventListener('click', saveAttendance);
    }
}

function loadStudentsForClass(classValue) {
    if (!classValue) return;
    
    // Show loading state
    showLoading('Loading students...');
    
    // Simulate API call
    setTimeout(() => {
        console.log(`Loading students for class: ${classValue}`);
        hideLoading();
        updateAttendanceSummary();
    }, 1000);
}

function markAllPresent() {
    const presentRadios = document.querySelectorAll('input[id^="present"]');
    presentRadios.forEach(radio => {
        radio.checked = true;
        updateStudentStatus(radio);
    });
    updateAttendanceSummary();
}

function markAllAbsent() {
    const absentRadios = document.querySelectorAll('input[id^="absent"]');
    absentRadios.forEach(radio => {
        radio.checked = true;
        updateStudentStatus(radio);
    });
    updateAttendanceSummary();
}

function resetAttendance() {
    const allRadios = document.querySelectorAll('input[type="radio"]');
    allRadios.forEach(radio => {
        radio.checked = false;
    });
    
    // Reset status badges
    const statusBadges = document.querySelectorAll('.badge');
    statusBadges.forEach(badge => {
        badge.textContent = 'Not Marked';
        badge.className = 'badge bg-secondary';
    });
    
    updateAttendanceSummary();
}

function updateStudentStatus(radio) {
    const row = radio.closest('tr');
    const statusBadge = row.querySelector('.badge');
    
    if (radio.id.includes('present')) {
        statusBadge.textContent = 'Present';
        statusBadge.className = 'badge bg-success';
    } else if (radio.id.includes('absent')) {
        statusBadge.textContent = 'Absent';
        statusBadge.className = 'badge bg-danger';
    } else if (radio.id.includes('late')) {
        statusBadge.textContent = 'Late';
        statusBadge.className = 'badge bg-warning';
    }
}

function updateAttendanceSummary() {
    const presentCount = document.querySelectorAll('input[id^="present"]:checked').length;
    const absentCount = document.querySelectorAll('input[id^="absent"]:checked').length;
    const lateCount = document.querySelectorAll('input[id^="late"]:checked').length;
    const totalCount = document.querySelectorAll('input[id^="present"]').length;
    
    // Update summary cards
    const summaryCards = document.querySelectorAll('.card-body .row.text-center');
    if (summaryCards.length > 0) {
        const summaryRow = summaryCards[summaryCards.length - 1];
        const counts = summaryRow.querySelectorAll('h4');
        if (counts.length >= 4) {
            counts[0].textContent = presentCount;
            counts[1].textContent = absentCount;
            counts[2].textContent = lateCount;
            counts[3].textContent = totalCount;
        }
    }
}

function saveAttendance() {
    showLoading('Saving attendance...');
    
    // Collect attendance data
    const attendanceData = collectAttendanceData();
    
    // Simulate API call
    setTimeout(() => {
        console.log('Attendance saved:', attendanceData);
        hideLoading();
        showAlert('Attendance saved successfully!', 'success');
    }, 1500);
}

function collectAttendanceData() {
    const data = [];
    const rows = document.querySelectorAll('tbody tr');
    
    rows.forEach(row => {
        const rollNo = row.cells[0].textContent;
        const studentName = row.cells[1].textContent;
        const checkedRadio = row.querySelector('input[type="radio"]:checked');
        
        if (checkedRadio) {
            let status = 'not_marked';
            if (checkedRadio.id.includes('present')) status = 'present';
            else if (checkedRadio.id.includes('absent')) status = 'absent';
            else if (checkedRadio.id.includes('late')) status = 'late';
            
            data.push({
                rollNo,
                studentName,
                status,
                date: document.getElementById('dateInput').value
            });
        }
    });
    
    return data;
}

// Student Management functionality
function initializeStudentManagement() {
    // Search functionality
    const searchInput = document.querySelector('input[placeholder="Search students..."]');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            filterStudents(this.value);
        });
    }
    
    // Filter functionality
    const classFilter = document.querySelector('select');
    const statusFilter = document.querySelectorAll('select')[1];
    
    if (classFilter) {
        classFilter.addEventListener('change', function() {
            filterStudentsByClass(this.value);
        });
    }
    
    if (statusFilter) {
        statusFilter.addEventListener('change', function() {
            filterStudentsByStatus(this.value);
        });
    }
    
    // Action buttons
    initializeStudentActions();
}

function filterStudents(searchTerm) {
    const rows = document.querySelectorAll('#students tbody tr');
    
    rows.forEach(row => {
        const studentName = row.cells[1].textContent.toLowerCase();
        const rollNo = row.cells[0].textContent.toLowerCase();
        const fatherName = row.cells[3].textContent.toLowerCase();
        
        const matches = studentName.includes(searchTerm.toLowerCase()) ||
                       rollNo.includes(searchTerm.toLowerCase()) ||
                       fatherName.includes(searchTerm.toLowerCase());
        
        row.style.display = matches ? '' : 'none';
    });
}

function filterStudentsByClass(classValue) {
    if (classValue === 'All Classes') return showAllStudents();
    
    const rows = document.querySelectorAll('#students tbody tr');
    rows.forEach(row => {
        const studentClass = row.cells[2].textContent;
        row.style.display = studentClass === classValue ? '' : 'none';
    });
}

function filterStudentsByStatus(statusValue) {
    if (statusValue === 'All Status') return showAllStudents();
    
    const rows = document.querySelectorAll('#students tbody tr');
    rows.forEach(row => {
        const status = row.cells[5].textContent.toLowerCase();
        row.style.display = status.includes(statusValue.toLowerCase()) ? '' : 'none';
    });
}

function showAllStudents() {
    const rows = document.querySelectorAll('#students tbody tr');
    rows.forEach(row => {
        row.style.display = '';
    });
}

function initializeStudentActions() {
    // Edit buttons
    const editButtons = document.querySelectorAll('.btn-outline-primary');
    editButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const row = this.closest('tr');
            editStudent(row);
        });
    });
    
    // View buttons
    const viewButtons = document.querySelectorAll('.btn-outline-info');
    viewButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const row = this.closest('tr');
            viewStudent(row);
        });
    });
    
    // Delete buttons
    const deleteButtons = document.querySelectorAll('.btn-outline-danger');
    deleteButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const row = this.closest('tr');
            deleteStudent(row);
        });
    });
}

function editStudent(row) {
    const studentData = extractStudentData(row);
    console.log('Editing student:', studentData);
    // Open edit modal with pre-filled data
    showAlert('Edit functionality would open here', 'info');
}

function viewStudent(row) {
    const studentData = extractStudentData(row);
    console.log('Viewing student:', studentData);
    // Open view modal with student details
    showAlert('View functionality would open here', 'info');
}

function deleteStudent(row) {
    const studentName = row.cells[1].textContent;
    
    if (confirm(`Are you sure you want to delete ${studentName}?`)) {
        showLoading('Deleting student...');
        
        setTimeout(() => {
            row.remove();
            hideLoading();
            showAlert('Student deleted successfully!', 'success');
        }, 1000);
    }
}

function extractStudentData(row) {
    return {
        rollNo: row.cells[0].textContent,
        name: row.cells[1].textContent,
        class: row.cells[2].textContent,
        fatherName: row.cells[3].textContent,
        contact: row.cells[4].textContent,
        status: row.cells[5].textContent
    };
}

// Reports functionality
function initializeReports() {
    // Report generation buttons
    const reportButtons = document.querySelectorAll('#reports .btn-primary, #reports .btn-success, #reports .btn-warning');
    reportButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const reportType = this.textContent.trim();
            generateReport(reportType);
        });
    });
    
    // Export buttons
    const exportButtons = document.querySelectorAll('.btn-outline-secondary');
    exportButtons.forEach(btn => {
        if (btn.textContent.includes('Export')) {
            btn.addEventListener('click', function() {
                const exportType = this.textContent.includes('PDF') ? 'pdf' : 'excel';
                exportReport(exportType);
            });
        }
    });
}

function generateReport(reportType) {
    showLoading(`Generating ${reportType}...`);
    
    setTimeout(() => {
        console.log(`Generated ${reportType}`);
        hideLoading();
        showAlert(`${reportType} generated successfully!`, 'success');
    }, 2000);
}

function exportReport(type) {
    showLoading(`Exporting to ${type.toUpperCase()}...`);
    
    setTimeout(() => {
        console.log(`Exported to ${type}`);
        hideLoading();
        showAlert(`Report exported to ${type.toUpperCase()} successfully!`, 'success');
    }, 1500);
}

// Modal functionality
function initializeModals() {
    // Add student form submission
    const addStudentModal = document.getElementById('addStudentModal');
    if (addStudentModal) {
        const saveButton = addStudentModal.querySelector('.btn-primary');
        saveButton.addEventListener('click', function() {
            saveNewStudent();
        });
        
        // Form validation
        const form = addStudentModal.querySelector('form');
        const requiredFields = form.querySelectorAll('[required]');
        
        requiredFields.forEach(field => {
            field.addEventListener('blur', function() {
                validateField(this);
            });
        });
    }
}

function saveNewStudent() {
    const form = document.querySelector('#addStudentModal form');
    const formData = new FormData(form);
    
    // Validate required fields
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
        if (!validateField(field)) {
            isValid = false;
        }
    });
    
    if (!isValid) {
        showAlert('Please fill in all required fields', 'error');
        return;
    }
    
    showLoading('Adding student...');
    
    // Simulate API call
    setTimeout(() => {
        console.log('New student added:', Object.fromEntries(formData));
        hideLoading();
        showAlert('Student added successfully!', 'success');
        
        // Close modal and reset form
        const modal = bootstrap.Modal.getInstance(document.getElementById('addStudentModal'));
        modal.hide();
        form.reset();
    }, 1500);
}

function validateField(field) {
    const value = field.value.trim();
    
    // Remove existing error states
    field.classList.remove('is-invalid');
    
    if (field.hasAttribute('required') && !value) {
        field.classList.add('is-invalid');
        return false;
    }
    
    // Specific validations
    if (field.type === 'tel' && value) {
        const phoneRegex = /^[0-9]{10}$/;
        if (!phoneRegex.test(value)) {
            field.classList.add('is-invalid');
            return false;
        }
    }
    
    field.classList.add('is-valid');
    return true;
}

// Utility functions
function setCurrentDate() {
    const dateInput = document.getElementById('dateInput');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }
}

function showLoading(message = 'Loading...') {
    // Create loading overlay
    const loadingOverlay = document.createElement('div');
    loadingOverlay.id = 'loadingOverlay';
    loadingOverlay.className = 'position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center';
    loadingOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
    loadingOverlay.style.zIndex = '9999';
    
    loadingOverlay.innerHTML = `
        <div class="bg-white p-4 rounded shadow text-center">
            <div class="spinner-border text-primary mb-3" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mb-0">${message}</p>
        </div>
    `;
    
    document.body.appendChild(loadingOverlay);
}

function hideLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.remove();
    }
}

function showAlert(message, type = 'info') {
    // Create alert
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show position-fixed`;
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '10000';
    alertDiv.style.minWidth = '300px';
    
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 5000);
}

// Additional event listeners for radio buttons
document.addEventListener('change', function(e) {
    if (e.target.type === 'radio' && e.target.name.startsWith('student')) {
        updateStudentStatus(e.target);
        updateAttendanceSummary();
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + S to save attendance
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        const currentSection = document.querySelector('.content-section.active');
        if (currentSection && currentSection.id === 'attendance') {
            saveAttendance();
        }
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        const openModals = document.querySelectorAll('.modal.show');
        openModals.forEach(modal => {
            const modalInstance = bootstrap.Modal.getInstance(modal);
            if (modalInstance) {
                modalInstance.hide();
            }
        });
    }
});

// Export functions for external use
window.showSection = showSection;
window.markAllPresent = markAllPresent;
window.markAllAbsent = markAllAbsent;
window.resetAttendance = resetAttendance;
window.saveAttendance = saveAttendance;