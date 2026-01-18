import React, { useEffect, useRef } from 'react';
import type { LogEntry } from '../types';
import { Terminal as TerminalIcon, Circle } from 'lucide-react';

interface TerminalProps {
  logs: LogEntry[];
}

const Terminal: React.FC<TerminalProps> = ({ logs }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'error': return 'text-red-500';
      case 'warning': return 'text-yellow-400';
      case 'success': return 'text-green-400';
      case 'system': return 'text-purple-400 font-bold';
      default: return 'text-slate-300';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-700 rounded-lg overflow-hidden shadow-2xl">
      <div className="bg-slate-800 px-4 py-2 flex items-center justify-between border-b border-slate-700">
        <div className="flex items-center gap-2">
          <TerminalIcon size={16} className="text-slate-400" />
          <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">System Logs // Stream</span>
        </div>
        <div className="flex gap-1.5">
          <Circle size={8} className="fill-red-500 text-red-500" />
          <Circle size={8} className="fill-yellow-500 text-yellow-500" />
          <Circle size={8} className="fill-green-500 text-green-500" />
        </div>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 p-4 overflow-y-auto font-mono text-sm bg-black/50 terminal-scroll"
      >
        {logs.length === 0 && (
          <div className="text-slate-600 italic">Waiting for process initiation...</div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="mb-1 break-words opacity-90 hover:opacity-100 transition-opacity">
            <span className="text-slate-500 mr-2">[{log.timestamp}]</span>
            <span className={`${getLevelColor(log.level)}`}>
              {levelPrefix(log.level)} {log.message}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const levelPrefix = (level: string) => {
    switch(level) {
        case 'info': return 'ℹ';
        case 'success': return '✔';
        case 'warning': return '⚠';
        case 'error': return '✖';
        case 'system': return '⚡';
        default: return '';
    }
}

export default Terminal;
