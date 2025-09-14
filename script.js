// Global state
const state = {
    algorithm: 'fcfs',
    quantum: 2,
    processes: [
        { id: 'P1', arrivalTime: 0, burstTime: 4, priority: 2, color: '#3949ab' },
        { id: 'P2', arrivalTime: 1, burstTime: 2, priority: 1, color: '#ff5722' },
        { id: 'P3', arrivalTime: 2, burstTime: 3, priority: 3, color: '#00897b' }
    ],
    simulationState: 'idle', // 'idle', 'running', 'paused', 'completed'
    currentTime: 0,
    currentProcess: null,
    ganttChart: [],
    readyQueue: [],
    processStats: [],
    simulationInterval: null,
    blockSize: 20 // pixels per time unit
};

// Algorithm descriptions
const algorithmDescriptions = {
    'fcfs': '<span style="font-weight: 500; color: var(--primary-color);">First Come First Served:</span> Processes are executed in the order they arrive, without preemption.',
    'sjf': '<span style="font-weight: 500; color: var(--primary-color);">Shortest Job First:</span> Processes with the shortest burst time are executed first, minimizing average waiting time.',
    'roundrobin': '<span style="font-weight: 500; color: var(--primary-color);">Round Robin:</span> Each process gets a small unit of CPU time (quantum), and then is preempted if still running.',
    'priority': '<span style="font-weight: 500; color: var(--primary-color);">Priority Scheduling:</span> Processes are executed based on priority. Higher priority processes are executed first.'
};

// Process colors
const processColors = [
    '#3949ab', // primary
    '#ff5722', // accent
    '#00897b', // secondary
    '#e91e63', // pink
    '#9c27b0', // purple
    '#673ab7', // deep purple
    '#2196f3', // blue
    '#03a9f4', // light blue
    '#00bcd4', // cyan
    '#009688', // teal
    '#4caf50', // green
    '#8bc34a', // light green
    '#cddc39', // lime
    '#ffc107', // amber
    '#ff9800', // orange
    '#795548', // brown
];

// Helper function to get process color
function getProcessColor(index) {
    return processColors[index % processColors.length];
}

// DOM Elements
const algorithmSelect = document.getElementById('algorithm');
const algorithmDescriptionEl = document.getElementById('algorithmDescription');
const quantumControl = document.getElementById('quantumControl');
const quantumInput = document.getElementById('quantum');
const manualInputButton = document.getElementById('manualInputButton');
const fileInputButton = document.getElementById('fileInputButton');
const manualInputSection = document.getElementById('manualInputSection');
const fileInputSection = document.getElementById('fileInputSection');
const addProcessButton = document.getElementById('addProcessButton');
const processRows = document.getElementById('processRows');
const fileInput = document.getElementById('fileInput');
const dropZone = document.getElementById('dropZone');
const browseButton = document.getElementById('browseButton');
const fileError = document.getElementById('fileError');
const startButton = document.getElementById('startButton');
const pauseButton = document.getElementById('pauseButton');
const stepButton = document.getElementById('stepButton');
const resetButton = document.getElementById('resetButton');
const currentTimeEl = document.getElementById('currentTime');
const currentProcessEl = document.getElementById('currentProcess');
const ganttChartEl = document.getElementById('ganttChart');
const readyQueueEl = document.getElementById('readyQueue');
const avgWaitingTimeEl = document.getElementById('avgWaitingTime');
const avgTurnaroundTimeEl = document.getElementById('avgTurnaroundTime');
const totalExecTimeEl = document.getElementById('totalExecTime');
const processStatsBodyEl = document.getElementById('processStatsBody');
const algorithmModal = document.getElementById('algorithmModal');
const helpButton = document.getElementById('helpButton');
const closeModal = document.getElementById('closeModal');

// Initialize UI
function initializeUI() {
    // Set algorithm description
    algorithmDescriptionEl.innerHTML = algorithmDescriptions[state.algorithm];
    
    // Show/hide quantum control based on algorithm
    updateQuantumVisibility();
    
    // Render initial process rows
    renderProcessRows();
    
    // Set up event listeners
    setupEventListeners();
}

