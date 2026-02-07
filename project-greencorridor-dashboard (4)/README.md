# Project GreenCorridor 🌿🏙️

> **Winner/Participant of [Hackathon Name]**  
> *Next-Generation Autonomous City Logistics & Predictive Routing Engine*

Project GreenCorridor is a **Digital Twin** prototype for a smart city. Unlike traditional navigation systems (like Google Maps) that react to traffic *after* it creates congestion, GreenCorridor uses **Context-Aware AI** to predict human behavior and route autonomous fleets proactively.

## 🚀 The Core Problem & Solution

**The Problem:** Standard routing algorithms only see "Distance" and "Current Traffic." They don't know that school gets out at 3:00 PM, or that a concert ends at 10:00 PM. This leads to reactive, inefficient routing.

**The Solution:** GreenCorridor implements a **Temporal Knowledge Graph**. It treats time and city context (Schools, Stadiums, Industrial Zones) as first-class citizens in the pathfinding algorithm.

---

## 🧠 AI Agents & Algorithms

The system is powered by three distinct algorithmic layers:

### 1. The Context-Aware Predictor (The "Oracle")
This agent monitors the simulation clock and semantic map data to generate **Probabilistic Risk Heatmaps**.
*   **Behavior:** It doesn't look at cars; it looks at *time* and *place*.
*   **Logic:** 
    *   *If Time == 08:00 AND Zone == SCHOOL:* Spike risk weight by 500%.
    *   *If Time == 20:00 AND Zone == STADIUM:* Spike risk weight by 800%.
*   **Output:** Generates the "Amber" predictive layer on the map, signaling areas to avoid *before* cars even get there.

### 2. The Logistics Routing Agent (The "Navigator")
A highly modified **Dijkstra’s Algorithm** engine that calculates optimal paths based on a dynamic cost function.
*   **Standard Cost:** Distance / Base Speed.
*   **Dynamic Cost:** Current Congestion Levels (Real-time sensor data).
*   **Predictive Cost:** The "Risk" value provided by the Oracle Agent.
*   **Infrastructure Cost:** Traffic Light State (Red lights add temporal cost).

### 3. The Autonomous Fleet Controller
Simulates individual vehicle physics and decision-making for a mixed fleet:
*   **Delivery Bots (Blue):** High speed, low cargo, prioritize time.
*   **Heavy Trucks (Purple):** Low speed, high cargo, prioritize fuel/momentum.
*   **Behavior:** Vehicles respect traffic laws, stop at red lights, yield at yellow lights, and perform dynamic rerouting if the "Oracle" detects a new risk (e.g., a sudden Roadblock).

---

## ⚡ Key Features

*   **Real-Time Traffic Simulation:** 
    *   Realistic **Green-Yellow-Red** traffic light cycles.
    *   Vehicles accelerate, brake, and yield based on intersection states.
*   **Dynamic Zoning System:**
    *   **🏫 Schools:** Triggers "School Zone" logic (slow speeds, high avoidance) at 8 AM / 3 PM.
    *   **🏟️ Stadiums:** Triggers "Event Crowds" logic at 8 PM.
    *   **🏭 Industrial/Warehouses:** Origin/Destination points for logistics.
    *   **🛍️ Commercial Malls:** High traffic targets during Rush Hour (5 PM).
*   **Interactive Digital Twin:**
    *   **Live Layer:** Shows actual vehicle positions and traffic lights.
    *   **Predictive Layer:** Overlays the AI's "brain" (Amber heatmaps) to show *why* vehicles are turning.
    *   **LIDAR/Vision Feed:** A simulated computer vision stream tracking targets and bounding boxes.
*   **Scenario Injection:**
    *   Manually trigger "Roadblocks" to test the fleet's rapid re-optimization capabilities.

---

## 🛠️ Technology Stack

*   **Frontend Framework:** React 19 (TypeScript).
*   **Rendering Engine:** HTML5 Canvas API (High-performance 60FPS rendering for 100+ entities).
*   **Styling:** Tailwind CSS (Glassmorphism UI, HUD interfaces).
*   **Icons:** Lucide React.
*   **State Management:** React Hooks (`useRef` for simulation loop to avoid re-render lag).

## 🎮 How to Demo (Judge's Guide)

1.  **Start:** Click **"RUN SIMULATION"** in the top right.
2.  **Observe Traffic Lights:** Watch cars stop at Red and go at Green.
3.  **Test Context AI:** 
    *   Click the **"School Run"** button (Pink Icon). 
    *   *Result:* Watch the **Amber Heatmap** appear around the School. Watch vehicles actively *route around* the school blocks.
4.  **Test Incident Response:**
    *   Click **"TRIGGER ROADBLOCK"**.
    *   *Result:* A red segment appears. Vehicles approaching it will flash "REROUTING" and find a new path instantly.
5.  **View The AI Brain:** Toggle the **"LAYER"** button at the bottom right to switch between `LIVE` view and `PREDICTIVE` view.

---

## 🔮 Future Roadmap

*   **V2V Communication:** Ambulances broadcasting signals to turn traffic lights green (Green Wave).
*   **LLM Integration:** Using Gemini API to parse natural language logs ("Why is traffic slow on 5th avenue?") into queryable simulation data.

---

*Built with 💻 and ☕ by the GreenCorridor Team.*