import { Edge, Node, SimulationState, Vehicle, VehicleType, LogEntry, FleetMetrics, ZoneType } from '../types';
import { MAP_HEIGHT, MAP_WIDTH, GRID_SIZE, FLEET_SIZE_BOTS, FLEET_SIZE_TRUCKS, LANE_OFFSET_NORMAL } from '../constants';

// --- GRID GENERATION ---
const createEnterpriseGrid = (): { nodes: Node[], edges: Edge[] } => {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  
  const cellWidth = MAP_WIDTH / (GRID_SIZE + 1);
  const cellHeight = MAP_HEIGHT / (GRID_SIZE + 1);

  // Nodes for 6x6 Grid
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      // Warehouses at corners
      const isWarehouse = (x === 0 && y === 0) || (x === GRID_SIZE-1 && y === GRID_SIZE-1);
      
      // Assign Semantic Zones & Labels
      let zone: ZoneType = 'RESIDENTIAL';
      let label: string | undefined = undefined;

      if (isWarehouse) {
        zone = 'INDUSTRIAL';
        label = x === 0 ? "STORAGE A" : "STORAGE B";
      }
      else if (x === 1 && y === 1) { zone = 'SCHOOL'; label = "SCHOOL"; }
      else if (x === 4 && y === 4) { zone = 'SCHOOL'; label = "SCHOOL"; } // Second school
      else if (x === 2 && y === 2) { zone = 'COMMERCIAL'; label = "STORE 1"; }
      else if (x === 3 && y === 3) { zone = 'COMMERCIAL'; label = "STORE 2"; }
      else if (x === 2 && y === 3) { zone = 'COMMERCIAL'; label = "MALL"; }
      else if (x === 3 && y === 1) { zone = 'EVENT_VENUE'; label = "STADIUM"; }
      
      // Initialize with random light phases so they don't all switch at once
      const initialTimer = Math.floor(Math.random() * 100);

      nodes.push({
        id: `n_${x}_${y}`,
        pos: { x: (x + 1) * cellWidth, y: (y + 1) * cellHeight },
        lightState: 'GREEN', // Start Green
        lightTimer: initialTimer,
        zone,
        isWarehouse,
        label
      });
    }
  }

  // Edges
  nodes.forEach((node, i) => {
    const x = i % GRID_SIZE;
    const y = Math.floor(i / GRID_SIZE);

    const addEdge = (n1: Node, n2: Node) => {
       edges.push({ 
           id: `e_${n1.id}_${n2.id}`, 
           from: n1.id, 
           to: n2.id,
           congestionLevel: 0,
           predictedRisk: 0.1, 
           riskReason: null,
           baseSpeed: 0.08 // Doubled from 0.04
       });
       edges.push({ 
           id: `e_${n2.id}_${n1.id}`, 
           from: n2.id, 
           to: n1.id, 
           congestionLevel: 0,
           predictedRisk: 0.1,
           riskReason: null,
           baseSpeed: 0.08 // Doubled from 0.04
       });
    };

    if (x < GRID_SIZE - 1) addEdge(node, nodes[i + 1]);
    if (y < GRID_SIZE - 1) addEdge(node, nodes[i + GRID_SIZE]);
  });

  return { nodes, edges };
};

const { nodes, edges } = createEnterpriseGrid();
const warehouses = nodes.filter(n => n.isWarehouse).map(n => n.id);

export class SimulationEngine {
  state: SimulationState;
  
  constructor() {
    this.state = {
      nodes,
      edges,
      vehicles: [],
      emergencyActive: false,
      tickCount: 0,
      timeOfDay: 420, // Start at 07:00 AM (420 mins)
      hospitalNodeId: 'n_0_0', 
      latestLogs: [],
      metrics: {
          activeVehicles: 0,
          avgDeliveryTime: 145,
          congestionAvoided: 0,
          efficiencyScore: 94.2,
          co2Saved: 12.5,
          onTimeRate: 98.5
      },
      layerMode: 'LIVE'
    };
    this.spawnFleet();
  }

  private spawnFleet() {
      // Spawn Delivery Bots
      for(let i=0; i<FLEET_SIZE_BOTS; i++) {
          this.spawnVehicle(VehicleType.DELIVERY_BOT, `bot_${i}`);
      }
      // Spawn Heavy Trucks
      for(let i=0; i<FLEET_SIZE_TRUCKS; i++) {
          this.spawnVehicle(VehicleType.HEAVY_TRUCK, `truck_${i}`);
      }
  }

  private spawnVehicle(type: VehicleType, id: string) {
      const startNodeId = warehouses[Math.floor(Math.random() * warehouses.length)];
      const startEdges = this.state.edges.filter(e => e.from === startNodeId);
      const edge = startEdges[Math.floor(Math.random() * startEdges.length)];
      
      // Random Destination
      let destNode = this.state.nodes[Math.floor(Math.random() * this.state.nodes.length)];
      while(destNode.id === startNodeId) {
          destNode = this.state.nodes[Math.floor(Math.random() * this.state.nodes.length)];
      }

      const vehicle: Vehicle = {
          id,
          type,
          edgeId: edge.id,
          progress: Math.random() * 0.5,
          speed: type === VehicleType.DELIVERY_BOT ? 0.024 : 0.016, // Doubled speed
          stopped: false,
          laneOffset: LANE_OFFSET_NORMAL,
          isYielding: false,
          destinationNodeId: destNode.id,
          pathQueue: [],
          rejectedPath: [],
          decisionLabel: null,
          cargoLoad: 100,
          status: 'IDLE',
          lastUpdateTick: 0
      };

      // Initial Path Calculation (Static Knowledge Only - Policy Aware)
      vehicle.pathQueue = this.calculateOptimalRoute(edge.id, vehicle.destinationNodeId, false);
      vehicle.status = 'EN_ROUTE';

      this.state.vehicles.push(vehicle);
  }

  // --- PATHFINDING ENGINE ---
  private calculateOptimalRoute(currentEdgeId: string, targetNodeId: string, useLiveTraffic: boolean): string[] {
      const currentEdge = this.state.edges.find(e => e.id === currentEdgeId);
      if(!currentEdge) return [];

      const costs: Record<string, number> = {};
      const paths: Record<string, string[]> = {};
      const queue: string[] = [currentEdge.to];

      costs[currentEdge.to] = 0;
      paths[currentEdge.to] = [];

      const visited = new Set<string>();

      while(queue.length > 0) {
          queue.sort((a, b) => (costs[a] || Infinity) - (costs[b] || Infinity));
          const nodeId = queue.shift()!;

          if (nodeId === targetNodeId) return paths[nodeId];
          if (visited.has(nodeId)) continue;
          visited.add(nodeId);

          const outgoing = this.state.edges.filter(e => e.from === nodeId);
          for (const edge of outgoing) {
              const targetNode = this.state.nodes.find(n => n.id === edge.to);
              
              // Base Cost: Distance
              let weight = 1;

              // 1. POLICY KNOWLEDGE (Static)
              // This represents known road closures or school zones that are "pre-loaded" into the nav system.
              // This is always active, as per the prompt "governmental policies... already present".
              if (edge.riskReason === 'SCHOOL ZONE') weight += 50; // Hard avoidance
              if (edge.riskReason === 'ROADBLOCK') weight += 999;  // Closed Road

              // 2. LIVE DATA (Dynamic)
              // This represents "continuous updates" based on live sensor data.
              if (useLiveTraffic) {
                  weight += edge.congestionLevel * 15; // Congestion Penalty

                  // Traffic Signal Awareness: High cost for RED lights to encourage green wave routing
                  if (targetNode?.lightState === 'RED') weight += 20; 
                  else if (targetNode?.lightState === 'YELLOW') weight += 5;
              }

              const newCost = (costs[nodeId] || 0) + weight;
              
              if (newCost < (costs[edge.to] || Infinity)) {
                  costs[edge.to] = newCost;
                  paths[edge.to] = [...paths[nodeId], edge.id];
                  queue.push(edge.to);
              }
          }
      }
      return [];
  }

  reset() {
      this.state.vehicles = [];
      this.state.tickCount = 0;
      this.state.timeOfDay = 420; // Reset to 07:00
      this.state.metrics.co2Saved = 0;
      this.state.metrics.congestionAvoided = 0;
      this.state.metrics.onTimeRate = 100;
      
      // Reset Grid
      const { nodes, edges } = createEnterpriseGrid();
      this.state.nodes = nodes;
      this.state.edges = edges;
      
      this.spawnFleet();
      this.state.latestLogs.push({ source: 'SYSTEM', message: 'SIMULATION RESET: Rebooting Logistics Grid...', level: 'info' });
  }