// Set up event listeners
function setupEventListeners() {
    // Algorithm selection
    algorithmSelect.addEventListener('change', function() {
        state.algorithm = this.value;
        algorithmDescriptionEl.innerHTML = algorithmDescriptions[state.algorithm];
        updateQuantumVisibility();
        
        // Update priority column visibility
        document.body.setAttribute('data-algorithm', state.algorithm);
        
        // Reset simulation if it was running
        if (state.simulationState !== 'idle') {
            resetSimulation();
        }
    });
    
    // Set data-algorithm attribute on body for CSS selector
    document.body.setAttribute('data-algorithm', state.algorithm);
    
    // Time quantum input
    quantumInput.addEventListener('change', function() {
        state.quantum = Math.max(1, parseInt(this.value) || 1);
        this.value = state.quantum;
        
        // Reset simulation if it was running
        if (state.simulationState !== 'idle') {
            resetSimulation();
        }
    });
    
    // Input method toggle
    manualInputButton.addEventListener('click', function() {
        manualInputButton.classList.add('toggle-active');
        fileInputButton.classList.remove('toggle-active');
        manualInputSection.style.display = 'block';
        fileInputSection.style.display = 'none';
    });
    
    fileInputButton.addEventListener('click', function() {
        fileInputButton.classList.add('toggle-active');
        manualInputButton.classList.remove('toggle-active');
        fileInputSection.style.display = 'block';
        manualInputSection.style.display = 'none';
    });
    
    // Add process button
    addProcessButton.addEventListener('click', addProcess);
    
    // File input handling
    fileInput.addEventListener('change', handleFileSelect);
    
    dropZone.addEventListener('click', function() {
        fileInput.click();
    });
    
    browseButton.addEventListener('click', function(e) {
        e.stopPropagation(); // Prevent dropZone click
        fileInput.click();
    });
    
    dropZone.addEventListener('dragover', function(e) {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    
    dropZone.addEventListener('dragleave', function() {
        dropZone.classList.remove('dragover');
    });
    
    dropZone.addEventListener('drop', function(e) {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            fileInput.files = files;
            handleFileSelect();
        }
    });
    
    // Simulation control buttons
    startButton.addEventListener('click', startSimulation);
    pauseButton.addEventListener('click', pauseSimulation);
    stepButton.addEventListener('click', stepSimulation);
    resetButton.addEventListener('click', resetSimulation);
    
    // Modal handling
    helpButton.addEventListener('click', function() {
        algorithmModal.style.display = 'block';
    });
    
    closeModal.addEventListener('click', function() {
        algorithmModal.style.display = 'none';
    });
    
    window.addEventListener('click', function(e) {
        if (e.target === algorithmModal) {
            algorithmModal.style.display = 'none';
        }
    });
}

// Show/hide quantum control based on algorithm
function updateQuantumVisibility() {
    if (state.algorithm === 'roundrobin') {
        quantumControl.style.display = 'block';
    } else {
        quantumControl.style.display = 'none';
    }
}

// Render process rows in manual input
function renderProcessRows() {
    processRows.innerHTML = '';
    
    state.processes.forEach((process, index) => {
        const row = document.createElement('div');
        row.className = 'process-row';
        
        const idCell = document.createElement('div');
        idCell.className = 'process-id';
        idCell.textContent = process.id;
        
        const arrivalCell = document.createElement('div');
        const arrivalInput = document.createElement('input');
        arrivalInput.type = 'number';
        arrivalInput.min = '0';
        arrivalInput.className = 'process-input';
        arrivalInput.value = process.arrivalTime;
        arrivalInput.addEventListener('change', function() {
            updateProcess(index, 'arrivalTime', this.value);
        });
        arrivalCell.appendChild(arrivalInput);
        
        const burstCell = document.createElement('div');
        const burstInput = document.createElement('input');
        burstInput.type = 'number';
        burstInput.min = '1';
        burstInput.className = 'process-input';
        burstInput.value = process.burstTime;
        burstInput.addEventListener('change', function() {
            updateProcess(index, 'burstTime', this.value);
        });
        burstCell.appendChild(burstInput);
        
        const priorityCell = document.createElement('div');
        priorityCell.className = 'priority-column';
        const priorityInput = document.createElement('input');
        priorityInput.type = 'number';
        priorityInput.min = '1';
        priorityInput.className = 'process-input';
        priorityInput.value = process.priority;
        priorityInput.addEventListener('change', function() {
            updateProcess(index, 'priority', this.value);
        });
        priorityCell.appendChild(priorityInput);
        
        const actionCell = document.createElement('div');
        const deleteButton = document.createElement('button');
        deleteButton.className = 'delete-button';
        deleteButton.disabled = state.processes.length <= 1;
        deleteButton.innerHTML = '<span class="material-icons">delete</span>';
        deleteButton.addEventListener('click', function() {
            deleteProcess(index);
        });
        actionCell.appendChild(deleteButton);
        
        row.appendChild(idCell);
        row.appendChild(arrivalCell);
        row.appendChild(burstCell);
        row.appendChild(priorityCell);
        row.appendChild(actionCell);
        
        processRows.appendChild(row);
    });
}

// Add a new process
function addProcess() {
    const newProcessId = `P${state.processes.length + 1}`;
    const newProcess = {
        id: newProcessId,
        arrivalTime: 0,
        burstTime: 1,
        priority: 1,
        color: getProcessColor(state.processes.length)
    };
    
    state.processes.push(newProcess);
    renderProcessRows();
    
    // Reset simulation if it was running
    if (state.simulationState !== 'idle') {
        resetSimulation();
    }
}

// Update process field
function updateProcess(index, field, value) {
    const parsedValue = parseInt(value) || 0;
    const minValue = field === 'arrivalTime' ? 0 : 1;
    const validValue = Math.max(minValue, parsedValue);
    
    state.processes[index][field] = validValue;
    
    // Reset simulation if it was running
    if (state.simulationState !== 'idle') {
        resetSimulation();
    }
}

// Delete process
function deleteProcess(index) {
    if (state.processes.length <= 1) {
        return; // Don't delete the last process
    }
    
    state.processes.splice(index, 1);
    
    // Rename processes to maintain sequential IDs
    state.processes = state.processes.map((p, i) => ({
        ...p,
        id: `P${i + 1}`
    }));
    
    renderProcessRows();
    
    // Reset simulation if it was running
    if (state.simulationState !== 'idle') {
        resetSimulation();
    }
}

// Handle file selection
function handleFileSelect() {
    const file = fileInput.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    
    reader.onload = function(e) {
        try {
            const content = e.target.result;
            const lines = content.trim().split(/\r?\n/);
            const processData = [];
            
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;
                
                const parts = line.split(',').map(part => part.trim());
                
                if (parts.length < 2 || parts.length > 3) {
                    showFileError(`Line ${i + 1}: Invalid format. Expected: arrival_time,burst_time[,priority]`);
                    return;
                }
                
                const arrivalTime = parseInt(parts[0]);
                const burstTime = parseInt(parts[1]);
                const priority = parts.length === 3 ? parseInt(parts[2]) : 1;
                
                if (isNaN(arrivalTime) || isNaN(burstTime) || isNaN(priority)) {
                    showFileError(`Line ${i + 1}: Invalid numbers. All values must be integers.`);
                    return;
                }
                
                if (arrivalTime < 0) {
                    showFileError(`Line ${i + 1}: Arrival time must be non-negative.`);
                    return;
                }
                
                if (burstTime <= 0) {
                    showFileError(`Line ${i + 1}: Burst time must be positive.`);
                    return;
                }
                
                if (priority <= 0) {
                    showFileError(`Line ${i + 1}: Priority must be positive.`);
                    return;
                }
                
                processData.push({
                    arrivalTime,
                    burstTime,
                    priority
                });
            }
            
            if (processData.length === 0) {
                showFileError("No valid process data found in the file.");
                return;
            }
            
            // Create new processes from the data
            state.processes = processData.map((data, index) => ({
                id: `P${index + 1}`,
                arrivalTime: data.arrivalTime,
                burstTime: data.burstTime,
                priority: data.priority,
                color: getProcessColor(index)
            }));
            
            fileError.style.display = 'none';
            fileInput.value = '';
            
            // Update UI with new processes
            renderProcessRows();
            
            // Reset simulation if it was running
            if (state.simulationState !== 'idle') {
                resetSimulation();
            }
        } catch (err) {
            showFileError("Failed to process file. Please make sure it's a valid text file.");
        }
    };
    
    reader.onerror = function() {
        showFileError("Error reading file. Please try again.");
    };
    
    reader.readAsText(file);
}

