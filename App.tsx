
import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Code, 
  MessageSquare, 
  Sparkles, 
  History, 
  Settings, 
  Plus, 
  ChevronRight,
  PanelLeft,
  Share2,
  Zap,
  CheckCircle2,
  LayoutDashboard,
  CreditCard,
  User as UserIcon,
  ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AIModel, AppMode, Message, ChatSession, Attachment } from './types';
import { geminiOrchestrator } from './services/geminiService';
import { MessageItem } from './components/MessageItem';
import { Sidebar } from './components/Sidebar';
import { InputBox } from './components/InputBox';

type Page = 'chat' | 'dashboard' | 'pricing' | 'admin' | 'settings';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [mode, setMode] = useState<AppMode>(AppMode.CHAT);
  const [currentPage, setCurrentPage] = useState<Page>('chat');
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedModel, setSelectedModel] = useState<AIModel>(AIModel.AUTO);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('omni_sessions');
    if (saved) {
      const parsed = JSON.parse(saved);
      setSessions(parsed);
      if (parsed.length > 0) setCurrentSessionId(parsed[0].id);
    } else {
      createNewSession();
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('omni_sessions', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions, isProcessing]);

  const currentSession = sessions.find(s => s.id === currentSessionId);

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: crypto.randomUUID(),
      title: 'New Chat',
      messages: [],
      createdAt: Date.now(),
      lastModified: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setCurrentPage('chat');
  };

  const executeOrchestration = async (text: string, history: Message[], attachment?: Attachment) => {
    setIsProcessing(true);
    try {
      const { finalAnswer, contributions } = await geminiOrchestrator.orchestrate(
        text, 
        history,
        mode,
        attachment
      );

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: finalAnswer,
        timestamp: Date.now(),
        mode,
        isSynthesized: true,
        modelContributions: contributions
      };

      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          const newMessages = [...s.messages, assistantMessage];
          const newTitle = s.messages.length === 1 ? text.slice(0, 40) + (text.length > 40 ? '...' : '') : s.title;
          return { ...s, messages: newMessages, title: newTitle, lastModified: Date.now() };
        }
        return s;
      }));
    } catch (error) {
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: 'system',
        content: "Operational failure in orchestration engine. Please retry.",
        timestamp: Date.now()
      };
      setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: [...s.messages, errorMessage] } : s));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendMessage = async (text: string, attachment?: Attachment) => {
    if ((!text.trim() && !attachment) || isProcessing || !currentSessionId) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
      mode,
      attachment,
    };

    const updatedHistory = [...(currentSession?.messages || []), userMessage];

    setSessions(prev => prev.map(s => 
      s.id === currentSessionId 
        ? { ...s, messages: updatedHistory, lastModified: Date.now() } 
        : s
    ));

    await executeOrchestration(text, currentSession?.messages || [], attachment);
  };

  const handleRegenerate = async (messageId: string) => {
    if (isProcessing || !currentSessionId || !currentSession) return;

    const msgIndex = currentSession.messages.findIndex(m => m.id === messageId);
    if (msgIndex === -1) return;

    // Find the last user message before this assistant message
    let lastUserMsg: Message | null = null;
    let historyBeforeUser: Message[] = [];

    for (let i = msgIndex - 1; i >= 0; i--) {
      if (currentSession.messages[i].role === 'user') {
        lastUserMsg = currentSession.messages[i];
        historyBeforeUser = currentSession.messages.slice(0, i);
        break;
      }
    }

    if (!lastUserMsg) return;

    // Remove the old assistant message and all messages after it for this regenerate attempt
    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        return {
          ...s,
          messages: s.messages.slice(0, msgIndex),
          lastModified: Date.now()
        };
      }
      return s;
    }));

    await executeOrchestration(lastUserMsg.content, historyBeforeUser, lastUserMsg.attachment);
  };

  const deleteSession = (id: string) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) {
      const remaining = sessions.filter(s => s.id !== id);
      if (remaining.length > 0) setCurrentSessionId(remaining[0].id);
      else createNewSession();
    }
  };

  return (
    <div className="flex h-screen bg-[#09090b] text-zinc-100 overflow-hidden font-sans">
      <Sidebar 
        isOpen={isSidebarOpen} 
        toggle={() => setIsSidebarOpen(!isSidebarOpen)}
        sessions={sessions}
        currentId={currentSessionId}
        onSelect={(id) => { setCurrentSessionId(id); setCurrentPage('chat'); }}
        onDelete={deleteSession}
        onNewChat={createNewSession}
        onPageChange={setCurrentPage}
        activePage={currentPage}
      />

      <main className={`flex-1 flex flex-col relative transition-all duration-300 overflow-hidden`}>
        {/* Header */}
        <header className="h-14 border-b border-zinc-800/50 flex items-center justify-between px-6 bg-[#09090b]/80 backdrop-blur-xl z-20">
          <div className="flex items-center gap-4">
            {!isSidebarOpen && (
              <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-zinc-800 rounded-lg transition-colors">
                <PanelLeft className="w-5 h-5 text-zinc-400" />
              </button>
            )}
            <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              {currentPage === 'chat' && (
                <div className="flex bg-zinc-900 rounded-full p-0.5 gap-0.5 border border-zinc-800">
                  {Object.values(AppMode).map(m => (
                    <button
                      key={m}
                      onClick={() => setMode(m as AppMode)}
                      className={`px-3 py-1 text-[10px] rounded-full transition-all flex items-center gap-1.5 font-bold ${
                        mode === m ? 'bg-zinc-700 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {m.charAt(0).toUpperCase() + m.slice(1)}
                    </button>
                  ))}
                </div>
              )}
              {currentPage !== 'chat' && currentPage.toUpperCase()}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-green-500/5 border border-green-500/20 rounded-full">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] text-green-500 font-bold uppercase tracking-tight">System Optimal</span>
            </div>
            <button className="p-2 hover:bg-zinc-800 rounded-lg transition-colors group">
              <Share2 className="w-5 h-5 text-zinc-500 group-hover:text-indigo-400" />
            </button>
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-black border border-white/20">JD</div>
          </div>
        </header>

        {/* Dynamic Content */}
        <div className="flex-1 overflow-y-auto relative custom-scrollbar">
          <AnimatePresence mode="wait">
            {currentPage === 'chat' ? (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col"
              >
                <div className="flex-1 px-4 py-8">
                  <div className="max-w-4xl mx-auto space-y-10">
                    {currentSession?.messages.length === 0 ? (
                      <WelcomeView mode={mode} onQuickAction={(t) => handleSendMessage(t)} />
                    ) : (
                      currentSession?.messages.map((msg) => (
                        <MessageItem 
                          key={msg.id} 
                          message={msg} 
                          onRegenerate={() => handleRegenerate(msg.id)}
                        />
                      ))
                    )}
                    {isProcessing && <ProcessingIndicator />}
                    <div ref={messagesEndRef} className="h-32" />
                  </div>
                </div>

                <div className="sticky bottom-0 p-4 sm:p-8 bg-gradient-to-t from-[#09090b] via-[#09090b] to-transparent pointer-events-none">
                  <div className="max-w-4xl mx-auto pointer-events-auto">
                    <InputBox 
                      onSend={handleSendMessage} 
                      isProcessing={isProcessing} 
                      mode={mode}
                      selectedModel={selectedModel}
                      onModelChange={setSelectedModel}
                      onModeChange={setMode}
                    />
                  </div>
                </div>
              </motion.div>
            ) : currentPage === 'dashboard' ? (
              <DashboardView />
            ) : currentPage === 'pricing' ? (
              <PricingView />
            ) : (
              <div className="flex items-center justify-center h-full text-zinc-500">
                <div className="text-center space-y-4">
                  <Settings className="w-12 h-12 mx-auto opacity-20" />
                  <p className="text-sm font-medium">This module is under development.</p>
                </div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

const ProcessingIndicator: React.FC = () => (
  <div className="flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-500 max-w-4xl mx-auto">
    <div className="w-10 h-10 rounded-2xl bg-zinc-900 flex items-center justify-center shrink-0 border border-zinc-800">
      <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
    <div className="flex-1 space-y-3">
      <div className="flex items-center gap-2 text-xs text-zinc-500 font-bold uppercase tracking-wider">
        <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" />
        Synthesizing multi-model logic...
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {['Drafting Reasoning', 'Web Grounding', 'Code Analysis', 'Final Polishing'].map((step, i) => (
          <div key={i} className="bg-zinc-900/40 border border-zinc-800/50 p-2 rounded-xl flex flex-col justify-between h-14">
            <span className="text-[8px] text-zinc-600 font-black uppercase">{step}</span>
            <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${25 + Math.random() * 75}%` }}
                transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
                className="h-full bg-indigo-500/50" 
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const WelcomeView: React.FC<{ mode: AppMode, onQuickAction: (t: string) => void }> = ({ mode, onQuickAction }) => {
  const samples = {
    [AppMode.CHAT]: ["Explain the Fermi Paradox", "How to brew the perfect cold brew?", "Summary of the latest SpaceX mission"],
    [AppMode.CODE]: ["Write a React hook for debouncing search input", "CSS glow effect animation", "Python script for web scraping"],
    [AppMode.RESEARCH]: ["Impact of LLMs on white-collar jobs", "State of solid-state batteries in 2024", "Brief history of crypto-archaeology"],
    [AppMode.CREATIVE]: ["Plot outline for a space western", "Lyrical poem about a dying star", "Concept art prompt for a cyberpunk tea shop"]
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-12 py-12">
      <div className="space-y-6">
        <div className="relative inline-block">
          <div className="absolute -inset-8 bg-indigo-500/20 blur-3xl rounded-full" />
          <div className="relative w-24 h-24 bg-zinc-900 border border-zinc-800 rounded-[2.5rem] flex items-center justify-center shadow-2xl">
            <Sparkles className="w-12 h-12 text-indigo-400" />
          </div>
        </div>
        <h1 className="text-5xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-zinc-500">
          OmniNexus AI
        </h1>
        <p className="text-zinc-500 max-w-xl mx-auto text-lg leading-relaxed">
          The ultimate orchestration engine. We run multiple expert models in parallel, 
          rank their logic, and synthesize the perfect final response.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full max-w-5xl px-4">
        {samples[mode].map((s, i) => (
          <button
            key={i}
            onClick={() => onQuickAction(s)}
            className="group p-5 bg-zinc-900/30 border border-zinc-800/50 hover:border-indigo-500/50 hover:bg-zinc-800/50 rounded-3xl transition-all text-left"
          >
            <div className="flex items-center justify-between mb-2">
               <div className="w-6 h-6 rounded-lg bg-zinc-800 flex items-center justify-center">
                 <Zap className="w-3 h-3 text-zinc-500 group-hover:text-indigo-400" />
               </div>
               <ChevronRight className="w-4 h-4 text-zinc-700 group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-sm font-medium text-zinc-400 group-hover:text-zinc-200 line-clamp-2">{s}</p>
          </button>
        ))}
      </div>
    </div>
  );
};

const DashboardView: React.FC = () => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="p-8 max-w-6xl mx-auto space-y-8"
  >
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[
        { label: 'Synthesized Tokens', value: '42.8M', sub: '+12% this week', icon: Zap, color: 'text-indigo-400' },
        { label: 'Compute Cycles', value: '1.2k', sub: 'Nodes optimal', icon: Cpu, color: 'text-emerald-400' },
        { label: 'Saved Sessions', value: '184', sub: 'Across 4 devices', icon: History, color: 'text-blue-400' }
      ].map((stat, i) => (
        <div key={i} className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <div className="flex justify-between items-start mb-4">
            <stat.icon className={`w-8 h-8 ${stat.color}`} />
            <span className="text-[10px] font-black bg-zinc-800 px-2 py-1 rounded text-zinc-400 uppercase tracking-widest">LIVE</span>
          </div>
          <p className="text-3xl font-black mb-1">{stat.value}</p>
          <p className="text-sm font-bold text-zinc-500">{stat.label}</p>
          <p className="text-xs text-zinc-600 mt-2">{stat.sub}</p>
        </div>
      ))}
    </div>
    
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
        <LayoutDashboard className="w-6 h-6 text-indigo-400" />
        Infrastructure Usage
      </h3>
      <div className="h-64 bg-zinc-950/50 rounded-2xl border border-zinc-800 flex items-center justify-center border-dashed">
         <p className="text-zinc-700 font-mono text-sm">REAL-TIME TELEMETRY GRAPH [SIMULATED]</p>
      </div>
    </div>
  </motion.div>
);

const PricingView: React.FC = () => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="p-12 max-w-5xl mx-auto text-center space-y-12"
  >
    <div className="space-y-4">
      <h2 className="text-4xl font-black">Choose your intelligence tier</h2>
      <p className="text-zinc-500">Scalable AI orchestration for individuals and enterprises.</p>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {[
        { name: 'Free', price: '$0', desc: 'Basic synthesis with Flash models.', features: ['100 chats / mo', 'Standard models', 'Web access'] },
        { name: 'Pro', price: '$29', desc: 'Full orchestration with Pro models.', features: ['Unlimited chats', 'Advanced synthesis', 'Dev tools', 'Priority support'], popular: true },
        { name: 'Ultra', price: '$99', desc: 'Enterprise-grade custom engine.', features: ['All Pro features', 'Private API nodes', 'Custom models', '24/7 Concierge'] }
      ].map((plan, i) => (
        <div key={i} className={`relative bg-zinc-900 border ${plan.popular ? 'border-indigo-500 shadow-2xl shadow-indigo-500/10' : 'border-zinc-800'} p-8 rounded-[2.5rem] flex flex-col items-center gap-6`}>
          {plan.popular && (
            <div className="absolute -top-4 bg-indigo-500 text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest">Recommended</div>
          )}
          <h4 className="text-lg font-bold">{plan.name}</h4>
          <p className="text-5xl font-black">{plan.price}<span className="text-sm font-normal text-zinc-500">/mo</span></p>
          <p className="text-sm text-zinc-500">{plan.desc}</p>
          <div className="w-full space-y-3 pt-6 border-t border-zinc-800">
            {plan.features.map((f, j) => (
              <div key={j} className="flex items-center gap-3 text-sm text-zinc-400">
                <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                {f}
              </div>
            ))}
          </div>
          <button className={`w-full py-4 rounded-2xl font-bold transition-all mt-auto ${plan.popular ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-zinc-800 hover:bg-zinc-700'}`}>
            Upgrade Now
          </button>
        </div>
      ))}
    </div>
  </motion.div>
);

const Cpu = (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" /><path d="M15 2v2" /><path d="M15 20v2" /><path d="M2 15h2" /><path d="M2 9h2" /><path d="M20 15h2" /><path d="M20 9h2" /><path d="M9 2v2" /><path d="M9 20v2" /></svg>;

export default App;
