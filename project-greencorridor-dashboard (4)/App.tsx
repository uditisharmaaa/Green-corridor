import React, { useState, useEffect, useRef } from 'react';
import CityMap from './components/CityMap';
import LogConsole from './components/LogConsole';
import VisionFeed from './components/VisionFeed';
import { SimulationEngine } from './services/simulationService';
import { LogEntry } from './types';
import { TICK_RATE_MS } from './constants';
import { RotateCcw, Box, TrendingUp, AlertTriangle, BarChart3, Leaf, Layers, ShieldCheck, Timer, Clock, School, Building2, Music } from 'lucide-react';

const App: React.FC = () => {
  const engineRef = useRef<SimulationEngine>(new SimulationEngine());
  const [simulationState, setSimulationState] = useState(engineRef.current.state);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const addLog = (source: LogEntry['source'], message: string, level: LogEntry['level'] = 'info') => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false, minute:'2-digit', second:'2-digit' }),
      source,
      message,
      level
    };
    setLogs(prev => [...prev.slice(-49), newLog]);
  };

  useEffect(() => {
    let interval: number;
    if (isRunning) {
      interval = window.setInterval(() => {
        const newState = engineRef.current.tick();
        if (newState.latestLogs && newState.latestLogs.length > 0) {
            newState.latestLogs.forEach(log => {
                addLog(log.source, log.message, log.level);
            });
        }
        setSimulationState({ ...newState });
      }, TICK_RATE_MS);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const setLayer = (mode: 'LIVE' | 'PREDICTIVE') => {
      engineRef.current.setLayerMode(mode);
      setSimulationState({ ...engineRef.current.state });
  };

  const jumpToTime = (hour: number) => {
      engineRef.current.jumpTime(hour);
      setSimulationState({ ...engineRef.current.state });
  }

  const triggerRoadblock = () => {
      engineRef.current.triggerRoadblock();
  }
  
  const handleReset = () => {
      setIsRunning(false);
      engineRef.current.reset();
      setSimulationState({ ...engineRef.current.state });
  }

  const formatTime = (minutes: number) => {
      const h = Math.floor(minutes / 60).toString().padStart(2, '0');
      const m = Math.floor(minutes % 60).toString().padStart(2, '0');
      return `${h}:${m}`;
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-gray-100 font-sans selection:bg-blue-500/30">
        
        {/* Enterprise Header */}
        <header className="border-b border-gray-800 bg-[#0f172a]/90 backdrop-blur sticky top-0 z-50">
            <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.5)]">
                        <Box className="text-white w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="font-bold text-lg tracking-tight text-white leading-none">GreenCorridor <span className="text-blue-500">AI</span></h1>
                        <span className="text-[10px] text-gray-400 font-mono tracking-widest uppercase">Context-Aware Routing</span>
                    </div>
                </div>
                
                <div className="flex items-center gap-6">
                    <div className="flex gap-4">
                        <MetricPill label="Simulated Time" value={formatTime(simulationState.timeOfDay)} color="text-white" />
                        <MetricPill label="Context Engine" value="ONLINE" color="text-green-400" />
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={handleReset}
                            className="flex items-center gap-2 px-4 py-1.5 rounded text-xs font-bold border border-gray-600 text-gray-300 hover:bg-gray-800 hover:text-white transition-all"
                        >
                            <RotateCcw className="w-3 h-3" /> RESET
                        </button>
                        <button 
                            onClick={() => setIsRunning(!isRunning)}
                            className={`px-4 py-1.5 rounded text-xs font-bold border transition-all ${isRunning ? 'border-red-500 text-red-500 hover:bg-red-500/10 shadow-[0_0_10px_rgba(239,68,68,0.2)]' : 'border-green-500 text-green-500 hover:bg-green-500/10 shadow-[0_0_10px_rgba(34,197,94,0.2)]'}`}
                        >
                            {isRunning ? 'PAUSE' : 'RUN SIMULATION'}
                        </button>
                    </div>
                </div>
            </div>
        </header>

        <main className="max-w-[1600px] mx-auto p-6 grid grid-cols-12 gap-6">
            
            {/* Left Sidebar: KPI Metrics & Controls */}
            <div className="col-span-12 lg:col-span-3 space-y-6">
                
                {/* Primary Metrics Card */}
                <div className="bg-[#1e293b]/50 border border-gray-700 rounded-xl p-5 shadow-lg backdrop-blur-sm">
                    <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" /> Operational Efficiency
                    </h2>
                    
                    <div className="grid grid-cols-2 gap-4">
                         <KPICard 
                            label="CO2 Offset" 
                            value={`${simulationState.metrics.co2Saved.toFixed(1)}kg`} 
                            icon={<Leaf className="w-4 h-4 text-green-500" />} 
                            highlight
                        />
                         <KPICard 
                            label="Reliability" 
                            value={`${simulationState.metrics.onTimeRate.toFixed(1)}%`} 
                            icon={<ShieldCheck className="w-4 h-4 text-cyan-400" />} 
                            highlight
                        />
                        <KPICard 
                            label="Avg Delivery" 
                            value={`${simulationState.metrics.avgDeliveryTime}s`} 
                            trend="-8s" 
                            icon={<Timer className="w-4 h-4 text-blue-400" />} 
                        />
                         <KPICard 
                            label="Smart Reroutes" 
                            value={simulationState.metrics.congestionAvoided.toString()} 
                            icon={<AlertTriangle className="w-4 h-4 text-orange-400" />} 
                        />
                    </div>
                </div>

                {/* Scenario Actions */}
                <div className="bg-[#1e293b]/50 border border-gray-700 rounded-xl p-5 shadow-lg">
                    <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Context Simulation</h2>
                    
                    <div className="grid grid-cols-3 gap-2 mb-4">
                         <button onClick={() => jumpToTime(8)} className="p-2 bg-pink-900/30 border border-pink-700 rounded hover:bg-pink-800/50 flex flex-col items-center gap-1 group">
                             <School className="w-4 h-4 text-pink-400 group-hover:scale-110 transition-transform" />
                             <span className="text-[9px] text-pink-200">School Run</span>
                         </button>
                         <button onClick={() => jumpToTime(17)} className="p-2 bg-blue-900/30 border border-blue-700 rounded hover:bg-blue-800/50 flex flex-col items-center gap-1 group">
                             <Building2 className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                             <span className="text-[9px] text-blue-200">Rush Hour</span>
                         </button>
                         <button onClick={() => jumpToTime(21)} className="p-2 bg-purple-900/30 border border-purple-700 rounded hover:bg-purple-800/50 flex flex-col items-center gap-1 group">
                             <Music className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                             <span className="text-[9px] text-purple-200">Concert</span>
                         </button>
                    </div>

                    <div className="space-y-3">
                         <button 
                            onClick={triggerRoadblock}
                            className="w-full flex items-center justify-between p-3 bg-red-900/20 border border-red-900/50 hover:border-red-500 hover:bg-red-900/40 rounded-lg text-red-200 text-xs font-mono transition-all group"
                        >
                            <span>TRIGGER ROADBLOCK</span>
                            <AlertTriangle className="w-4 h-4 group-hover:animate-bounce" />
                        </button>
                        
                         {/* View Toggles */}
                        <div className="flex bg-gray-900 rounded-lg p-1 border border-gray-800">
                            <button 
                                onClick={() => setLayer('LIVE')}
                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded text-[10px] font-bold transition-all ${simulationState.layerMode === 'LIVE' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                                <Box className="w-3 h-3" /> LIVE
                            </button>
                            <button 
                                onClick={() => setLayer('PREDICTIVE')}
                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded text-[10px] font-bold transition-all ${simulationState.layerMode === 'PREDICTIVE' ? 'bg-amber-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                                <Layers className="w-3 h-3" /> PREDICTION
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mini Vision Feed */}
                <div className="border border-gray-800 rounded-xl overflow-hidden shadow-lg">
                    <div className="bg-gray-900 px-3 py-2 border-b border-gray-800 flex justify-between items-center">
                        <span className="text-[10px] font-mono text-gray-500">LIDAR FEED [LIVE]</span>
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.8)]"></div>
                    </div>
                    <VisionFeed simulationState={simulationState} onEmergencyDetected={() => {}} />
                </div>

            </div>

            {/* Center: Main Visualization */}
            <div className="col-span-12 lg:col-span-9 flex flex-col gap-6 h-[800px]">
                <CityMap state={simulationState} />
                <div className="flex-1 min-h-0">
                    <LogConsole logs={logs} />
                </div>
            </div>

        </main>
    </div>
  );
};