// Show file error message
function showFileError(message) {
    fileError.innerHTML = `<span class="material-icons">error_outline</span> ${message}`;
    fileError.style.display = 'flex';
}

// FCFS Algorithm
function runFCFS(processes) {
    const sortedProcesses = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const processStats = [];
    const ganttChart = [];
    
    let currentTime = 0;
    
    for (const process of sortedProcesses) {
        // If current time is less than arrival time, CPU is idle
        if (currentTime < process.arrivalTime) {
            currentTime = process.arrivalTime;
        }
        
        const startTime = currentTime;
        currentTime += process.burstTime;
        const completionTime = currentTime;
        
        // Add block to Gantt chart
        ganttChart.push({
            processId: process.id,
            startTime,
            endTime: completionTime,
            color: process.color
        });
        
        // Calculate statistics
        const turnaroundTime = completionTime - process.arrivalTime;
        const waitingTime = turnaroundTime - process.burstTime;
        
        processStats.push({
            ...process,
            completionTime,
            turnaroundTime,
            waitingTime
        });
    }
    
    return { ganttChart, processStats };
}

// SJF Algorithm
function runSJF(processes) {
    const clonedProcesses = processes.map(p => ({
        ...p,
        remainingTime: p.burstTime
    }));
    const processStats = [];
    const ganttChart = [];
    
    let currentTime = 0;
    
    // Continue until all processes are completed
    while (clonedProcesses.length > 0) {
        // Filter processes that have arrived by current time
        const availableProcesses = clonedProcesses.filter(p => p.arrivalTime <= currentTime);
        
        if (availableProcesses.length === 0) {
            // No processes available yet, move time to next arrival
            const nextArrival = Math.min(...clonedProcesses.map(p => p.arrivalTime));
            currentTime = nextArrival;
            continue;
        }
        
        // Find the process with shortest burst time
        const shortestProcess = availableProcesses.reduce(
            (min, p) => p.burstTime < min.burstTime ? p : min, 
            availableProcesses[0]
        );
        
        // Find the index of shortest process in original array
        const shortestIndex = clonedProcesses.findIndex(p => p.id === shortestProcess.id);
        
        // Remove the process from array
        const process = clonedProcesses.splice(shortestIndex, 1)[0];
        
        const startTime = currentTime;
        currentTime += process.burstTime;
        const completionTime = currentTime;
        
        // Add block to Gantt chart
        ganttChart.push({
            processId: process.id,
            startTime,
            endTime: completionTime,
            color: process.color
        });
        
        // Calculate statistics
        const turnaroundTime = completionTime - process.arrivalTime;
        const waitingTime = turnaroundTime - process.burstTime;
        
        processStats.push({
            ...process,
            completionTime,
            turnaroundTime,
            waitingTime
        });
    }
    
    // Sort process stats by process ID for consistency
    processStats.sort((a, b) => {
        const idA = parseInt(a.id.substring(1));
        const idB = parseInt(b.id.substring(1));
        return idA - idB;
    });
    
    return { ganttChart, processStats };
}

