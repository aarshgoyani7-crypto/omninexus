import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Image as ImageIcon, 
  Paperclip, 
  Mic, 
  Globe, 
  Code, 
  Cpu,
  Terminal,
  Sparkles,
  X,
  FileText
} from 'lucide-react';
import { AIModel, AppMode, Attachment } from '../types';
// Import motion and AnimatePresence for animation support
import { motion, AnimatePresence } from 'framer-motion';

interface InputBoxProps {
  onSend: (text: string, attachment?: Attachment) => void;
  isProcessing: boolean;
  mode: AppMode;
  selectedModel: AIModel;
  onModelChange: (model: AIModel) => void;
  onModeChange: (mode: AppMode) => void;
}

export const InputBox: React.FC<InputBoxProps> = ({ 
  onSend, 
  isProcessing, 
  mode, 
  selectedModel, 
  onModelChange,
  onModeChange
}) => {
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [text]);

  const handleSubmit = () => {
    if ((text.trim() || attachment) && !isProcessing) {
      onSend(text, attachment || undefined);
      setText('');
      setAttachment(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, isImage: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      setAttachment({
        data: base64,
        mimeType: file.type,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // Reset input
  };

  const startVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setText(prev => prev + (prev ? " " : "") + transcript);
    };

    recognition.start();
  };

  return (
    <div className="relative group">
      <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-pink-500/20 rounded-3xl blur opacity-0 group-focus-within:opacity-100 transition duration-1000"></div>
      
      <div className="relative bg-zinc-900/90 border border-zinc-800 rounded-3xl p-3 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col gap-2">
          
          {/* Attachment Preview */}
          <AnimatePresence>
            {attachment && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="px-2 pb-2"
              >
                <div className="inline-flex items-center gap-2 bg-zinc-800/80 border border-zinc-700 rounded-xl p-2 pr-3">
                  {attachment.mimeType.startsWith('image/') ? (
                    <img src={`data:${attachment.mimeType};base64,${attachment.data}`} className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-indigo-400" />
                    </div>
                  )}
                  <div className="flex flex-col overflow-hidden max-w-[150px]">
                    <span className="text-xs text-zinc-300 font-bold truncate">{attachment.name}</span>
                    <span className="text-[9px] text-zinc-500 uppercase tracking-widest">{attachment.mimeType}</span>
                  </div>
                  <button onClick={() => setAttachment(null)} className="ml-2 p-1 hover:bg-zinc-700 rounded-md transition-colors">
                    <X className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-2 px-2 py-1">
            <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => handleFileChange(e, false)} />
            <input type="file" ref={imageInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, true)} />
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 text-zinc-500 hover:text-indigo-400 hover:bg-zinc-800 rounded-lg transition-all" 
              title="Attach Files"
            >
              <Paperclip className="w-5 h-5" />
            </button>
            <button 
              onClick={() => imageInputRef.current?.click()}
              className="p-1.5 text-zinc-500 hover:text-indigo-400 hover:bg-zinc-800 rounded-lg transition-all" 
              title="Add Image"
            >
              <ImageIcon className="w-5 h-5" />
            </button>
            <div className="h-4 w-px bg-zinc-800 mx-1"></div>
            
            <button 
              onClick={() => onModeChange(mode === AppMode.RESEARCH ? AppMode.CHAT : AppMode.RESEARCH)}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg border transition-all ${
                mode === AppMode.RESEARCH 
                  ? 'bg-blue-500/10 text-blue-400 border-blue-500/40 shadow-[0_0_10px_rgba(59,130,246,0.2)]' 
                  : 'text-zinc-400 hover:text-zinc-200 bg-zinc-950 border-zinc-800'
              }`}
            >
              <Globe className={`w-3.5 h-3.5 ${mode === AppMode.RESEARCH ? 'text-blue-400 animate-pulse' : 'text-blue-500'}`} />
              Web Search
            </button>

            <button 
              onClick={() => onModeChange(mode === AppMode.CODE ? AppMode.CHAT : AppMode.CODE)}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg border transition-all ${
                mode === AppMode.CODE 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]' 
                  : 'text-zinc-400 hover:text-zinc-200 bg-zinc-950 border-zinc-800'
              }`}
            >
              <Code className={`w-3.5 h-3.5 ${mode === AppMode.CODE ? 'text-emerald-400' : 'text-emerald-500'}`} />
              Dev Mode
            </button>
          </div>

          <div className="flex items-end gap-3 px-2">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening ? "Listening..." :
                mode === AppMode.CODE ? "Describe logic to generate..." : 
                mode === AppMode.RESEARCH ? "What should I research?" :
                "Message OmniNexus Synthesis..."
              }
              className={`flex-1 bg-transparent border-none focus:ring-0 placeholder:text-zinc-600 resize-none py-2 text-base leading-relaxed custom-scrollbar max-h-[200px] transition-all duration-300 ${
                mode === AppMode.CODE ? 'font-mono text-emerald-400/90' : 'text-zinc-200'
              } ${isListening ? 'animate-pulse' : ''}`}
              rows={1}
            />
            
            <button
              onClick={handleSubmit}
              disabled={(!text.trim() && !attachment) || isProcessing}
              className={`mb-1 p-2.5 rounded-2xl transition-all ${
                (text.trim() || attachment) && !isProcessing 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 hover:scale-105 active:scale-95' 
                  : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
              }`}
            >
              {isProcessing ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send className="w-6 h-6" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between px-2 pt-1 border-t border-zinc-800/50 mt-1">
            <div className="flex items-center gap-4">
              <button 
                onClick={startVoiceInput}
                disabled={isListening}
                className={`flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold transition-colors ${
                  isListening ? 'text-red-500 animate-pulse' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                 <Mic className={`w-3 h-3 ${isListening ? 'fill-current' : ''}`} />
                 {isListening ? 'Listening...' : 'Voice Ready'}
              </button>
              <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                 <Terminal className="w-3 h-3" />
                 API Connected
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-600 uppercase font-bold">Priority:</span>
              <button 
                onClick={() => onModelChange(AIModel.AUTO)}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-black uppercase transition-all ${
                  selectedModel === AIModel.AUTO 
                    ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30' 
                    : 'text-zinc-600 border border-transparent hover:bg-zinc-800'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" />
                Auto-Synthesis
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
