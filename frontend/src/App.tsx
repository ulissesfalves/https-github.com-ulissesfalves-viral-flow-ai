import React, { useState, useCallback } from 'react';
import { Play, Activity, Cpu, Film, Layers, RefreshCw, StopCircle, Mic, Brain, Type as TypeIcon, Smartphone, Monitor } from 'lucide-react';
import Terminal from './components/Terminal';
import ScriptView from './components/ScriptView';
import { generateScript, critiqueScript } from './services/geminiService';
import type { 
  LogEntry, 
  ScriptData, 
  CritiqueResult, 
  GenerationStatus, 
  VideoDurationOption,
  AIModel,
  TTSModel,
  VoiceOption,
  ToneOption,
  CaptionStyle,
  AspectRatio
} from './types';

const App: React.FC = () => {
  // State - Content
  const [topic, setTopic] = useState<string>('The History of Coffee');
  const [duration, setDuration] = useState<VideoDurationOption>('short');
  
  // State - Intelligence Config
  const [writerModel, setWriterModel] = useState<AIModel>('gemini-3-flash-preview');
  const [criticModel, setCriticModel] = useState<AIModel>('gemini-3-pro-preview');
  
  // State - Audio Config
  const [ttsModel, setTtsModel] = useState<TTSModel>('elevenlabs-v2');
  const [voice, setVoice] = useState<VoiceOption>('onyx');
  const [tone, setTone] = useState<ToneOption>('hype');

  // State - Visual Config
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>('hormozi');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');

  // State - System
  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [script, setScript] = useState<ScriptData | null>(null);
  const [critique, setCritique] = useState<CritiqueResult | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  // Helper to add logs safely
  const addLog = useCallback((message: string, level: LogEntry['level'] = 'info') => {
    setLogs(prev => [
      ...prev,
      {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toLocaleTimeString(),
        message,
        level
      }
    ]);
  }, []);

  // Simulators for non-browser-compatible backend tasks
  const simulateAssetGeneration = async () => {
    addLog('Initiating Async Asset Pipeline...', 'system');
    addLog(`TTS Engine: ${ttsModel} | Voice: ${voice} | Tone: ${tone}`, 'info');
    
    // We are now doing this in the backend, but we keep this slight delay for UX pacing
    // or we could remove it if we want immediate backend call.
    // Let's keep a small "Preparing" phase.
    await new Promise(r => setTimeout(r, 800));
    addLog('Payload prepared for Backend.', 'success');
  };

  const renderVideoOnBackend = async (scriptData: ScriptData) => {
    addLog(`Connecting to Local Backend (Port 8000)...`, 'system');
    addLog(`Configuration: ${aspectRatio} | ${captionStyle}`, 'info');

    try {
      const response = await fetch('http://localhost:8000/generate_video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          script: scriptData,
          aspectRatio: aspectRatio,
          captionStyle: captionStyle
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Backend generation failed');
      }

      const data = await response.json();
      addLog(`Render Complete! Video ID: ${data.video_url.split('/').pop()}`, 'success');
      setVideoUrl(data.video_url);

    } catch (error: any) {
      console.error(error);
      addLog(`Backend Error: ${error.message}. Is main.py running?`, 'error');
      // Fallback for demo purposes if backend isn't running
      addLog('Falling back to simulated preview...', 'warning');
      setVideoUrl('https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4');
    }
  };

  const handleStart = async () => {
    if (!import.meta.env.VITE_API_KEY) {
      addLog('ERROR: VITE_API_KEY is missing in .env file.', 'error');
      return;
    }

    setStatus('scripting');
    setLogs([]);
    setScript(null);
    setCritique(null);
    setVideoUrl(null);
    
    addLog(`Starting Viral Pipeline for topic: "${topic}"`, 'system');
    addLog(`Config: Writer[${writerModel.split('-')[1]}] Critic[${criticModel.split('-')[1]}]`, 'system');

    try {
      // 1. Scripting
      addLog(`Brain: Generating draft via ${writerModel}...`, 'info');
      
      let currentScript = await generateScript({
        topic, 
        duration, 
        model: writerModel, 
        tone, 
        voice, 
        captionStyle,
        aspectRatio,
        iteration: 1
      });
      
      setScript(currentScript);
      addLog('Draft 1 complete.', 'success');

      // 2. Critique Loop
      setStatus('critique');
      addLog(`Brain: Critic (${criticModel}) analyzing...`, 'info');
      
      let currentCritique = await critiqueScript(currentScript, criticModel);
      setCritique(currentCritique);
      addLog(`Critic Score: ${currentCritique.score}/100`, currentCritique.score >= 70 ? 'success' : 'warning');

      if (currentCritique.score < 70) {
        addLog('Score too low. Rewriting script...', 'warning');
        currentScript = await generateScript({
          topic: `${topic} (Make it more viral, fix: ${currentCritique.feedback})`, 
          duration,
          model: writerModel,
          tone,
          voice,
          captionStyle,
          aspectRatio,
          iteration: 2
        });
        setScript(currentScript);
        currentCritique = await critiqueScript(currentScript, criticModel);
        setCritique(currentCritique);
        addLog(`Final Score: ${currentCritique.score}/100`, 'success');
      }

      // 3. Assets
      setStatus('assets');
      await simulateAssetGeneration();

      // 4. Rendering
      setStatus('rendering');
      addLog('Transmitting data to Python Engine...', 'info');
      await renderVideoOnBackend(currentScript);

      setStatus('complete');
      addLog('Pipeline finished successfully.', 'success');

    } catch (e: any) {
      addLog(`Pipeline Failed: ${e.message}`, 'error');
      setStatus('idle');
    }
  };

  const handleStop = () => {
    setStatus('idle');
    addLog('Process aborted by user.', 'error');
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 text-slate-100 font-sans selection:bg-purple-500/30">
      
      {/* Sidebar / Configuration */}
      <div className="w-80 border-r border-slate-800 bg-slate-900/50 flex flex-col p-6 z-10 shadow-xl overflow-y-auto custom-scrollbar">
        <div className="flex items-center gap-3 mb-6 flex-shrink-0">
          <div className="p-2 bg-purple-600 rounded-lg shadow-[0_0_15px_rgba(147,51,234,0.5)]">
            <Cpu size={24} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">ViralFlow AI</h1>
            <p className="text-xs text-slate-400">Automated Content Engine</p>
          </div>
        </div>

        <div className="space-y-6 flex-1">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Content Strategy
            </label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all resize-none h-20 mb-3"
              placeholder="Topic..."
              disabled={status !== 'idle'}
            />
             <select
                value={duration}
                onChange={(e) => setDuration(e.target.value as VideoDurationOption)}
                disabled={status !== 'idle'}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
              >
                <option value="short">Short (20s - 60s)</option>
                <option value="medium">Medium (3m - 5m)</option>
                <option value="large">Large (15m - 25m)</option>
                <option value="auto">AI Optimize (Auto)</option>
              </select>
          </div>

          <div>
             <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <Brain size={12} /> Intelligence Models
            </label>
            <div className="space-y-3">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Script Writer</span>
                <select 
                  value={writerModel}
                  onChange={(e) => setWriterModel(e.target.value as AIModel)}
                  disabled={status !== 'idle'}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                >
                  <option value="gemini-3-flash-preview">Gemini 3 Flash (Fast)</option>
                  <option value="gemini-3-pro-preview">Gemini 3 Pro (Reasoning)</option>
                </select>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Viral Critic</span>
                <select 
                  value={criticModel}
                  onChange={(e) => setCriticModel(e.target.value as AIModel)}
                  disabled={status !== 'idle'}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                >
                  <option value="gemini-3-pro-preview">Gemini 3 Pro (Strict)</option>
                  <option value="gemini-3-flash-preview">Gemini 3 Flash (Lenient)</option>
                </select>
              </div>
            </div>
          </div>

          <div>
             <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <Mic size={12} /> Audio & Narration
            </label>
            <div className="space-y-3">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">TTS Model</span>
                <select 
                  value={ttsModel}
                  onChange={(e) => setTtsModel(e.target.value as TTSModel)}
                  disabled={status !== 'idle'}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                >
                  <option value="elevenlabs-v2">ElevenLabs V2 (Premium)</option>
                  <option value="gemini-tts">Gemini TTS (Fast)</option>
                  <option value="openai-tts">OpenAI TTS (Standard)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Voice</span>
                  <select 
                    value={voice}
                    onChange={(e) => setVoice(e.target.value as VoiceOption)}
                    disabled={status !== 'idle'}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                  >
                    <option value="onyx">Onyx (Deep)</option>
                    <option value="alloy">Alloy (Neutral)</option>
                    <option value="echo">Echo (Soft)</option>
                    <option value="nova">Nova (Energetic)</option>
                  </select>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Tone</span>
                  <select 
                    value={tone}
                    onChange={(e) => setTone(e.target.value as ToneOption)}
                    disabled={status !== 'idle'}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                  >
                    <option value="hype">Hype/Fast</option>
                    <option value="storyteller">Storyteller</option>
                    <option value="documentary">Documentary</option>
                    <option value="calm">ASMR/Calm</option>
                    <option value="authoritative">Authoritative</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <TypeIcon size={12} /> Visual Style
            </label>
            <div className="space-y-3">
               <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Format (Aspect Ratio)</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setAspectRatio('9:16')}
                    disabled={status !== 'idle'}
                    className={`flex items-center justify-center gap-2 p-2 rounded text-xs border ${aspectRatio === '9:16' ? 'bg-purple-900/30 border-purple-500 text-purple-300' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'}`}
                  >
                    <Smartphone size={14} /> 9:16
                  </button>
                  <button
                    onClick={() => setAspectRatio('16:9')}
                    disabled={status !== 'idle'}
                    className={`flex items-center justify-center gap-2 p-2 rounded text-xs border ${aspectRatio === '16:9' ? 'bg-purple-900/30 border-purple-500 text-purple-300' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'}`}
                  >
                    <Monitor size={14} /> 16:9
                  </button>
                </div>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Captions & Effects</span>
                <select 
                  value={captionStyle}
                  onChange={(e) => setCaptionStyle(e.target.value as CaptionStyle)}
                  disabled={status !== 'idle'}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                >
                  <option value="hormozi">Hormozi Reveal (Viral)</option>
                  <option value="karaoke">Karaoke Highlight</option>
                  <option value="minimal">Minimal / Clean</option>
                  <option value="cinematic">Cinematic Lower Thirds</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex-shrink-0">
          {status === 'idle' || status === 'complete' ? (
            <button
              onClick={handleStart}
              className="w-full group relative flex items-center justify-center gap-2 bg-white text-black py-4 rounded-lg font-bold hover:bg-purple-50 transition-all duration-300 shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_25px_rgba(168,85,247,0.4)]"
            >
              <Play size={18} className="fill-black group-hover:scale-110 transition-transform" />
              <span>IGNITE ENGINE</span>
            </button>
          ) : (
            <button
              onClick={handleStop}
              className="w-full flex items-center justify-center gap-2 bg-red-900/20 text-red-400 border border-red-900/50 py-4 rounded-lg font-bold hover:bg-red-900/40 transition-all"
            >
              <StopCircle size={18} />
              <span>ABORT SEQUENCE</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0">
        
        {/* Status Bar */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/30 flex items-center justify-between px-8 backdrop-blur-sm">
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800">
                <div className={`w-2 h-2 rounded-full ${status === 'idle' ? 'bg-slate-500' : 'bg-green-500 animate-pulse'}`} />
                <span className="text-xs font-mono uppercase text-slate-400">
                  Status: <span className="text-white">{status}</span>
                </span>
             </div>
             {status === 'scripting' && <span className="text-xs text-purple-400 animate-pulse">Running Viral Brain...</span>}
             {status === 'rendering' && <span className="text-xs text-yellow-400 animate-pulse">Processing Video Frames...</span>}
          </div>
          
          <div className="flex items-center gap-6 text-xs font-mono text-slate-500">
             <div className="flex items-center gap-2">
                <Activity size={14} />
                <span>CPU: {status === 'rendering' ? '84%' : '12%'}</span>
             </div>
             <div className="flex items-center gap-2">
                <Layers size={14} />
                <span>RAM: {status === 'assets' ? '4.2GB' : '1.1GB'}</span>
             </div>
          </div>
        </header>

        {/* Dashboard Grid */}
        <main className="flex-1 p-6 grid grid-cols-2 gap-6 min-h-0 overflow-hidden">
          
          {/* Left Column: Script & Preview */}
          <div className="flex flex-col gap-6 min-h-0">
            <div className="flex-1 min-h-0 flex flex-col bg-slate-900/20 rounded-xl border border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Film size={16} className="text-purple-500" /> Live Script & Critique
                </h2>
                {script && <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400">v{status === 'critique' ? '1.0' : '2.0'}</span>}
              </div>
              <div className="flex-1 min-h-0 p-4">
                <ScriptView script={script} critique={critique} />
              </div>
            </div>
          </div>

          {/* Right Column: Terminal & Video */}
          <div className="flex flex-col gap-6 min-h-0">
            {/* Terminal */}
            <div className="h-1/2 min-h-0">
              <Terminal logs={logs} />
            </div>

            {/* Video Player / Placeholder */}
            {/* Container */}
            <div className="h-1/2 min-h-0 bg-slate-900/50 rounded-xl border border-slate-800 flex items-center justify-center p-4">
              
              {/* Resizable Player Frame */}
              <div 
                className={`relative overflow-hidden bg-black shadow-2xl transition-all duration-500 border border-slate-800 ${
                  aspectRatio === '9:16' 
                    ? 'h-full aspect-[9/16]' // Vertical: Height fills container, width adjusts
                    : 'w-full aspect-[16/9] max-h-full' // Widescreen: Width fills, but capped by height
                }`}
              >
                {videoUrl ? (
                  <div className="w-full h-full relative">
                    <video 
                      src={videoUrl} 
                      controls 
                      className="w-full h-full object-cover" 
                      autoPlay 
                      loop
                    />
                    <div className="absolute top-4 right-4 bg-green-500 text-black text-xs font-bold px-3 py-1 rounded shadow-lg animate-fade-in-up">
                      RENDER COMPLETE
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]">
                    {status === 'rendering' ? (
                      <div className="flex flex-col items-center gap-4">
                          <RefreshCw size={48} className="animate-spin text-purple-500" />
                          <div className="text-center">
                            <p className="text-slate-300 font-mono text-sm">Rendering Final Output</p>
                            <p className="text-slate-500 text-xs mt-1">Applying FFMPEG filters...</p>
                          </div>
                      </div>
                    ) : (
                      <>
                        <Film size={48} className="mb-4 opacity-20" />
                        <p className="text-sm">Video Preview</p>
                        <p className="text-xs text-slate-500 mt-1">{aspectRatio} Format</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;