  jumpTime(hour: number) {
      this.state.timeOfDay = hour * 60;
      this.state.latestLogs.push({ 
          source: 'SYSTEM', 
          message: `Simulation Time Jumped to ${hour}:00. Updating Predictive Models...`, 
          level: 'info' 
      });
      // Clear current risks to allow model to rebuild
      this.state.edges.forEach(e => {
          e.predictedRisk = 0.1;
          e.riskReason = null;
      });
      this.updateContextAwareRisks();
  }

  triggerRoadblock() {
      const edge = this.state.edges[Math.floor(Math.random() * this.state.edges.length)];
      edge.congestionLevel = 1.0;
      edge.predictedRisk = 1.0;
      edge.riskReason = "ROADBLOCK";
      this.state.latestLogs.push({ 
          source: 'TRAFFIC_GRID', 
          message: `UNEXPECTED ROADBLOCK Detected at Sector ${edge.id.slice(-5)}.`, 
          level: 'alert' 
      });
      // Force immediate fleet re-optimization
      this.reoptimizeFleet(true); 
  }

  setLayerMode(mode: 'LIVE' | 'PREDICTIVE') {
      this.state.layerMode = mode;
  }

  // --- CONTEXT-AWARE AI ENGINE ---
  private updateContextAwareRisks() {
      const time = this.state.timeOfDay;
      const hour = Math.floor(time / 60);

      let eventActive = false;
      let schoolActive = false;
      let rushHourActive = false;

      // 1. School Run (08:00 - 09:00 AND 15:00 - 16:00)
      if ((hour === 8) || (hour === 15)) schoolActive = true;

      // 2. Rush Hour (09:00 AND 17:00-18:00)
      if (hour === 9 || hour === 17 || hour === 18) rushHourActive = true;

      // 3. Concert/Event (20:00 - 22:00)
      if (hour >= 20 && hour <= 22) eventActive = true;

      let updates = 0;

      this.state.edges.forEach(edge => {
          const targetNode = this.state.nodes.find(n => n.id === edge.to);
          if (!targetNode) return;

          let risk = 0.1;
          let reason: string | null = null;

          // Apply Context Rules
          if (schoolActive && targetNode.zone === 'SCHOOL') {
              risk = 0.9;
              reason = "SCHOOL ZONE";
          } else if (rushHourActive && targetNode.zone === 'COMMERCIAL') {
              risk = 0.8;
              reason = "RUSH HOUR";
          } else if (eventActive && targetNode.zone === 'EVENT_VENUE') {
              risk = 0.95;
              reason = "CONCERT EXIT";
          } else if (edge.congestionLevel > 0.8) {
              risk = 1.0;
              reason = "ROADBLOCK";
          }

          if (risk > edge.predictedRisk) {
              edge.predictedRisk = risk;
              edge.riskReason = reason;
              updates++;
          } else {
              edge.predictedRisk = Math.max(0.1, edge.predictedRisk - 0.05);
              if (edge.predictedRisk < 0.3) edge.riskReason = null;
          }
      });

      if (updates > 2 && this.state.tickCount % 50 === 0) {
           if (schoolActive) this.state.latestLogs.push({ source: 'CONTEXT_AWARENESS', message: 'School Zone Active: Policies updated for child safety.', level: 'warning' });
           if (eventActive) this.state.latestLogs.push({ source: 'CONTEXT_AWARENESS', message: 'Event Crowd Detected: Routing away from stadium.', level: 'alert' });
      }
  }

