from flask import Flask, request, jsonify, send_from_directory
import json
from typing import List, Dict, Any, Tuple, Optional

app = Flask(__name__)

# Types
class Process:
    def __init__(self, id: str, arrival_time: int, burst_time: int, priority: int, color: str):
        self.id = id
        self.arrival_time = arrival_time
        self.burst_time = burst_time
        self.priority = priority
        self.color = color
        self.remaining_time = burst_time  # Used for algorithms that require tracking remaining time

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "arrivalTime": self.arrival_time,
            "burstTime": self.burst_time,
            "priority": self.priority,
            "color": self.color
        }


class GanttBlock:
    def __init__(self, process_id: str, start_time: int, end_time: int, color: str):
        self.process_id = process_id
        self.start_time = start_time
        self.end_time = end_time
        self.color = color

    def to_dict(self) -> Dict[str, Any]:
        return {
            "processId": self.process_id,
            "startTime": self.start_time,
            "endTime": self.end_time,
            "color": self.color
        }


class ProcessStats(Process):
    def __init__(self, process: Process, completion_time: int):
        super().__init__(
            process.id, 
            process.arrival_time, 
            process.burst_time, 
            process.priority, 
            process.color
        )
        self.completion_time = completion_time
        self.turnaround_time = completion_time - process.arrival_time
        self.waiting_time = self.turnaround_time - process.burst_time

    def to_dict(self) -> Dict[str, Any]:
        base_dict = super().to_dict()
        base_dict.update({
            "completionTime": self.completion_time,
            "turnaroundTime": self.turnaround_time,
            "waitingTime": self.waiting_time
        })
        return base_dict


# FCFS (First Come First Served) Algorithm
def run_fcfs(processes: List[Process]) -> Tuple[List[GanttBlock], List[ProcessStats]]:
    sorted_processes = sorted(processes, key=lambda p: p.arrival_time)
    process_stats = []
    gantt_chart = []
    
    current_time = 0
    
    for process in sorted_processes:
        # If current time is less than arrival time, CPU is idle
        if current_time < process.arrival_time:
            current_time = process.arrival_time
        
        start_time = current_time
        current_time += process.burst_time
        completion_time = current_time
        
        # Add block to Gantt chart
        gantt_chart.append(GanttBlock(
            process.id,
            start_time,
            completion_time,
            process.color
        ))
        
        # Calculate statistics
        process_stats.append(ProcessStats(process, completion_time))
    
    return gantt_chart, process_stats


# SJF (Shortest Job First) Algorithm
def run_sjf(processes: List[Process]) -> Tuple[List[GanttBlock], List[ProcessStats]]:
    # Create a copy of processes to avoid modifying the original
    remaining_processes = [Process(
        p.id, p.arrival_time, p.burst_time, p.priority, p.color
    ) for p in processes]
    
    process_stats = []
    gantt_chart = []
    
    current_time = 0
    
    # Continue until all processes are completed
    while remaining_processes:
        # Filter processes that have arrived by current time
        available_processes = [p for p in remaining_processes if p.arrival_time <= current_time]
        
        if not available_processes:
            # No processes available yet, move time to next arrival
            next_arrival = min(p.arrival_time for p in remaining_processes)
            current_time = next_arrival
            continue
        
        # Find the process with shortest burst time
        shortest_process = min(available_processes, key=lambda p: p.burst_time)
        
        # Remove the process from remaining processes
        remaining_processes = [p for p in remaining_processes if p.id != shortest_process.id]
        
        start_time = current_time
        current_time += shortest_process.burst_time
        completion_time = current_time
        
        # Add block to Gantt chart
        gantt_chart.append(GanttBlock(
            shortest_process.id,
            start_time,
            completion_time,
            shortest_process.color
        ))
        
        # Calculate statistics
        process_stats.append(ProcessStats(shortest_process, completion_time))
    
    # Sort process stats by process ID for consistency
    process_stats.sort(key=lambda ps: int(ps.id[1:]))
    
    return gantt_chart, process_stats


# Round Robin Algorithm
def run_round_robin(processes: List[Process], quantum: int) -> Tuple[List[GanttBlock], List[ProcessStats]]:
    # Create a copy of processes to avoid modifying the original
    remaining_processes = [Process(
        p.id, p.arrival_time, p.burst_time, p.priority, p.color
    ) for p in processes]
    
    process_stats = {p.id: None for p in processes}
    gantt_chart = []
    
    current_time = 0
    ready_queue = []
    
    # Continue until all processes are completed
    while any(p.remaining_time > 0 for p in remaining_processes) or ready_queue:
        # Add newly arrived processes to ready queue
        for process in remaining_processes:
            if (process.arrival_time <= current_time and 
                process.remaining_time > 0 and 
                process not in ready_queue):
                ready_queue.append(process)
        
        if not ready_queue:
            # If no process in ready queue, move time to next arrival
            not_arrived = [p for p in remaining_processes if p.remaining_time > 0 and p.arrival_time > current_time]
            if not_arrived:
                next_arrival = min(p.arrival_time for p in not_arrived)
                current_time = next_arrival
            continue
        
        # Get next process from ready queue
        current_process = ready_queue.pop(0)
        
        # Calculate execution time for this round
        execute_time = min(quantum, current_process.remaining_time)
        
        start_time = current_time
        current_time += execute_time
        current_process.remaining_time -= execute_time
        
        # Add block to Gantt chart
        gantt_chart.append(GanttBlock(
            current_process.id,
            start_time,
            current_time,
            current_process.color
        ))
        
        # If process is completed
        if current_process.remaining_time == 0:
            process_stats[current_process.id] = ProcessStats(
                Process(
                    current_process.id,
                    current_process.arrival_time,
                    current_process.burst_time,
                    current_process.priority,
                    current_process.color
                ),
                current_time
            )
        else:
            # Add back to ready queue
            ready_queue.append(current_process)
    
    # Convert process_stats dictionary to list
    process_stats_list = list(process_stats.values())
    
    return gantt_chart, process_stats_list


