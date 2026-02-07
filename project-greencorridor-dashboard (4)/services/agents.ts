import { Edge, Node, Vehicle, VehicleType } from '../types';

/**
 * TrafficAgent: Responsible for Route Optimization and Signal Preemption (Green Wave)
 */
export class TrafficAgent {
  
  /**
   * Calculates the shortest path using Breadth-First Search
   */
  calculateEmergencyRoute(startEdgeId: string, targetNodeId: string, edges: Edge[]): string[] {
    const startEdge = edges.find(e => e.id === startEdgeId);
    if (!startEdge) return [];

    const queue: { nodeId: string; path: string[] }[] = [{ nodeId: startEdge.to, path: [] }];
    const visited = new Set<string>();
    visited.add(startEdge.to);

    while (queue.length > 0) {
      const { nodeId, path } = queue.shift()!;
      if (nodeId === targetNodeId) {
        return path;
      }

      const outgoing = edges.filter(e => e.from === nodeId);
      for (const edge of outgoing) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          queue.push({ nodeId: edge.to, path: [...path, edge.id] });
        }
      }
    }
    return [];
  }

  /**
   * Helper to identify which nodes need to change for a given set of active route edges.
   */
  getNodesForRoute(nodes: Node[], edges: Edge[], routeEdgeIds: string[]): string[] {
    const affectedNodeIds = new Set<string>();
    routeEdgeIds.forEach(edgeId => {
      const edge = edges.find(e => e.id === edgeId);
      if (edge) {
        affectedNodeIds.add(edge.to); // The light at the end of the edge
      }
    });
    return Array.from(affectedNodeIds);
  }
}

/**
 * LogisticsAgent: Responsible for Fleet Management and Collision Avoidance
 */
export class LogisticsAgent {
  
  /**
   * Enforce Clearance: Continuously checks vehicles. 
   * Updates `isYielding` status for vehicles in the ambulance's immediate path AND cross traffic.
   */
  enforceClearance(vehicles: Vehicle[], fullRoute: string[], ambulanceEdgeId: string, ambulanceProgress: number, allEdges: Edge[]) {
    const currentIndex = fullRoute.indexOf(ambulanceEdgeId);
    
    // 1. Identify critical intersections (nodes) along the future path
    const criticalNodes = new Set<string>();
    
    if (currentIndex !== -1) {
        // Look ahead distance to clear intersections before arrival
        const lookAhead = 4; 
        
        // Check current edge target
        const currentEdge = allEdges.find(e => e.id === ambulanceEdgeId);
        if (currentEdge) criticalNodes.add(currentEdge.to);

        // Check future edges
        for (let i = 1; i <= lookAhead; i++) {
            const edgeId = fullRoute[currentIndex + i];
            if (edgeId) {
                const edge = allEdges.find(e => e.id === edgeId);
                if (edge) {
                    criticalNodes.add(edge.to); // Intersection vehicle is entering
                }
            }
        }
    }

    // 2. Find ALL edges that feed into these critical nodes (Cross Traffic + Direct Path)
    const criticalEdges = new Set<string>();
    allEdges.forEach(edge => {
        if (criticalNodes.has(edge.to)) {
            criticalEdges.add(edge.id);
        }
    });

    vehicles.forEach(v => {
      // Ambulance is exempt
      if (v.type === VehicleType.AMBULANCE) return;

      let shouldYield = false;

      // If vehicle is on a critical edge (approaching a critical intersection)
      if (criticalEdges.has(v.edgeId)) {
        shouldYield = true;

        // Optimization: If on the SAME edge as ambulance, but BEHIND it, don't yield.
        // This allows traffic to resume immediately behind the ambulance.
        if (v.edgeId === ambulanceEdgeId && v.progress < ambulanceProgress) {
            shouldYield = false;
        }
      }

      v.isYielding = shouldYield;
    });
  }

  /**
   * Resumes fleet operations for all (Force clear yielding state)
   */
  resumeFleet(vehicles: Vehicle[]) {
    vehicles.forEach(v => {
      if (v.type === VehicleType.DELIVERY_BOT || v.type === VehicleType.CIVILIAN) {
        v.isYielding = false;
      }
    });
  }
}