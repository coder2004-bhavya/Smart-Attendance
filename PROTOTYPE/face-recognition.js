// Face Recognition Attendance System JavaScript

// Global variables
let video = null;
let canvas = null;
let isModelLoaded = false;
let isRecognitionActive = false;
let faceMatcher = null;
let knownFaces = [];
let currentStream = null;

// Student database (in production, this would come from backend)
const studentDatabase = {
    '001': { name: 'Aarav Kumar', roll: '001', class: '5A', descriptors: [] },
    '002': { name: 'Priya Sharma', roll: '002', class: '5A', descriptors: [] },
    '003': { name: 'Rohit Singh', roll: '003', class: '5A', descriptors: [] },
    '004': { name: 'Anita Devi', roll: '004', class: '5A', descriptors: [] },
    '005': { name: 'Deepak Yadav', roll: '005', class: '5A', descriptors: [] }
};

// Attendance tracking
let attendanceData = {
    date: new Date().toISOString().split('T')[0],
    class: '5A',
    records: {}
};

// Initialize the application
document.addEventListener('DOMContentLoaded', async function() {
    await initializeApp();
});

async function initializeApp() {
    try {
        // Initialize DOM elements
        video = document.getElementById('videoElement');
        canvas = document.getElementById('canvasElement');
        
        // Set current date and time
        updateDateTime();
        setInterval(updateDateTime, 1000);
        
        // Load face recognition models
        await loadFaceRecognitionModels();
        
        // Initialize event listeners
        initializeEventListeners();
        
        // Check camera permissions
        await checkCameraPermissions();
        
        console.log('Face Recognition System initialized successfully');
        
    } catch (error) {
        console.error('Failed to initialize app:', error);
        showError('Failed to initialize face recognition system');
    }
}

// Load face-api.js models
async function loadFaceRecognitionModels() {
    try {
        showLoading('Loading face recognition models...');
        
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights';
        
        // Load required models
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
            faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);
        
        isModelLoaded = true;
        hideLoading();
        updateRecognitionStatus('Models loaded successfully', 'success');
        
        // Load known faces from database
        await loadKnownFaces();
        
    } catch (error) {
        console.error('Failed to load models:', error);
        hideLoading();
        showError('Failed to load face recognition models. Please refresh the page.');
        updateRecognitionStatus('Model loading failed', 'error');
    }
}

// Load known faces from student database
async function loadKnownFaces() {
    try {
        // In a real application, you would load face descriptors from backend
        // For demo purposes, we'll use placeholder data
        knownFaces = [];
        
        // Create face matcher with known faces
        if (knownFaces.length > 0) {
            faceMatcher = new faceapi.FaceMatcher(knownFaces, 0.6);
        }
        
        console.log(`Loaded ${knownFaces.length} known faces`);
        
    } catch (error) {
        console.error('Failed to load known faces:', error);
    }
}

// Initialize event listeners
function initializeEventListeners() {
    // Camera control buttons
    document.getElementById('startCamera').addEventListener('click', startCamera);
    document.getElementById('pauseCamera').addEventListener('click', pauseCamera);
    document.getElementById('stopCamera').addEventListener('click', stopCamera);
    
    // Student card clicks
    document.querySelectorAll('.student-card').forEach(card => {
        card.addEventListener('click', function() {
            const studentId = this.dataset.studentId;
            toggleStudentSelection(studentId);
        });
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if (e.code === 'Space' && e.ctrlKey) {
            e.preventDefault();
            captureImage();
        }
        if (e.code === 'KeyR' && e.ctrlKey) {
            e.preventDefault();
            recognizeFace();
        }
    });
}

// Camera functions
async function startCamera() {
    try {
        showLoading('Starting camera...');
        
        const constraints = {
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: 'user'
            }
        };
        
        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = currentStream;
        
        video.addEventListener('loadedmetadata', () => {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            hideLoading();
            document.getElementById('cameraStatus').style.display = 'none';
            updateRecognitionStatus('Camera active - Ready for recognition', 'success');
            
            // Start continuous face detection
            startFaceDetection();
        });
        
        // Update button states
        document.getElementById('startCamera').disabled = true;
        document.getElementById('pauseCamera').disabled = false;
        document.getElementById('stopCamera').disabled = false;
        
    } catch (error) {
        console.error('Camera error:', error);
        hideLoading();
        showError('Unable to access camera. Please check permissions.');
        document.getElementById('cameraStatus').style.display = 'block';
    }
}