// Round Robin Algorithm
function runRoundRobin(processes, quantum) {
    const clonedProcesses = processes.map(p => ({
        ...p,
        remainingTime: p.burstTime
    }));
    const processStats = new Array(processes.length);
    const ganttChart = [];
    
    let currentTime = 0;
    const readyQueue = [];
    const completionTimes = {};
    
    // Continue until all processes are completed
    while (clonedProcesses.some(p => p.remainingTime > 0) || readyQueue.length > 0) {
        // Add newly arrived processes to ready queue
        const newArrivals = clonedProcesses
            .filter(p => p.arrivalTime <= currentTime && p.remainingTime > 0 && !readyQueue.includes(p));
        
        readyQueue.push(...newArrivals);
        
        if (readyQueue.length === 0) {
            // If no process in ready queue, move time to next arrival
            const nextArrival = Math.min(
                ...clonedProcesses
                    .filter(p => p.remainingTime > 0)
                    .map(p => p.arrivalTime)
            );
            currentTime = nextArrival;
            continue;
        }
        
        // Get next process from ready queue
        const currentProcess = readyQueue.shift();
        
        // Calculate execution time for this round
        const executeTime = Math.min(quantum, currentProcess.remainingTime);
        
        const startTime = currentTime;
        currentTime += executeTime;
        currentProcess.remainingTime -= executeTime;
        
        // Add block to Gantt chart
        ganttChart.push({
            processId: currentProcess.id,
            startTime,
            endTime: currentTime,
            color: currentProcess.color
        });
        
        // If process is completed
        if (currentProcess.remainingTime === 0) {
            completionTimes[currentProcess.id] = currentTime;
        } else {
            // Add back to ready queue
            readyQueue.push(currentProcess);
        }
    }
    
    // Calculate statistics for each process
    for (let i = 0; i < processes.length; i++) {
        const process = processes[i];
        const completionTime = completionTimes[process.id];
        const turnaroundTime = completionTime - process.arrivalTime;
        const waitingTime = turnaroundTime - process.burstTime;
        
        processStats[i] = {
            ...process,
            completionTime,
            turnaroundTime,
            waitingTime
        };
    }
    
    return { ganttChart, processStats };
}

