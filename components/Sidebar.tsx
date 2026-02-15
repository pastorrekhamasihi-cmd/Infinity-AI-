import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Image as ImageIcon, User, Settings, MessageSquare, ChevronRight, LogOut, MessageCircle, Pin, Trash2, Edit2, Check, AlertTriangle } from 'lucide-react';
import { UserSettings, ChatSession } from '../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  userSettings: UserSettings;
  onNewChat: () => void;
  onOpenLibrary: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  sessions: ChatSession[];
  currentSessionId: string;
  onSelectSession: (session: ChatSession) => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
  onTogglePin: (id: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  userSettings,
  onNewChat,
  onOpenLibrary,
  onOpenProfile,
  onOpenSettings,
  sessions,
  currentSessionId,
  onSelectSession,
  onDeleteSession,
  onRenameSession,
  onTogglePin
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [editingId]);

  const handleStartEdit = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditTitle(session.title);
    setDeletingId(null);
  };

  const handleSaveEdit = () => {
    if (editingId && editTitle.trim()) {
      onRenameSession(editingId, editTitle.trim());
      setEditingId(null);
    } else {
      setEditingId(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSaveEdit();
    if (e.key === 'Escape') setEditingId(null);
  };

  // Helper to format date
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          />

          {/* Sidebar Panel */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 bottom-0 w-[85%] md:w-[20rem] z-50 bg-[#0a0a0a]/95 backdrop-blur-2xl border-r border-white/10 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
                Infinity AI
              </span>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Action Section */}
            <div className="p-4">
              <button
                onClick={() => {
                  onNewChat();
                  onClose();
                }}
                className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl flex items-center justify-center gap-2 text-white font-semibold shadow-lg shadow-indigo-900/20 transition-all active:scale-95 group"
              >
                <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                <span>New Chat</span>
              </button>
            </div>

            {/* Navigation List */}
            <div className="px-3 space-y-1">
              <button 
                onClick={() => { onOpenLibrary(); onClose(); }}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-slate-300 hover:bg-white/5 hover:text-white transition-colors text-left"
              >
                <ImageIcon size={20} className="text-pink-400" />
                <span className="font-medium">Library</span>
              </button>
              
              <button 
                onClick={() => { onOpenProfile(); onClose(); }}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-slate-300 hover:bg-white/5 hover:text-white transition-colors text-left"
              >
                <User size={20} className="text-blue-400" />
                <span className="font-medium">Profile</span>
              </button>
              
              <button 
                onClick={() => { onOpenSettings(); onClose(); }}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-slate-300 hover:bg-white/5 hover:text-white transition-colors text-left"
              >
                <Settings size={20} className="text-emerald-400" />
                <span className="font-medium">Settings</span>
              </button>
            </div>

            {/* Recent History */}
            <div className="flex-1 overflow-y-auto px-3 py-6 custom-scrollbar">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest px-3 mb-3">Recent</h3>
              
              {sessions.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <MessageCircle className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">No recent chats</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <AnimatePresence initial={false}>
                    {sessions.map((chat) => {
                      const isActive = chat.id === currentSessionId;
                      const isEditing = editingId === chat.id;
                      const isDeleting = deletingId === chat.id;

                      return (
                        <motion.div
                          layout
                          key={chat.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                          className="relative"
                        >
                          {/* Delete Confirmation Overlay */}
                          {isDeleting ? (
                             <motion.div 
                               initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                               className="absolute inset-0 z-10 bg-red-900/90 rounded-xl flex items-center justify-between px-3 border border-red-500/30"
                             >
                               <span className="text-white text-sm font-medium flex items-center gap-2">
                                 <AlertTriangle size={14} className="text-red-200"/> Delete?
                               </span>
                               <div className="flex items-center gap-2">
                                 <button 
                                   onClick={() => onDeleteSession(chat.id)}
                                   className="p-1 bg-red-600 rounded text-white hover:bg-red-500"
                                 >
                                   <Check size={14} />
                                 </button>
                                 <button 
                                   onClick={() => setDeletingId(null)}
                                   className="p-1 bg-white/10 rounded text-white hover:bg-white/20"
                                 >
                                   <X size={14} />
                                 </button>
                               </div>
                             </motion.div>
                          ) : null}

                          <div
                            onClick={() => !isEditing && onSelectSession(chat)}
                            className={`w-full group relative flex items-center gap-3 p-3 rounded-xl transition-all cursor-pointer ${
                              isActive 
                                ? 'bg-indigo-900/20 text-indigo-200 border border-indigo-500/30 shadow-[0_0_15px_-3px_rgba(99,102,241,0.2)]' 
                                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent'
                            }`}
                          >
                            {/* Icon Section */}
                            <div className="flex-shrink-0 relative">
                               {chat.isPinned ? (
                                   <Pin size={16} className="text-indigo-400 rotate-45" fill="currentColor" />
                               ) : (
                                   <MessageSquare size={16} className={`${isActive ? 'text-indigo-400' : 'opacity-50 group-hover:opacity-100'}`} />
                               )}
                            </div>

                            {/* Content Section */}
                            <div className="flex-1 overflow-hidden">
                              {isEditing ? (
                                <input
                                  ref={editInputRef}
                                  value={editTitle}
                                  onChange={(e) => setEditTitle(e.target.value)}
                                  onBlur={handleSaveEdit}
                                  onKeyDown={handleKeyDown}
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-full bg-black/40 border border-indigo-500/50 rounded px-2 py-0.5 text-sm text-white focus:outline-none"
                                />
                              ) : (
                                <>
                                  <div className={`truncate text-sm pr-12 ${isActive ? 'font-semibold' : 'font-medium'}`}>
                                    {chat.title}
                                  </div>
                                  <div className={`text-[10px] ${isActive ? 'text-indigo-400/70' : 'opacity-60'}`}>
                                    {formatDate(chat.lastUpdated)}
                                  </div>
                                </>
                              )}
                            </div>

                            {/* Action Buttons (Visible on Hover) */}
                            {!isEditing && !isDeleting && (
                              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-[#0a0a0a]/80 backdrop-blur-sm pl-2 py-1 rounded-l-lg">
                                <button 
                                  onClick={(e) => { e.stopPropagation(); onTogglePin(chat.id); }}
                                  className={`p-1.5 rounded hover:bg-white/10 ${chat.isPinned ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
                                  title={chat.isPinned ? "Unpin" : "Pin to top"}
                                >
                                  <Pin size={12} fill={chat.isPinned ? "currentColor" : "none"} />
                                </button>
                                <button 
                                  onClick={(e) => handleStartEdit(chat, e)}
                                  className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10"
                                  title="Rename"
                                >
                                  <Edit2 size={12} />
                                </button>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); setDeletingId(chat.id); }}
                                  className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-red-900/30"
                                  title="Delete"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Footer User Info */}
            <div className="p-4 border-t border-white/5 bg-black/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-bold text-white overflow-hidden border border-white/10">
                   {userSettings.avatar ? (
                     <img src={userSettings.avatar} alt="User" className="w-full h-full object-cover" />
                   ) : (
                     userSettings.name.charAt(0)
                   )}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-bold text-white">{userSettings.name}</div>
                  <div className="text-xs text-slate-500">Free Plan</div>
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};