  // Called frequently to simulate continuous on-board navigation updates
  private reoptimizeFleet(force: boolean = false) {
      let rerouteCount = 0;
      this.state.vehicles.forEach(v => {
          // Only optimize active vehicles
          if (v.status !== 'EN_ROUTE' && v.status !== 'REROUTING') return;

          // Stagger updates to simulate independent on-board computers (or force all if major event)
          if (!force && Math.random() > 0.3) return;

          // Calculate "Live" path considering congestion and traffic lights
          const newPath = this.calculateOptimalRoute(v.edgeId, v.destinationNodeId, true);
          
          if (newPath.length > 0 && JSON.stringify(newPath) !== JSON.stringify(v.pathQueue)) {
              
              // Identify why we changed
              let reason = "TRAFFIC OPTIMIZATION";
              const nextEdgeId = newPath[0];
              const oldNextId = v.pathQueue[0];
              
              const nextEdge = this.state.edges.find(e => e.id === nextEdgeId);
              const oldEdge = this.state.edges.find(e => e.id === oldNextId);
              const targetNode = this.state.nodes.find(n => n.id === oldEdge?.to);

              if (targetNode?.lightState === 'RED') reason = "SIGNAL AVOIDANCE";
              if (oldEdge?.congestionLevel && oldEdge.congestionLevel > 0.5) reason = "CONGESTION DODGE";
              if (oldEdge?.riskReason) reason = oldEdge.riskReason; // School, Event, etc.

              v.rejectedPath = [...v.pathQueue]; 
              v.pathQueue = newPath;
              v.status = 'REROUTING';
              v.decisionLabel = reason; 
              v.lastUpdateTick = this.state.tickCount; // Trigger visual flash
              
              this.state.metrics.co2Saved += 0.4;
              rerouteCount++;
              
              setTimeout(() => { 
                  if(v) {
                      v.status = 'EN_ROUTE'; 
                      v.decisionLabel = null;
                  }
              }, 2000);
          }
      });

      if (rerouteCount > 0) {
          this.state.metrics.congestionAvoided += rerouteCount;
      }
  }

  tick() {
    this.state.tickCount++;
    this.state.latestLogs = [];

    // Advance Time
    this.state.timeOfDay = (this.state.timeOfDay + 5) % 1440;

    // Run AI Context Engine
    this.updateContextAwareRisks();
    
    // Continuous Fleet Optimization
    // Vehicles constantly check for better routes based on "Live Traffic Data"
    if (this.state.tickCount % 10 === 0) this.reoptimizeFleet();

    this.state.metrics.activeVehicles = this.state.vehicles.filter(v => v.status !== 'DELIVERED').length;

    // --- TRAFFIC LIGHT LOGIC ---
    this.state.nodes.forEach(n => {
        if (!n.isWarehouse) {
            n.lightTimer++;
            const cycleTime = 180;
            const phase = n.lightTimer % cycleTime;
            if (phase < 80) n.lightState = 'GREEN';
            else if (phase < 100) n.lightState = 'YELLOW';
            else n.lightState = 'RED';
        }
    });

    this.state.vehicles.forEach(v => {
        if (v.status === 'DELIVERED') return;

        const currentEdge = this.state.edges.find(e => e.id === v.edgeId);
        if (!currentEdge) return;

        // Base speed affected by congestion
        let effectiveSpeed = v.speed * (1 - currentEdge.congestionLevel * 0.9);
        const nextNode = this.state.nodes.find(n => n.id === currentEdge.to);
        
        // Traffic Light Interactions
        if (v.progress > 0.85 && nextNode?.lightState === 'RED') {
            effectiveSpeed = 0;
            v.stopped = true;
        } 
        else if (v.progress > 0.85 && nextNode?.lightState === 'YELLOW') {
             if (Math.random() > 0.5) {
                effectiveSpeed = 0;
                v.stopped = true;
             } else {
                 effectiveSpeed = v.speed * 1.5; // Rush yellow
             }
        }
        else {
            v.stopped = false;
        }

        v.progress += effectiveSpeed;

        if (v.progress >= 1) {
            if (v.pathQueue.length > 0) {
                const nextEdgeId = v.pathQueue.shift();
                if (nextEdgeId) {
                    v.edgeId = nextEdgeId;
                    v.progress = 0;
                }
            } else {
                v.status = 'DELIVERED';
                v.speed = 0;
                v.cargoLoad = 0;
                this.state.metrics.avgDeliveryTime = Math.floor((this.state.metrics.avgDeliveryTime * 9 + 120 + Math.random() * 40) / 10);
                setTimeout(() => {
                    this.state.vehicles = this.state.vehicles.filter(veh => veh.id !== v.id);
                    this.spawnVehicle(v.type, v.id);
                }, 2000);
            }
        }
    });

    return { ...this.state };
  }

  injectAmbulance() { return this.state.vehicles[0]; }
  highlightTrafficLights() {}
  activateAgents() {}
}