// Priority Scheduling Algorithm
function runPriorityScheduling(processes) {
    const clonedProcesses = processes.map(p => ({
        ...p,
        remainingTime: p.burstTime
    }));
    const processStats = [];
    const ganttChart = [];
    
    let currentTime = 0;
    
    // Continue until all processes are completed
    while (clonedProcesses.length > 0) {
        // Filter processes that have arrived by current time
        const availableProcesses = clonedProcesses.filter(p => p.arrivalTime <= currentTime);
        
        if (availableProcesses.length === 0) {
            // No processes available yet, move time to next arrival
            const nextArrival = Math.min(...clonedProcesses.map(p => p.arrivalTime));
            currentTime = nextArrival;
            continue;
        }
        
        // Find the process with highest priority (lower number = higher priority)
        const highestPriorityProcess = availableProcesses.reduce(
            (min, p) => p.priority < min.priority ? p : min, 
            availableProcesses[0]
        );
        
        // Find the index of highest priority process in original array
        const highestPriorityIndex = clonedProcesses.findIndex(p => p.id === highestPriorityProcess.id);
        
        // Remove the process from array
        const process = clonedProcesses.splice(highestPriorityIndex, 1)[0];
        
        const startTime = currentTime;
        currentTime += process.burstTime;
        const completionTime = currentTime;
        
        // Add block to Gantt chart
        ganttChart.push({
            processId: process.id,
            startTime,
            endTime: completionTime,
            color: process.color
        });
        
        // Calculate statistics
        const turnaroundTime = completionTime - process.arrivalTime;
        const waitingTime = turnaroundTime - process.burstTime;
        
        processStats.push({
            ...process,
            completionTime,
            turnaroundTime,
            waitingTime
        });
    }
    
    // Sort process stats by process ID for consistency
    processStats.sort((a, b) => {
        const idA = parseInt(a.id.substring(1));
        const idB = parseInt(b.id.substring(1));
        return idA - idB;
    });
    
    return { ganttChart, processStats };
}