function pauseCamera() {
    if (currentStream) {
        const tracks = currentStream.getVideoTracks();
        tracks.forEach(track => track.enabled = !track.enabled);
        
        const isPaused = !tracks[0].enabled;
        document.getElementById('pauseCamera').innerHTML = isPaused 
            ? '<i class="fas fa-play"></i> Resume' 
            : '<i class="fas fa-pause"></i> Pause';
            
        updateRecognitionStatus(isPaused ? 'Camera paused' : 'Camera resumed', 'warning');
    }
}

function stopCamera() {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
        video.srcObject = null;
        
        // Reset button states
        document.getElementById('startCamera').disabled = false;
        document.getElementById('pauseCamera').disabled = true;
        document.getElementById('stopCamera').disabled = true;
        document.getElementById('pauseCamera').innerHTML = '<i class="fas fa-pause"></i> Pause';
        
        // Show camera status
        document.getElementById('cameraStatus').style.display = 'block';
        updateRecognitionStatus('Camera stopped', 'secondary');
        
        // Stop face detection
        isRecognitionActive = false;
        
        // Clear face overlays
        clearFaceOverlays();
    }
}

// Face detection and recognition
async function startFaceDetection() {
    if (!isModelLoaded) return;
    
    isRecognitionActive = true;
    
    const detectFaces = async () => {
        if (!isRecognitionActive || video.paused || video.ended) return;
        
        try {
            const detections = await faceapi
                .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
                .withFaceLandmarks()
                .withFaceDescriptors();
            
            // Clear previous overlays
            clearFaceOverlays();
            
            if (detections.length > 0) {
                updateRecognitionStatus(`${detections.length} face(s) detected`, 'info');
                
                // Draw face boxes
                detections.forEach((detection, index) => {
                    drawFaceBox(detection.detection.box, `Face ${index + 1}`);
                });
                
                // Auto-recognize if only one face is detected
                if (detections.length === 1) {
                    await performFaceRecognition(detections[0]);
                }
            } else {
                updateRecognitionStatus('No faces detected', 'warning');
            }
            
        } catch (error) {
            console.error('Face detection error:', error);
        }
        
        // Continue detection
        setTimeout(detectFaces, 100);
    };
    
    detectFaces();
}

async function performFaceRecognition(detection) {
    if (!faceMatcher || knownFaces.length === 0) {
        // For demo purposes, simulate recognition
        simulateRecognition();
        return;
    }
    
    try {
        const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
        
        if (bestMatch.distance < 0.6) {
            const studentId = bestMatch.label;
            const student = studentDatabase[studentId];
            
            if (student) {
                displayRecognitionResult(student, (1 - bestMatch.distance) * 100);
                markStudentPresent(studentId);
            }
        } else {
            updateRecognitionStatus('Face not recognized', 'warning');
            setTimeout(() => {
                updateRecognitionStatus('Searching for faces...', 'info');
            }, 2000);
        }
        
    } catch (error) {
        console.error('Recognition error:', error);
    }
}

// Simulate recognition for demo (since we don't have trained models)
function simulateRecognition() {
    const students = Object.keys(studentDatabase);
    const randomStudent = students[Math.floor(Math.random() * students.length)];
    const student = studentDatabase[randomStudent];
    const confidence = 85 + Math.random() * 10; // 85-95% confidence
    
    displayRecognitionResult(student, confidence);
    markStudentPresent(randomStudent);
}

function displayRecognitionResult(student, confidence) {
    document.getElementById('recognizedName').textContent = student.name;
    document.getElementById('recognizedRoll').textContent = student.roll;
    document.getElementById('confidence').textContent = `${confidence.toFixed(1)}%`;
    
    const resultDiv = document.getElementById('recognitionResults');
    resultDiv.style.display = 'block';
    resultDiv.classList.add('success-animation');
    
    setTimeout(() => {
        resultDiv.classList.remove('success-animation');
    }, 600);
    
    // Hide result after 5 seconds
    setTimeout(() => {
        resultDiv.style.display = 'none';
    }, 5000);
    
    updateRecognitionStatus(`Recognized: ${student.name}`, 'success');
}

