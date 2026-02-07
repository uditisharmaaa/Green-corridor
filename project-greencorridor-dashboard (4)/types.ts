export enum VehicleType {
  CIVILIAN = 'CIVILIAN',
  DELIVERY_BOT = 'DELIVERY_BOT', // Express
  HEAVY_TRUCK = 'HEAVY_TRUCK',   // Bulk
  AMBULANCE = 'AMBULANCE'
}

export interface Coordinates {
  x: number;
  y: number;
}

export type ZoneType = 'INDUSTRIAL' | 'RESIDENTIAL' | 'SCHOOL' | 'COMMERCIAL' | 'EVENT_VENUE';

export type TrafficLightState = 'GREEN' | 'YELLOW' | 'RED' | 'GREEN_WAVE';

export interface Node {
  id: string;
  pos: Coordinates;
  lightState: TrafficLightState;
  lightTimer: number; // Internal timer for cycle switching
  zone: ZoneType;
  isWarehouse?: boolean;
  label?: string; // Display label (e.g. "Store 1")
}

export interface Edge {
  id: string;
  from: string;
  to: string;
  congestionLevel: number; // 0.0 to 1.0 (Real-time)
  predictedRisk: number;   // 0.0 to 1.0 (AI Prediction)
  riskReason: string | null; // Why is the risk high? (e.g., "School Run")
  baseSpeed: number;
}

export interface Vehicle {
  id: string;
  type: VehicleType;
  edgeId: string;
  progress: number;
  speed: number;
  stopped: boolean;
  laneOffset: number;
  isYielding: boolean;
  destinationNodeId: string;
  pathQueue: string[]; 
  rejectedPath: string[]; 
  decisionLabel: string | null; 
  cargoLoad: number; 
  status: 'IDLE' | 'EN_ROUTE' | 'REROUTING' | 'DELIVERED';
  lastUpdateTick?: number; // Visual flash when live data is received
}

export interface LogEntry {
  id: string;
  timestamp: string;
  source: 'SYSTEM' | 'FLEET_AI' | 'TRAFFIC_GRID' | 'CONTEXT_AWARENESS';
  message: string;
  level: 'info' | 'warning' | 'alert' | 'success';
}

export interface FleetMetrics {
  activeVehicles: number;
  avgDeliveryTime: number; 
  congestionAvoided: number; 
  efficiencyScore: number; 
  co2Saved: number; 
  onTimeRate: number; 
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; 
  color: string;
}

export interface SimulationState {
  nodes: Node[];
  edges: Edge[];
  vehicles: Vehicle[];
  emergencyActive: boolean;
  tickCount: number;
  timeOfDay: number; // Minutes from 00:00 (0-1440)
  hospitalNodeId: string;
  latestLogs: { source: LogEntry['source'], message: string, level: LogEntry['level'] }[];
  metrics: FleetMetrics;
  layerMode: 'LIVE' | 'PREDICTIVE'; 
}