// Run the selected algorithm
function runAlgorithm(processes, algorithm, quantum) {
    switch (algorithm) {
        case 'fcfs':
            return runFCFS(processes);
        case 'sjf':
            return runSJF(processes);
        case 'roundrobin':
            return runRoundRobin(processes, quantum);
        case 'priority':
            return runPriorityScheduling(processes);
        default:
            return runFCFS(processes);
    }
}

// Calculate performance metrics
function calculateMetrics(processStats) {
    const totalWaitingTime = processStats.reduce((sum, p) => sum + p.waitingTime, 0);
    const totalTurnaroundTime = processStats.reduce((sum, p) => sum + p.turnaroundTime, 0);
    const totalExecutionTime = Math.max(...processStats.map(p => p.completionTime));
    
    const averageWaitingTime = totalWaitingTime / processStats.length;
    const averageTurnaroundTime = totalTurnaroundTime / processStats.length;
    
    return {
        averageWaitingTime,
        averageTurnaroundTime,
        totalExecutionTime
    };
}

// Start simulation
function startSimulation() {
    if (state.simulationState === 'running') return;
    
    if (state.simulationState === 'completed') {
        resetSimulation();
    }
    
    // Calculate the full simulation data
    const { ganttChart, processStats } = runAlgorithm(state.processes, state.algorithm, state.quantum);
    const { averageWaitingTime, averageTurnaroundTime, totalExecutionTime } = calculateMetrics(processStats);
    
    // Store the results
    state.ganttChartFull = ganttChart;
    state.processStatsFull = processStats;
    state.averageWaitingTime = parseFloat(averageWaitingTime.toFixed(2));
    state.averageTurnaroundTime = parseFloat(averageTurnaroundTime.toFixed(2));
    state.totalExecutionTime = totalExecutionTime;
    
    // Reset current state
    state.ganttChart = [];
    state.readyQueue = [];
    state.currentTime = 0;
    state.currentProcess = null;
    
    // Update UI
    updateUI();
    
    // Set simulation state to running
    state.simulationState = 'running';
    updateSimulationButtons();
    
    // Start the simulation interval
    const speed = 500; // milliseconds between steps
    state.simulationInterval = setInterval(() => {
        if (state.currentTime >= state.totalExecutionTime) {
            clearInterval(state.simulationInterval);
            state.simulationState = 'completed';
            updateSimulationButtons();
            return;
        }
        
        state.currentTime++;
        updateSimulationState();
        updateUI();
    }, speed);
}

// Pause simulation
function pauseSimulation() {
    if (state.simulationState !== 'running') return;
    
    clearInterval(state.simulationInterval);
    state.simulationState = 'paused';
    updateSimulationButtons();
}

// Step simulation
function stepSimulation() {
    if (state.simulationState === 'running') {
        pauseSimulation();
        return;
    }
    
    if (state.simulationState === 'completed') {
        resetSimulation();
        return;
    }
    
    // If this is the first step
    if (state.simulationState === 'idle') {
        // Calculate the full simulation data
        const { ganttChart, processStats } = runAlgorithm(state.processes, state.algorithm, state.quantum);
        const { averageWaitingTime, averageTurnaroundTime, totalExecutionTime } = calculateMetrics(processStats);
        
        // Store the results
        state.ganttChartFull = ganttChart;
        state.processStatsFull = processStats;
        state.averageWaitingTime = parseFloat(averageWaitingTime.toFixed(2));
        state.averageTurnaroundTime = parseFloat(averageTurnaroundTime.toFixed(2));
        state.totalExecutionTime = totalExecutionTime;
        
        state.simulationState = 'paused';
    }
    
    state.currentTime++;
    updateSimulationState();
    updateUI();
    
    if (state.currentTime >= state.totalExecutionTime) {
        state.simulationState = 'completed';
        updateSimulationButtons();
    }
}