# Priority Scheduling Algorithm
def run_priority_scheduling(processes: List[Process]) -> Tuple[List[GanttBlock], List[ProcessStats]]:
    # Create a copy of processes to avoid modifying the original
    remaining_processes = [Process(
        p.id, p.arrival_time, p.burst_time, p.priority, p.color
    ) for p in processes]
    
    process_stats = []
    gantt_chart = []
    
    current_time = 0
    
    # Continue until all processes are completed
    while remaining_processes:
        # Filter processes that have arrived by current time
        available_processes = [p for p in remaining_processes if p.arrival_time <= current_time]
        
        if not available_processes:
            # No processes available yet, move time to next arrival
            next_arrival = min(p.arrival_time for p in remaining_processes)
            current_time = next_arrival
            continue
        
        # Find the process with highest priority (lower number = higher priority)
        highest_priority_process = min(available_processes, key=lambda p: p.priority)
        
        # Remove the process from remaining processes
        remaining_processes = [p for p in remaining_processes if p.id != highest_priority_process.id]
        
        start_time = current_time
        current_time += highest_priority_process.burst_time
        completion_time = current_time
        
        # Add block to Gantt chart
        gantt_chart.append(GanttBlock(
            highest_priority_process.id,
            start_time,
            completion_time,
            highest_priority_process.color
        ))
        
        # Calculate statistics
        process_stats.append(ProcessStats(highest_priority_process, completion_time))
    
    # Sort process stats by process ID for consistency
    process_stats.sort(key=lambda ps: int(ps.id[1:]))
    
    return gantt_chart, process_stats


# Run the selected algorithm
def run_algorithm(processes: List[Process], algorithm: str, quantum: int = 2) -> Tuple[List[GanttBlock], List[ProcessStats]]:
    if algorithm == 'fcfs':
        return run_fcfs(processes)
    elif algorithm == 'sjf':
        return run_sjf(processes)
    elif algorithm == 'roundrobin':
        return run_round_robin(processes, quantum)
    elif algorithm == 'priority':
        return run_priority_scheduling(processes)
    else:
        return run_fcfs(processes)  # Default to FCFS


# Calculate performance metrics
def calculate_metrics(process_stats: List[ProcessStats]) -> Dict[str, float]:
    if not process_stats:
        return {
            "averageWaitingTime": 0,
            "averageTurnaroundTime": 0,
            "totalExecutionTime": 0
        }
    
    total_waiting_time = sum(ps.waiting_time for ps in process_stats)
    total_turnaround_time = sum(ps.turnaround_time for ps in process_stats)
    total_execution_time = max(ps.completion_time for ps in process_stats)
    
    average_waiting_time = total_waiting_time / len(process_stats)
    average_turnaround_time = total_turnaround_time / len(process_stats)
    
    return {
        "averageWaitingTime": round(average_waiting_time, 2),
        "averageTurnaroundTime": round(average_turnaround_time, 2),
        "totalExecutionTime": total_execution_time
    }


# API route to run simulation
@app.route('/api/simulate', methods=['POST'])
def simulate():
    data = request.json
    
    # Extract processes data
    processes_data = data.get('processes', [])
    algorithm = data.get('algorithm', 'fcfs')
    quantum = data.get('quantum', 2)
    
    # Convert to Process objects
    processes = [
        Process(
            p['id'],
            p['arrivalTime'],
            p['burstTime'],
            p.get('priority', 1),  # Default priority to 1 if not provided
            p['color']
        )
        for p in processes_data
    ]
    
    # Run algorithm
    gantt_chart, process_stats = run_algorithm(processes, algorithm, quantum)
    
    # Calculate metrics
    metrics = calculate_metrics(process_stats)
    
    # Prepare response
    response = {
        "ganttChart": [block.to_dict() for block in gantt_chart],
        "processStats": [stat.to_dict() for stat in process_stats],
        "metrics": metrics
    }
    
    return jsonify(response)


# Serve static files
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_static(path):
    if path == "" or path == "/":
        return send_from_directory('.', 'index.html')
    return send_from_directory('.', path)


if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
    # If you encounter permission issues, try other ports like:
    # app.run(host='127.0.0.1', port=3000, debug=True)
    # app.run(host='127.0.0.1', port=8000, debug=True)