// Subcomponents for cleaner code
const MetricPill = ({ label, value, color }: { label: string, value: string, color: string }) => (
    <div className="flex flex-col items-end leading-none">
        <span className="text-[10px] text-gray-500 font-mono">{label}</span>
        <span className={`text-xs font-bold font-mono ${color}`}>{value}</span>
    </div>
);

const KPICard = ({ label, value, trend, icon, highlight }: { label: string, value: string, trend?: string, icon: React.ReactNode, highlight?: boolean }) => (
    <div className={`p-3 rounded-lg border transition-all ${highlight ? 'bg-green-900/10 border-green-900/50 shadow-[0_0_15px_rgba(20,83,45,0.2)]' : 'bg-gray-900/50 border-gray-800'}`}>
        <div className="flex justify-between items-start mb-2">
            <span className="text-[10px] text-gray-500 uppercase">{label}</span>
            {icon}
        </div>
        <div className="flex items-end gap-2">
            <span className={`text-xl font-bold tracking-tight ${highlight ? 'text-green-100' : 'text-white'}`}>{value}</span>
            {trend && <span className={`text-[10px] font-mono mb-1 ${trend.startsWith('+') ? 'text-green-500' : 'text-green-500'}`}>{trend}</span>}
        </div>
    </div>
);

export default App;