function markStudentPresent(studentId) {
    const currentTime = new Date();
    const timeString = currentTime.toLocaleTimeString('en-US', { 
        hour12: true, 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    // Update attendance data
    attendanceData.records[studentId] = {
        status: 'present',
        time: timeString,
        method: 'face_recognition'
    };
    
    // Update UI
    const studentCard = document.querySelector(`[data-student-id="${studentId}"]`);
    if (studentCard) {
        const badge = studentCard.querySelector('.badge');
        badge.textContent = 'Present';
        badge.className = 'badge bg-success';
        
        // Add time if not already present
        let timeElement = studentCard.querySelector('.attendance-time');
        if (!timeElement) {
            const timeDiv = document.createElement('div');
            timeDiv.className = 'text-muted small mt-1';
            timeDiv.innerHTML = `<i class="fas fa-clock me-1"></i><span class="attendance-time">${timeString}</span>`;
            studentCard.appendChild(timeDiv);
        } else {
            timeElement.textContent = timeString;
        }
        
        // Add visual feedback
        studentCard.classList.add('success-animation');
        setTimeout(() => {
            studentCard.classList.remove('success-animation');
        }, 600);
    }
    
    // Update counters
    updateAttendanceCounters();
    
    // Send parent notification (simulate)
    sendParentNotification(studentId, 'arrival');
}

// Capture image
async function captureImage() {
    if (!video || video.paused) {
        showError('Camera is not active');
        return;
    }
    
    try {
        const context = canvas.getContext('2d');
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to blob and create download link
        canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `attendance_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.jpg`;
            link.click();
            URL.revokeObjectURL(url);
        }, 'image/jpeg', 0.9);
        
        showSuccess('Image captured successfully');
        
    } catch (error) {
        console.error('Capture error:', error);
        showError('Failed to capture image');
    }
}

// Manual face recognition trigger
async function recognizeFace() {
    if (!isModelLoaded) {
        showError('Face recognition models not loaded');
        return;
    }
    
    if (!video || video.paused) {
        showError('Camera is not active');
        return;
    }
    
    try {
        showLoading('Recognizing face...');
        
        const detections = await faceapi
            .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptors();
        
        hideLoading();
        
        if (detections.length === 0) {
            showError('No faces detected in the frame');
            return;
        }
        
        if (detections.length > 1) {
            showError('Multiple faces detected. Please ensure only one person is in frame.');
            return;
        }
        
        await performFaceRecognition(detections[0]);
        
    } catch (error) {
        console.error('Recognition error:', error);
        hideLoading();
        showError('Face recognition failed');
    }
}

// UI Helper functions
function drawFaceBox(box, label) {
    const overlay = document.createElement('div');
    overlay.className = 'face-overlay';
    overlay.style.left = `${box.x}px`;
    overlay.style.top = `${box.y}px`;
    overlay.style.width = `${box.width}px`;
    overlay.style.height = `${box.height}px`;
    
    const labelDiv = document.createElement('div');
    labelDiv.style.position = 'absolute';
    labelDiv.style.top = '-25px';
    labelDiv.style.left = '0';
    labelDiv.style.background = 'rgba(0, 255, 0, 0.8)';
    labelDiv.style.color = 'white';
    labelDiv.style.padding = '2px 6px';
    labelDiv.style.fontSize = '12px';
    labelDiv.style.borderRadius = '3px';
    labelDiv.textContent = label;
    
    overlay.appendChild(labelDiv);
    document.querySelector('.camera-container').appendChild(overlay);
}

function clearFaceOverlays() {
    const overlays = document.querySelectorAll('.face-overlay');
    overlays.forEach(overlay => overlay.remove());
}

