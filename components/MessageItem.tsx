
import React, { useState } from 'react';
import { 
  User, 
  Sparkles, 
  Copy, 
  Check, 
  RotateCcw, 
  ChevronDown, 
  ChevronUp,
  BrainCircuit,
  MessageSquare,
  Search,
  ShieldCheck,
  Terminal,
  ExternalLink,
  Code,
  FileText
} from 'lucide-react';
import { Message } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
// @ts-ignore
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
// @ts-ignore
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MessageItemProps {
  message: Message;
  onRegenerate?: () => void;
}

export const MessageItem: React.FC<MessageItemProps> = ({ message, onRegenerate }) => {
  const [isCopied, setIsCopied] = useState(false);
  const [showContributions, setShowContributions] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const isAssistant = message.role === 'assistant';
  const isSystem = message.role === 'system';

  const formatContent = (text: string) => {
    const parts = text.split(/(```[\s\S]*?```)/g);

    return parts.map((part, i) => {
      if (part.startsWith('```')) {
        const match = part.match(/```(\w+)?\n?([\s\S]*?)```/);
        const lang = match?.[1] || 'text';
        const code = match?.[2] || '';

        return (
          <div key={i} className="my-6 rounded-2xl overflow-hidden border border-zinc-800 bg-[#0d1117] shadow-2xl">
            <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 border-b border-zinc-800/50">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/30 border border-red-500/20" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500/30 border border-amber-500/20" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/30 border border-emerald-500/20" />
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <Code className="w-3 h-3 text-zinc-500" />
                  <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{lang}</span>
                </div>
              </div>
              <button onClick={() => handleCopy(code.trim())} className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-500 transition-all">
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="p-0 font-mono text-[13px] leading-relaxed overflow-x-auto">
              <SyntaxHighlighter language={lang.toLowerCase()} style={vscDarkPlus} customStyle={{ background: 'transparent', padding: '1.25rem', margin: 0 }}>
                {code.trim()}
              </SyntaxHighlighter>
            </div>
          </div>
        );
      }

      return part.split('\n').map((line, j) => {
        if (!line.trim()) return <div key={`${i}-${j}`} className="h-4" />;
        let formattedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
        if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
          return <li key={`${i}-${j}`} className="ml-4 mb-2 text-zinc-300" dangerouslySetInnerHTML={{ __html: formattedLine.replace(/^[*-]\s/, '') }} />;
        }
        if (line.startsWith('### ')) return <h4 key={`${i}-${j}`} className="text-lg font-bold text-white mt-6 mb-3" dangerouslySetInnerHTML={{ __html: formattedLine.replace('### ', '') }} />;
        if (line.startsWith('## ')) return <h3 key={`${i}-${j}`} className="text-xl font-black text-white mt-8 mb-4 border-b border-zinc-800 pb-2" dangerouslySetInnerHTML={{ __html: formattedLine.replace('## ', '') }} />;
        return <p key={`${i}-${j}`} className="mb-4 text-zinc-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: formattedLine }} />;
      });
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className={`group flex gap-4 sm:gap-6 ${isAssistant ? 'items-start' : 'flex-row-reverse items-start'}`}>
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${
        isAssistant ? 'bg-zinc-900 border-zinc-800 text-indigo-400 shadow-xl' : isSystem ? 'bg-zinc-800 border-zinc-700 text-zinc-500' : 'bg-indigo-600 border-indigo-400 text-white shadow-lg'
      }`}>
        {isAssistant ? <Sparkles className="w-5 h-5" /> : isSystem ? <ShieldCheck className="w-5 h-5" /> : <User className="w-5 h-5" />}
      </div>

      <div className={`flex flex-col max-w-[85%] sm:max-w-[80%] space-y-3 ${isAssistant ? '' : 'items-end'}`}>
        {isAssistant && message.isSynthesized && (
          <div className="flex items-center gap-3 px-1">
             <div className="flex -space-x-1.5">
                {[0, 1, 2].map(i => <div key={i} className={`w-4 h-4 rounded-full border border-zinc-950 bg-zinc-800 flex items-center justify-center ring-2 ring-indigo-500/10`}><div className={`w-1.5 h-1.5 rounded-full ${i === 0 ? 'bg-indigo-500' : i === 1 ? 'bg-pink-500' : 'bg-blue-500'}`} /></div>)}
             </div>
             <span className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em]">Validated Synthesized Result</span>
          </div>
        )}

        <div className={`relative p-5 sm:p-7 rounded-[2.5rem] text-sm sm:text-base leading-relaxed ${
          isAssistant ? 'bg-zinc-900/40 border border-zinc-800/60 text-zinc-300' : 'bg-indigo-600 text-white shadow-2xl shadow-indigo-500/20'
        }`}>
          {message.attachment && (
            <div className="mb-4 rounded-2xl overflow-hidden border border-white/10 shadow-sm inline-block">
              {message.attachment.mimeType.startsWith('image/') ? (
                <img src={`data:${message.attachment.mimeType};base64,${message.attachment.data}`} className="max-w-xs h-auto block" />
              ) : (
                <div className="flex items-center gap-3 p-4 bg-zinc-950/50">
                  <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-white truncate max-w-[150px]">{message.attachment.name}</span>
                    <span className="text-[10px] text-zinc-500 uppercase">{message.attachment.mimeType}</span>
                  </div>
                </div>
              )}
            </div>
          )}
          {formatContent(message.content)}
          
          {isAssistant && message.modelContributions && (
            <div className="mt-8 pt-6 border-t border-zinc-800/50">
              <button onClick={() => setShowContributions(!showContributions)} className="flex items-center gap-2 text-[9px] font-black uppercase text-zinc-500 hover:text-indigo-400 transition-colors tracking-widest">
                {showContributions ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {showContributions ? 'Collapse Logic Streams' : 'View Source Orchestration'}
              </button>
              <AnimatePresence>
                {showContributions && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden space-y-4 mt-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {message.modelContributions.map((contrib) => (
                        <div key={contrib.id} className="p-4 bg-zinc-950/40 border border-zinc-800/80 rounded-2xl space-y-2 group/card hover:border-zinc-700 transition-colors">
                          <div className="flex items-center justify-between"><div className="flex items-center gap-2"><Terminal className="w-3 h-3 text-indigo-400" /><span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider">{contrib.model}</span></div><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /></div>
                          <p className="text-[11px] text-zinc-500 leading-relaxed line-clamp-4 italic font-medium">{contrib.content}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {isAssistant && (
          <div className="flex items-center gap-6 px-4 py-1 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
            <button onClick={() => handleCopy(message.content)} className="flex items-center gap-2 text-[10px] font-bold text-zinc-500 hover:text-white transition-colors uppercase tracking-wider">
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />} {isCopied ? 'Copied' : 'Copy'}
            </button>
            <button onClick={onRegenerate} className="flex items-center gap-2 text-[10px] font-bold text-zinc-500 hover:text-white transition-colors uppercase tracking-wider"><RotateCcw className="w-3.5 h-3.5" /> Regenerate</button>
            <button onClick={() => setShowContributions(!showContributions)} className="flex items-center gap-2 text-[10px] font-bold text-zinc-500 hover:text-white transition-colors uppercase tracking-wider"><BrainCircuit className="w-3.5 h-3.5" /> Audit Trace</button>
          </div>
        )}
      </div>
    </motion.div>
  );
};
