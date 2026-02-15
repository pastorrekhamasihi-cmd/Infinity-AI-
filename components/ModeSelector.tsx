import React from 'react';
import { OperationalMode } from '../types';
import { BrainCircuit, BookOpen, Search, Lightbulb, PenTool, Sparkles, Zap, Image as ImageIcon } from 'lucide-react';
import { MODE_DESCRIPTIONS } from '../constants';

interface ModeSelectorProps {
  currentMode: OperationalMode;
  onSelectMode: (mode: OperationalMode) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({ currentMode, onSelectMode, isOpen, onClose }) => {
  if (!isOpen) return null;

  const modes = [
    { mode: OperationalMode.DEFAULT, icon: Zap, color: 'text-yellow-400', border: 'border-yellow-500/50', glow: 'shadow-yellow-500/20' },
    { mode: OperationalMode.THINKING, icon: BrainCircuit, color: 'text-purple-400', border: 'border-purple-500/50', glow: 'shadow-purple-500/20' },
    { mode: OperationalMode.DEEP_RESEARCH, icon: BookOpen, color: 'text-blue-400', border: 'border-blue-500/50', glow: 'shadow-blue-500/20' },
    { mode: OperationalMode.WEB_SEARCH, icon: Search, color: 'text-emerald-400', border: 'border-emerald-500/50', glow: 'shadow-emerald-500/20' },
    { mode: OperationalMode.STUDY_LEARN, icon: Lightbulb, color: 'text-orange-400', border: 'border-orange-500/50', glow: 'shadow-orange-500/20' },
    { mode: OperationalMode.CREATIVE, icon: PenTool, color: 'text-pink-400', border: 'border-pink-500/50', glow: 'shadow-pink-500/20' },
    { mode: OperationalMode.IMAGE_GEN, icon: ImageIcon, color: 'text-cyan-400', border: 'border-cyan-500/50', glow: 'shadow-cyan-500/20' },
  ];

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      {/* Increased Width (w-96), Rounded-2xl, Positioned absolutely relative to the header trigger */}
      <div className="absolute top-16 left-0 z-50 w-80 md:w-96 animate-scaleIn origin-top-left">
        <div className="glass-panel rounded-2xl p-2 shadow-2xl shadow-black/50 border border-white/10">
          <div className="text-[10px] font-bold text-slate-500 px-4 py-3 uppercase tracking-widest border-b border-white/5 flex items-center gap-2">
            <Sparkles size={12} />
            Select Mode
          </div>
          
          <div className="p-2 space-y-1 max-h-[60vh] overflow-y-auto custom-scrollbar">
            {modes.map((item) => {
              const Icon = item.icon;
              const isSelected = currentMode === item.mode;
              return (
                <button
                  key={item.mode}
                  onClick={() => {
                    onSelectMode(item.mode);
                    onClose();
                  }}
                  className={`group w-full flex items-start gap-4 p-3.5 rounded-xl transition-all duration-200 border text-left ${
                    isSelected 
                      ? `bg-white/10 ${item.border} ${item.glow} shadow-[0_0_15px_-3px_rgba(0,0,0,0.3)]` 
                      : 'border-transparent hover:bg-white/5 hover:border-white/5'
                  }`}
                >
                  <div className={`p-2.5 rounded-lg bg-black/40 shadow-inner flex items-center justify-center ${isSelected ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>
                    <Icon size={20} className={isSelected ? item.color : ''} />
                  </div>
                  <div>
                    <div className={`text-sm font-semibold tracking-wide ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                      {item.mode}
                    </div>
                    <div className="text-[11px] text-slate-500 leading-relaxed mt-0.5 font-medium group-hover:text-slate-400">
                      {MODE_DESCRIPTIONS[item.mode].substring(0, 50)}...
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};