// Reset simulation
function resetSimulation() {
    if (state.simulationInterval) {
        clearInterval(state.simulationInterval);
    }
    
    state.simulationState = 'idle';
    state.currentTime = 0;
    state.currentProcess = null;
    state.ganttChart = [];
    state.readyQueue = [];
    state.processStats = [];
    state.ganttChartFull = [];
    state.processStatsFull = [];
    state.averageWaitingTime = 0;
    state.averageTurnaroundTime = 0;
    state.totalExecutionTime = 0;
    
    updateUI();
    updateSimulationButtons();
}

// Update simulation state based on current time
function updateSimulationState() {
    if (!state.ganttChartFull) return;
    
    // Update gantt chart with blocks up to the current time
    state.ganttChart = state.ganttChartFull.filter(block => block.startTime < state.currentTime);
    
    // Find current process
    const currentBlock = state.ganttChartFull.find(
        block => block.startTime <= state.currentTime && block.endTime > state.currentTime
    );
    
    if (currentBlock) {
        state.currentProcess = state.processes.find(p => p.id === currentBlock.processId) || null;
    } else {
        state.currentProcess = null;
    }
    
    // Update ready queue based on current time
    const newReadyQueue = [];
    
    for (const process of state.processes) {
        // Process has arrived but not completed or currently running
        if (process.arrivalTime <= state.currentTime) {
            const stats = state.processStatsFull.find(p => p.id === process.id);
            if (stats && stats.completionTime > state.currentTime && 
                (!currentBlock || currentBlock.processId !== process.id)) {
                newReadyQueue.push({
                    process,
                    enteredAt: process.arrivalTime
                });
            }
        }
    }
    
    // Sort ready queue based on algorithm
    switch (state.algorithm) {
        case 'fcfs':
            newReadyQueue.sort((a, b) => a.enteredAt - b.enteredAt);
            break;
        case 'sjf':
            newReadyQueue.sort((a, b) => a.process.burstTime - b.process.burstTime);
            break;
        case 'priority':
            newReadyQueue.sort((a, b) => a.process.priority - b.process.priority);
            break;
        case 'roundrobin':
            // For Round Robin, we keep FCFS order
            newReadyQueue.sort((a, b) => a.enteredAt - b.enteredAt);
            break;
    }
    
    state.readyQueue = newReadyQueue;
    
    // If we've reached the end of simulation
    if (state.currentTime >= state.totalExecutionTime) {
        state.processStats = state.processStatsFull;
    }
}

// Update UI elements
function updateUI() {
    // Update current time
    currentTimeEl.textContent = state.currentTime;
    
    // Update current process
    if (state.currentProcess) {
        currentProcessEl.className = 'process-badge';
        currentProcessEl.style.backgroundColor = state.currentProcess.color;
        currentProcessEl.textContent = state.currentProcess.id;
    } else {
        currentProcessEl.className = 'process-badge none';
        currentProcessEl.style.backgroundColor = '';
        currentProcessEl.textContent = 'None';
    }
    
    // Update Gantt chart
    updateGanttChart();
    
    // Update ready queue
    updateReadyQueue();
    
    // Update performance metrics
    avgWaitingTimeEl.textContent = state.averageWaitingTime;
    avgTurnaroundTimeEl.textContent = state.averageTurnaroundTime;
    totalExecTimeEl.textContent = state.totalExecutionTime;
    
    // Update process stats table
    updateProcessStatsTable();
}

