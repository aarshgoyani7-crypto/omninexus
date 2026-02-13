
import React from 'react';
import { 
  Plus, 
  MessageSquare, 
  Trash2, 
  History, 
  Settings, 
  PanelLeftClose, 
  Zap,
  LayoutDashboard,
  CreditCard,
  Search,
  ChevronLeft,
  User as UserIcon
} from 'lucide-react';
import { ChatSession } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarProps {
  isOpen: boolean;
  toggle: () => void;
  sessions: ChatSession[];
  currentId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNewChat: () => void;
  onPageChange: (page: any) => void;
  activePage: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, 
  toggle, 
  sessions, 
  currentId, 
  onSelect, 
  onDelete, 
  onNewChat,
  onPageChange,
  activePage
}) => {
  return (
    <motion.aside 
      initial={false}
      animate={{ width: isOpen ? 280 : 0, opacity: isOpen ? 1 : 0 }}
      className={`relative h-full bg-zinc-950/80 backdrop-blur-3xl border-r border-zinc-800/50 flex flex-col overflow-hidden z-30 transition-all`}
    >
      {/* Header */}
      <div className="p-6 flex items-center justify-between">
        <div 
          onClick={() => onPageChange('chat')}
          className="flex items-center gap-3 font-black text-xl text-white cursor-pointer group"
        >
          <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <Zap className="w-6 h-6 text-white fill-white" />
          </div>
          <span className="tracking-tighter">OmniNexus</span>
        </div>
        <button 
          onClick={toggle}
          className="p-2 hover:bg-zinc-800 rounded-xl transition-colors"
        >
          <PanelLeftClose className="w-5 h-5 text-zinc-500" />
        </button>
      </div>

      {/* Nav */}
      <div className="px-4 mb-8">
        <button 
          onClick={onNewChat}
          className="w-full py-3 px-4 bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-600/20 text-indigo-400 rounded-2xl flex items-center gap-3 transition-all font-bold text-sm shadow-sm"
        >
          <Plus className="w-5 h-5" />
          Initialize New Logic
        </button>
      </div>

      {/* History */}
      <div className="flex-1 overflow-y-auto px-2 space-y-1 custom-scrollbar">
        <div className="px-4 mb-2 text-[10px] uppercase tracking-[0.2em] text-zinc-600 font-black flex items-center gap-2">
          <History className="w-3 h-3" />
          Orchestration Logs
        </div>
        
        <AnimatePresence>
          {sessions.map((session) => (
            <motion.div 
              layout
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              key={session.id}
              onClick={() => onSelect(session.id)}
              className={`group relative flex items-center gap-3 px-4 py-3 rounded-2xl cursor-pointer transition-all ${
                currentId === session.id && activePage === 'chat'
                  ? 'bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-lg' 
                  : 'text-zinc-500 hover:bg-zinc-900/50 hover:text-zinc-300'
              }`}
            >
              <MessageSquare className={`w-4 h-4 shrink-0 ${currentId === session.id ? 'text-indigo-400' : 'text-zinc-600'}`} />
              <span className="text-xs font-medium truncate pr-6">{session.title}</span>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(session.id);
                }}
                className="absolute right-3 opacity-0 group-hover:opacity-100 p-1.5 hover:bg-zinc-700 rounded-lg transition-all"
              >
                <Trash2 className="w-3.5 h-3.5 text-zinc-600 hover:text-red-400" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Footer Navigation */}
      <div className="p-4 mt-auto border-t border-zinc-900/50 space-y-1 bg-zinc-950/50">
        {[
          { id: 'dashboard', icon: LayoutDashboard, label: 'Analytics' },
          { id: 'pricing', icon: CreditCard, label: 'Billing' },
          { id: 'settings', icon: Settings, label: 'Settings' }
        ].map(item => (
          <button 
            key={item.id}
            onClick={() => onPageChange(item.id)}
            className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all text-sm font-medium ${
              activePage === item.id ? 'bg-zinc-900 text-indigo-400' : 'text-zinc-500 hover:bg-zinc-900/50 hover:text-zinc-300'
            }`}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </button>
        ))}
        
        <div className="pt-4 px-2">
          <div className="flex items-center gap-3 p-3 bg-zinc-900/50 border border-zinc-800 rounded-2xl">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-pink-500 to-indigo-500 flex items-center justify-center border border-white/10">
              <UserIcon className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-[10px] font-black text-white truncate">JORDAN DEV</p>
              <p className="text-[8px] text-zinc-500 uppercase tracking-widest">Ultra Tier</p>
            </div>
          </div>
        </div>
      </div>
    </motion.aside>
  );
};