function updateRecognitionStatus(message, type = 'info') {
    const statusElement = document.getElementById('recognitionStatus');
    statusElement.textContent = message;
    
    const iconClass = {
        'success': 'fas fa-check-circle',
        'error': 'fas fa-exclamation-triangle',
        'warning': 'fas fa-exclamation-circle',
        'info': 'fas fa-search',
        'secondary': 'fas fa-video-slash'
    };
    
    statusElement.innerHTML = `<i class="${iconClass[type] || iconClass.info} me-1"></i>${message}`;
}

function updateAttendanceCounters() {
    const present = Object.values(attendanceData.records).filter(r => r.status === 'present').length;
    const total = Object.keys(studentDatabase).length;
    const absent = total - present;
    
    document.getElementById('presentCount').textContent = present;
    document.getElementById('absentCount').textContent = absent;
    document.getElementById('totalCount').textContent = total;
}

function updateDateTime() {
    const now = new Date();
    const dateOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    const timeOptions = { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: true 
    };
    
    document.getElementById('currentDate').textContent = now.toLocaleDateString('en-US', dateOptions);
    document.getElementById('currentTime').textContent = now.toLocaleTimeString('en-US', timeOptions);
}

function toggleStudentSelection(studentId) {
    const card = document.querySelector(`[data-student-id="${studentId}"]`);
    card.classList.toggle('selected');
}

// Attendance management functions
function saveAttendance() {
    showLoading('Saving attendance...');
    
    // Simulate API call
    setTimeout(() => {
        hideLoading();
        showSuccess('Attendance saved successfully');
        console.log('Attendance data:', attendanceData);
    }, 1500);
}

function exportData() {
    try {
        const dataStr = JSON.stringify(attendanceData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `attendance_${attendanceData.date}_${attendanceData.class}.json`;
        link.click();
        
        showSuccess('Attendance data exported');
        
    } catch (error) {
        console.error('Export error:', error);
        showError('Failed to export data');
    }
}

// Parent notification simulation
function sendParentNotification(studentId, type) {
    const student = studentDatabase[studentId];
    if (!student) return;
    
    const messages = {
        'arrival': `${student.name} has arrived at school at ${new Date().toLocaleTimeString()}`,
        'departure': `${student.name} has left school at ${new Date().toLocaleTimeString()}`
    };
    
    console.log(`SMS to parent: ${messages[type]}`);
    
    // In production, this would call SMS API
    // sendSMS(parentPhone, messages[type]);
}

// Camera permission check
async function checkCameraPermissions() {
    try {
        const permissions = await navigator.permissions.query({ name: 'camera' });
        console.log('Camera permission:', permissions.state);
        
        if (permissions.state === 'denied') {
            showError('Camera permission denied. Please enable camera access.');
        }
    } catch (error) {
        console.log('Permission API not supported');
    }
}

// Utility functions
function showLoading(message = 'Loading...') {
    const overlay = document.getElementById('loadingOverlay');
    overlay.querySelector('p').textContent = message;
    overlay.style.display = 'block';
}

function hideLoading() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

function showSuccess(message) {
    showAlert(message, 'success');
}

function showError(message) {
    showAlert(message, 'danger');
}

function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '10000';
    alertDiv.style.maxWidth = '400px';
    
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 5000);
}

// Student registration functions (for the modal)
function captureForRegistration() {
    // Implementation for capturing face samples for new student registration
    showAlert('Face capture for registration - Feature coming soon!', 'info');
}

function registerStudent() {
    const name = document.getElementById('studentName').value;
    const roll = document.getElementById('studentRoll').value;
    const studentClass = document.getElementById('studentClass').value;
    
    if (!name || !roll) {
        showError('Please fill in all required fields');
        return;
    }
    
    // In production, this would save to backend with face descriptors
    showSuccess(`Student ${name} registered successfully`);
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('registerStudentModal'));
    modal.hide();
}

// Export functions for external access
window.startCamera = startCamera;
window.pauseCamera = pauseCamera;
window.stopCamera = stopCamera;
window.captureImage = captureImage;
window.recognizeFace = recognizeFace;
window.saveAttendance = saveAttendance;
window.exportData = exportData;
window.captureForRegistration = captureForRegistration;
window.registerStudent = registerStudent;