// Update Gantt chart
function updateGanttChart() {
    const ganttBlocksContainer = ganttChartEl.querySelector('.gantt-blocks');
    const timeMarkersContainer = ganttChartEl.querySelector('.time-markers');
    
    ganttBlocksContainer.innerHTML = '';
    timeMarkersContainer.innerHTML = '';
    
    // Generate time markers
    const maxTime = Math.max(
        state.ganttChart.length > 0 
            ? Math.max(...state.ganttChart.map(block => block.endTime))
            : 0,
        10 // Minimum number of time markers
    );
    
    for (let i = 0; i <= maxTime; i++) {
        const marker = document.createElement('div');
        marker.className = 'time-marker';
        marker.style.width = `${state.blockSize}px`;
        marker.textContent = i;
        timeMarkersContainer.appendChild(marker);
    }
    
    // Generate Gantt blocks
    for (const block of state.ganttChart) {
        const width = (block.endTime - block.startTime) * state.blockSize;
        
        const blockElement = document.createElement('div');
        blockElement.className = 'gantt-block';
        blockElement.style.backgroundColor = block.color;
        blockElement.style.width = `${width}px`;
        
        const blockId = document.createElement('div');
        blockId.className = 'gantt-block-id';
        blockId.textContent = block.processId;
        
        const blockTime = document.createElement('div');
        blockTime.className = 'gantt-block-time';
        blockTime.textContent = `${block.startTime}-${block.endTime}`;
        
        blockElement.appendChild(blockId);
        blockElement.appendChild(blockTime);
        
        ganttBlocksContainer.appendChild(blockElement);
    }
}

// Update ready queue
function updateReadyQueue() {
    readyQueueEl.innerHTML = '';
    
    if (state.readyQueue.length === 0) {
        const emptyElement = document.createElement('div');
        emptyElement.className = 'empty-queue';
        emptyElement.textContent = 'Empty';
        readyQueueEl.appendChild(emptyElement);
        return;
    }
    
    for (const item of state.readyQueue) {
        const queueItem = document.createElement('div');
        queueItem.className = 'queue-item';
        queueItem.style.backgroundColor = item.process.color;
        
        const itemId = document.createElement('div');
        itemId.className = 'queue-item-id';
        itemId.textContent = item.process.id;
        
        const itemInfo = document.createElement('div');
        itemInfo.className = 'queue-item-info';
        itemInfo.innerHTML = `
            <div>AT: ${item.process.arrivalTime}</div>
            <div>BT: ${item.process.burstTime}</div>
        `;
        
        queueItem.appendChild(itemId);
        queueItem.appendChild(itemInfo);
        
        readyQueueEl.appendChild(queueItem);
    }
}

// Update process stats table
function updateProcessStatsTable() {
    if (state.processStats.length === 0) {
        processStatsBodyEl.innerHTML = `
            <tr>
                <td colspan="7" class="empty-table">Run the simulation to see process details</td>
            </tr>
        `;
        return;
    }
    
    processStatsBodyEl.innerHTML = '';
    
    for (const stats of state.processStats) {
        const row = document.createElement('tr');
        
        const processCell = document.createElement('td');
        processCell.textContent = stats.id;
        processCell.style.fontWeight = '500';
        
        const arrivalCell = document.createElement('td');
        arrivalCell.textContent = stats.arrivalTime;
        
        const burstCell = document.createElement('td');
        burstCell.textContent = stats.burstTime;
        
        const priorityCell = document.createElement('td');
        priorityCell.textContent = stats.priority;
        
        const completionCell = document.createElement('td');
        completionCell.textContent = stats.completionTime;
        
        const turnaroundCell = document.createElement('td');
        turnaroundCell.textContent = stats.turnaroundTime;
        
        const waitingCell = document.createElement('td');
        waitingCell.textContent = stats.waitingTime;
        
        row.appendChild(processCell);
        row.appendChild(arrivalCell);
        row.appendChild(burstCell);
        row.appendChild(priorityCell);
        row.appendChild(completionCell);
        row.appendChild(turnaroundCell);
        row.appendChild(waitingCell);
        
        processStatsBodyEl.appendChild(row);
    }
}

// Update simulation buttons based on simulation state
function updateSimulationButtons() {
    const isRunning = state.simulationState === 'running';
    const isCompleted = state.simulationState === 'completed';
    
    startButton.disabled = isRunning;
    startButton.innerHTML = `<span class="material-icons">play_arrow</span> ${isCompleted ? 'Restart' : 'Start'}`;
    
    pauseButton.disabled = !isRunning;
    
    stepButton.disabled = isRunning;
}

// Initialize the application
document.addEventListener('DOMContentLoaded', initializeUI);