import React, { useState } from 'react';
import { Message, Role } from '../types';
import { AlertCircle, FileImage, Sparkles, Copy, Volume2, ThumbsUp, ThumbsDown, RefreshCw, Check, User } from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { motion } from 'framer-motion';

interface ChatBubbleProps {
  message: Message;
  onRegenerate?: () => void;
  language?: string;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({ message, onRegenerate, language = 'en-US' }) => {
  const isUser = message.role === Role.USER;
  const isError = message.isError;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  // Check if the AI is "thinking" (Model role + empty text + not error)
  const isThinking = !isUser && !isError && (!message.text || message.text.length === 0);

  // Text to Speech
  const handleSpeak = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(message.text);
    utterance.lang = language;
    utterance.onend = () => setIsSpeaking(false);
    
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div 
      initial={isUser ? { opacity: 0, x: 50 } : { opacity: 0, y: 10 }}
      animate={isUser ? { opacity: 1, x: 0 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`flex max-w-[95%] md:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-3`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-lg relative overflow-hidden ${
          isUser 
            ? 'bg-gradient-to-br from-indigo-600 to-purple-600' 
            : isError 
              ? 'bg-red-500/20 border border-red-500/50' 
              : 'bg-black border border-white/10'
        }`}>
          {isUser ? (
            <User size={16} className="text-white" />
          ) : isError ? (
            <AlertCircle size={16} className="text-red-400" />
          ) : (
            <>
              {/* Infinity AI Avatar Effect */}
              <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500 via-purple-500 to-blue-500 opacity-20 animate-pulse-slow"></div>
              <Sparkles size={16} className="text-indigo-300 relative z-10" />
            </>
          )}
        </div>

        {/* Content Container */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} min-w-0 flex-1`}>
          
          <div className={`relative px-5 py-3.5 rounded-2xl backdrop-blur-md transition-all duration-300 shadow-sm ${
            isUser 
              ? 'bg-indigo-600/20 border border-indigo-500/20 text-slate-100 rounded-tr-sm' 
              : isError
                ? 'bg-red-900/20 border-l-2 border-red-500 text-red-100 rounded-tl-sm'
                : 'glass-panel text-slate-200 rounded-tl-sm border border-white/5'
          }`}>
            
            {/* Attachments */}
            {message.attachments && message.attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {message.attachments.map((att, idx) => (
                  <div key={idx} className="relative group rounded-lg overflow-hidden border border-white/10 shadow-lg bg-black/50">
                    {att.mimeType.startsWith('image/') ? (
                      <img 
                        src={`data:${att.mimeType};base64,${att.data}`} 
                        alt="attachment" 
                        className="h-32 w-auto object-cover"
                      />
                    ) : (
                      <div className="flex items-center gap-3 p-3">
                        <FileImage size={18} className="text-indigo-400" />
                        <span className="text-xs font-mono text-slate-300 truncate max-w-[120px]">{att.name || 'File'}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            <div className={`${isUser ? 'text-right' : 'text-left'}`}>
              {isThinking ? (
                 <div className="flex items-center gap-1.5 py-1 px-1 h-6">
                    <motion.div 
                      className="w-1.5 h-1.5 bg-indigo-400 rounded-full shadow-[0_0_8px_rgba(129,140,248,0.6)]"
                      animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0 }}
                    />
                    <motion.div 
                      className="w-1.5 h-1.5 bg-purple-400 rounded-full shadow-[0_0_8px_rgba(192,132,252,0.6)]"
                      animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.15 }}
                    />
                    <motion.div 
                      className="w-1.5 h-1.5 bg-blue-400 rounded-full shadow-[0_0_8px_rgba(96,165,250,0.6)]"
                      animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
                    />
                 </div>
              ) : (
                <MarkdownRenderer content={message.text} />
              )}
            </div>
            
          </div>

          {/* Action Bar (Only for AI responses) */}
          {!isUser && !isError && !isThinking && (
            <div className="flex items-center gap-1 mt-2 ml-1 opacity-0 hover:opacity-100 transition-opacity duration-300">
              <button onClick={handleCopy} className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors" title="Copy">
                {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
              </button>
              <button onClick={handleSpeak} className={`p-1.5 hover:bg-white/10 rounded-full transition-colors ${isSpeaking ? 'text-indigo-400 bg-white/10' : 'text-slate-400 hover:text-white'}`} title="Read Aloud">
                <Volume2 size={14} />
              </button>
              <div className="w-px h-3 bg-white/10 mx-1"></div>
              <button className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors" title="Like">
                <ThumbsUp size={14} />
              </button>
              <button className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors" title="Dislike">
                <ThumbsDown size={14} />
              </button>
              {onRegenerate && (
                 <button onClick={onRegenerate} className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors" title="Regenerate">
                   <RefreshCw size={14} />
                 </button>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};