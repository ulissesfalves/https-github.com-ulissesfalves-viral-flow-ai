import React from 'react';
import type { ScriptData, CritiqueResult } from '../types';
import { FileText, MessageSquare, AlertTriangle } from 'lucide-react';

interface ScriptViewProps {
  script: ScriptData | null;
  critique: CritiqueResult | null;
}

const ScriptView: React.FC<ScriptViewProps> = ({ script, critique }) => {
  if (!script) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-500 border border-slate-800 rounded-lg bg-slate-900/50 p-8">
        <FileText size={48} className="mb-4 opacity-20" />
        <p>No script generated yet.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-4 overflow-y-auto pr-2 terminal-scroll">
      
      {/* Critique Card */}
      {critique && (
        <div className={`p-4 rounded-lg border ${critique.score >= 80 ? 'bg-green-950/30 border-green-800' : 'bg-yellow-950/30 border-yellow-800'} animate-fade-in`}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <MessageSquare size={16} /> Viral Critic Assessment
            </h3>
            <span className={`text-xl font-bold ${critique.score >= 80 ? 'text-green-400' : 'text-yellow-400'}`}>
              {critique.score}/100
            </span>
          </div>
          <p className="text-sm text-slate-300">{critique.feedback}</p>
        </div>
      )}

      {/* Script Content */}
      <div className="bg-slate-800/50 rounded-lg border border-slate-700 p-6">
        <h2 className="text-xl font-bold text-white mb-1">{script.title}</h2>
        <div className="text-xs text-purple-400 mb-6 uppercase tracking-widest font-mono">Current Draft</div>
        
        <div className="space-y-4">
          {(script.scenes || []).length > 0 ? (
             (script.scenes || []).map((scene) => (
              <div key={scene.id} className="flex gap-4 group">
                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-mono text-slate-400 flex-shrink-0 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                  {scene.id}
                </div>
                <div className="flex-1">
                  <p className="text-slate-200 leading-relaxed mb-2 font-medium">"{scene.text}"</p>
                  <div className="text-xs text-slate-500 bg-slate-900/50 p-2 rounded border border-slate-800 font-mono">
                    <span className="text-purple-400">PROMPT:</span> {scene.visualPrompt}
                  </div>
                </div>
              </div>
            ))
          ) : (
             <div className="text-slate-500 text-sm italic py-4">
               No scenes detected in the generated output. Check the logs for details.
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScriptView;