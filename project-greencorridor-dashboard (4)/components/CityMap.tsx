import React, { useRef, useEffect } from 'react';
import { SimulationState, VehicleType, Particle } from '../types';
import { MAP_WIDTH, MAP_HEIGHT, COLOR_BG, COLOR_ROAD_ASPHALT, COLOR_ROAD_MARKING, COLOR_VEHICLE_BOT, COLOR_VEHICLE_TRUCK, COLOR_NODE_RED, COLOR_NODE_GREEN, COLOR_NODE_YELLOW, COLOR_NODE_WAREHOUSE, ROAD_WIDTH } from '../constants';

interface CityMapProps {
  state: SimulationState;
}

const CityMap: React.FC<CityMapProps> = ({ state }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const getPos = (edgeId: string, progress: number, offset: number) => {
      const edge = state.edges.find(e => e.id === edgeId);
      if (!edge) return null;
      const n1 = state.nodes.find(n => n.id === edge.from);
      const n2 = state.nodes.find(n => n.id === edge.to);
      if (!n1 || !n2) return null;

      const dx = n2.pos.x - n1.pos.x;
      const dy = n2.pos.y - n1.pos.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      
      const px = n1.pos.x + dx * progress - (dy/len) * offset;
      const py = n1.pos.y + dy * progress + (dx/len) * offset;

      return { x: px, y: py, angle: Math.atan2(dy, dx) };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // --- RENDER LOOP ---
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    // 1. Draw Edges
    ctx.lineCap = 'round';
    state.edges.forEach(edge => {
      const fromNode = state.nodes.find(n => n.id === edge.from);
      const toNode = state.nodes.find(n => n.id === edge.to);
      if (fromNode && toNode) {
        
        // Base Asphalt
        ctx.beginPath();
        ctx.moveTo(fromNode.pos.x, fromNode.pos.y);
        ctx.lineTo(toNode.pos.x, toNode.pos.y);
        ctx.lineWidth = ROAD_WIDTH;
        ctx.strokeStyle = COLOR_ROAD_ASPHALT;
        ctx.stroke();

        // --- PREDICTIVE RISK LAYER ---
        if (state.layerMode === 'PREDICTIVE' && edge.predictedRisk > 0.3) {
            ctx.beginPath();
            ctx.moveTo(fromNode.pos.x, fromNode.pos.y);
            ctx.lineTo(toNode.pos.x, toNode.pos.y);
            ctx.lineWidth = ROAD_WIDTH; 
            
            // Color Coding based on REASON
            let color = '245, 158, 11'; // Amber (Default)
            if (edge.riskReason === 'SCHOOL ZONE') color = '236, 72, 153'; // Pink/Magenta
            if (edge.riskReason === 'EVENT_VENUE' || edge.riskReason === 'CONCERT EXIT') color = '168, 85, 247'; // Purple
            if (edge.riskReason === 'ROADBLOCK') color = '239, 68, 68'; // Red

            const alpha = Math.min(0.6, edge.predictedRisk * 0.7);
            ctx.strokeStyle = `rgba(${color}, ${alpha})`; 
            ctx.stroke();
            
            // Center Line Glow
            ctx.beginPath();
            ctx.moveTo(fromNode.pos.x, fromNode.pos.y);
            ctx.lineTo(toNode.pos.x, toNode.pos.y);
            ctx.lineWidth = 4;
            ctx.strokeStyle = `rgba(${color}, ${edge.predictedRisk})`;
            ctx.shadowColor = `rgb(${color})`;
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.shadowBlur = 0;
            
            // Draw Reason Text on Road
            if (edge.riskReason) {
                const midX = (fromNode.pos.x + toNode.pos.x) / 2;
                const midY = (fromNode.pos.y + toNode.pos.y) / 2;
                ctx.save();
                ctx.translate(midX, midY);
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 11px JetBrains Mono';
                ctx.shadowColor = 'black';
                ctx.shadowBlur = 4;
                ctx.fillText(edge.riskReason, -30, 0);
                ctx.restore();
            }
        }

        // Road Markings
        ctx.beginPath();
        ctx.setLineDash([10, 15]);
        ctx.moveTo(fromNode.pos.x, fromNode.pos.y);
        ctx.lineTo(toNode.pos.x, toNode.pos.y);
        ctx.lineWidth = 1;
        ctx.strokeStyle = COLOR_ROAD_MARKING;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // 2. Draw Active Routes
    state.vehicles.forEach(v => {
        if (v.status === 'EN_ROUTE' || v.status === 'REROUTING') {
            const nextEdgeId = v.pathQueue[0];
            if(nextEdgeId) {
                const edge = state.edges.find(e => e.id === nextEdgeId);
                const n1 = state.nodes.find(n => n.id === edge?.from);
                const n2 = state.nodes.find(n => n.id === edge?.to);
                if (n1 && n2) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(n1.pos.x, n1.pos.y);
                    ctx.lineTo(n2.pos.x, n2.pos.y);
                    ctx.strokeStyle = v.status === 'REROUTING' ? '#4ade80' : 'rgba(14, 165, 233, 0.5)';
                    ctx.lineWidth = v.status === 'REROUTING' ? 4 : 2;
                    ctx.setLineDash(v.status === 'REROUTING' ? [5, 5] : []);
                    ctx.stroke();
                    ctx.restore();
                }
            }
        }
    });

    // 3. Draw Nodes & Traffic Lights
    state.nodes.forEach(node => {
      
      // Draw Context Zones Underneath
      if (node.zone !== 'RESIDENTIAL' && node.zone !== 'INDUSTRIAL') {
          let icon = '';
          let color = '';
          
          if (node.zone === 'SCHOOL') { 
              icon = '🎓'; 
              color = 'rgba(236, 72, 153, 0.15)'; 
          }
          else if (node.label === 'MALL') { 
              icon = '🛍️'; 
              color = 'rgba(59, 130, 246, 0.15)'; 
          }
          else if (node.zone === 'COMMERCIAL') { 
              icon = '🏪'; // Shop
              color = 'rgba(59, 130, 246, 0.1)'; 
          }
          else if (node.zone === 'EVENT_VENUE') { 
              icon = '🏟️'; 
              color = 'rgba(168, 85, 247, 0.15)'; 
          }

          // Zone Area Background
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(node.pos.x, node.pos.y, 55, 0, Math.PI*2);
          ctx.fill();

          ctx.font = '32px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.fillText(icon, node.pos.x, node.pos.y + 15);
      }

      // Warehouse Box
      if (node.isWarehouse) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
          ctx.fillRect(node.pos.x - 30, node.pos.y - 30, 60, 60);
          ctx.strokeStyle = COLOR_NODE_WAREHOUSE;
          ctx.lineWidth = 1;
          ctx.strokeRect(node.pos.x - 30, node.pos.y - 30, 60, 60);
          
          ctx.font = '20px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('📦', node.pos.x, node.pos.y);
      }
      
      if (node.label) {
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 12px JetBrains Mono';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(node.label, node.pos.x, node.pos.y - 25);
      }

      // Traffic Light
      if (!node.isWarehouse) {
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(node.pos.x, node.pos.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.stroke();

          let lightColor = '#334155'; // Off
          if (node.lightState === 'GREEN') lightColor = COLOR_NODE_GREEN;
          else if (node.lightState === 'RED') lightColor = COLOR_NODE_RED;
          else if (node.lightState === 'YELLOW') lightColor = COLOR_NODE_YELLOW;

          ctx.fillStyle = lightColor;
          ctx.beginPath();
          ctx.arc(node.pos.x, node.pos.y, 8, 0, Math.PI * 2);
          ctx.fill();
          
          if (lightColor !== '#334155') {
              ctx.shadowColor = lightColor;
              ctx.shadowBlur = 10;
              ctx.fill();
              ctx.shadowBlur = 0;
          }
      } else {
           ctx.fillStyle = COLOR_NODE_WAREHOUSE;
           ctx.beginPath();
           ctx.arc(node.pos.x, node.pos.y, 6, 0, Math.PI * 2);
           ctx.fill();
      }
    });

    // 4. Draw Fleet
    state.vehicles.forEach(v => {
      const pos = getPos(v.edgeId, v.progress, v.laneOffset);
      if (pos) {
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(pos.angle);

        // Data Update Ripple (Showcase Continuous Learning)
        if (v.lastUpdateTick && state.tickCount - v.lastUpdateTick < 10) {
            ctx.beginPath();
            ctx.arc(0, 0, 20 + (state.tickCount - v.lastUpdateTick)*2, 0, Math.PI*2);
            ctx.strokeStyle = `rgba(56, 189, 248, ${1 - (state.tickCount - v.lastUpdateTick)/10})`;
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Headlights
        ctx.save();
        const gradient = ctx.createRadialGradient(20, 0, 0, 60, 0, 30);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(5, -4);
        ctx.lineTo(60, -15);
        ctx.lineTo(60, 15);
        ctx.lineTo(5, 4);
        ctx.fill();
        ctx.restore();

        // Vehicle Body
        if (v.type === VehicleType.HEAVY_TRUCK) {
            ctx.fillStyle = COLOR_VEHICLE_TRUCK;
            ctx.shadowColor = COLOR_VEHICLE_TRUCK;
            ctx.shadowBlur = 10;
            ctx.fillRect(-10, -5, 20, 10);
            ctx.fillStyle = '#f1f5f9';
            ctx.fillRect(10, -5, 4, 10);
        } else {
            ctx.fillStyle = v.status === 'REROUTING' ? '#4ade80' : COLOR_VEHICLE_BOT;
            ctx.shadowColor = v.status === 'REROUTING' ? '#4ade80' : COLOR_VEHICLE_BOT;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(0, 0, 5, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.restore();

        // Decision Label
        if (v.decisionLabel) {
             ctx.fillStyle = '#fff';
             ctx.font = 'bold 10px sans-serif';
             ctx.shadowColor = 'black';
             ctx.shadowBlur = 4;
             if (v.decisionLabel.includes("SCHOOL")) ctx.fillStyle = '#f472b6';
             if (v.decisionLabel.includes("EVENT")) ctx.fillStyle = '#c084fc';
             if (v.decisionLabel.includes("SIGNAL")) ctx.fillStyle = '#facc15';
             
             ctx.fillText(v.decisionLabel, pos.x + 12, pos.y - 12);
             ctx.shadowBlur = 0;
        }
      }
    });

  }, [state]);

  return (
    <div className="relative border border-gray-700 rounded-xl overflow-hidden shadow-2xl bg-gray-900/80 backdrop-blur-md">
      <canvas
        ref={canvasRef}
        width={MAP_WIDTH}
        height={MAP_HEIGHT}
        className="w-full h-auto block"
      />
      {/* View Mode Indicator */}
      <div className="absolute bottom-4 left-4 bg-black/80 px-3 py-1 rounded text-xs border border-gray-700 font-mono text-white flex gap-4">
          <span>TIME: <span className="text-blue-400">{Math.floor(state.timeOfDay / 60).toString().padStart(2, '0')}:{Math.floor(state.timeOfDay % 60).toString().padStart(2, '0')}</span></span>
          <span>LAYER: <span className={state.layerMode === 'PREDICTIVE' ? 'text-amber-400' : 'text-green-400'}>{state.layerMode}</span></span>
      </div>

      {/* On-Map Legend Overlay */}
      <div className="absolute top-4 right-4 bg-gray-900/90 border border-gray-700 rounded-lg p-4 shadow-xl backdrop-blur-md w-48">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 border-b border-gray-800 pb-2">Traffic Key</h3>
          <div className="space-y-2 text-xs text-gray-300 font-mono">
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-pink-500/30 border border-pink-500"></div>
                    <span>School Zone</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-purple-500/30 border border-purple-500"></div>
                    <span>Event Zone</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-amber-500/30 border border-amber-500"></div>
                    <span>Risk/Congestion</span>
                </div>
                <div className="h-px bg-gray-800 my-2"></div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-2 rounded-sm bg-purple-500"></div>
                    <span>Heavy Truck</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-400"></div>
                    <span>Express Bot</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full border border-sky-400"></div>
                    <span className="text-[10px] text-sky-400">Live Data Pulse</span>
                </div>
                <div className="h-px bg-gray-800 my-2"></div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500 border border-green-400 shadow-[0_0_5px_rgba(34,197,94,0.5)]"></div>
                    <span>Signal Active</span>
                </div>
          </div>
      </div>
    </div>
  );
};

export default CityMap;