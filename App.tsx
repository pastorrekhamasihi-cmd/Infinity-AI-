import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, Mic, Paperclip, StopCircle, Menu, X, Sparkles, Image as ImageIcon, 
  Zap, ChevronRight, BookOpen, Code, Edit3, Lightbulb, PieChart, ScanEye, 
  MonitorPlay, Save, Camera, ChevronLeft, Type, Globe, Moon, Check,
  Sun, Plus, Loader2, Download, Trash2
} from 'lucide-react';
import { Message, Role, OperationalMode, Attachment, AppView, SettingsView, UserSettings, ChatSession, LibraryItem } from './types';
import { sendMessageToGemini } from './services/geminiService';
import { ChatBubble } from './components/ChatBubble';
import { Sidebar } from './components/Sidebar';

// --- CONSTANTS ---
const HOME_BUBBLES = [
  { icon: Code, label: "Code", color: "from-blue-500 to-cyan-500", prompt: "Write a React component for a responsive navbar." },
  { icon: Edit3, label: "Help me write", color: "from-purple-500 to-pink-500", prompt: "Write a professional email to reschedule a meeting." },
  { icon: Zap, label: "Brainstorm", color: "from-yellow-400 to-orange-500", prompt: "Brainstorm 5 unique marketing ideas for a coffee shop." },
  { icon: Lightbulb, label: "Get advice", color: "from-green-400 to-emerald-600", prompt: "How can I improve my time management skills?" },
  { icon: BookOpen, label: "Summarize", color: "from-red-400 to-pink-600", prompt: "Summarize the key principles of Stoicism." },
  { icon: Sparkles, label: "Surprise me", color: "from-indigo-400 to-purple-600", prompt: "Tell me a mind-blowing fact about the universe." },
  { icon: PieChart, label: "Analyze data", color: "from-teal-400 to-blue-600", prompt: "Explain how to interpret a correlation matrix." },
  { icon: ScanEye, label: "Analyze images", color: "from-orange-400 to-red-500", prompt: "What can you tell me about the visual composition of Renaissance art?" },
  { icon: MonitorPlay, label: "Make", color: "from-fuchsia-500 to-purple-600", prompt: "Create a short story about a robot learning to paint." },
  { icon: ImageIcon, label: "Image", color: "from-cyan-400 to-blue-500", prompt: "Generate an image of a futuristic city in the clouds.", mode: OperationalMode.IMAGE_GEN },
];

const DRAWER_TOOLS = [
  { icon: Camera, label: "Camera", action: "camera" },
  { icon: ImageIcon, label: "Photos", action: "gallery" },
  { icon: Paperclip, label: "File", action: "file" },
];

const DRAWER_MODES = [
  { label: "Create image", mode: OperationalMode.IMAGE_GEN },
  { label: "Thinking", mode: OperationalMode.THINKING },
  { label: "Deep research", mode: OperationalMode.DEEP_RESEARCH },
  { label: "Web search", mode: OperationalMode.WEB_SEARCH },
  { label: "Study and learn", mode: OperationalMode.STUDY_LEARN },
];

const App: React.FC = () => {
  // --- STATE ---
  const [view, setView] = useState<AppView>('HOME');
  
  // Load sessions from local storage
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('infinity_ai_sessions');
      try {
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  // Load library from local storage
  const [library, setLibrary] = useState<LibraryItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('infinity_ai_library');
      try {
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    return Date.now().toString();
  });

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: Role.MODEL,
      text: "Greetings. I am **Infinity AI**. \n\nI'm ready to assist you.",
      timestamp: Date.now()
    }
  ]);
  
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentMode, setCurrentMode] = useState<OperationalMode>(OperationalMode.DEFAULT);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  // UI State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [settingsView, setSettingsView] = useState<SettingsView>('MAIN');
  const [isListening, setIsListening] = useState(false);

  // User Settings
  const [userSettings, setUserSettings] = useState<UserSettings>({
    name: 'User',
    avatar: null,
    theme: 'dark',
    font: 'default',
    language: 'en-US'
  });

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // --- EFFECTS ---
  
  // Sync sessions to local storage
  useEffect(() => {
    localStorage.setItem('infinity_ai_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // Sync library to local storage
  useEffect(() => {
    localStorage.setItem('infinity_ai_library', JSON.stringify(library));
  }, [library]);

  // Sync current messages to the active session
  useEffect(() => {
    if (messages.length <= 1) return;

    setSessions(prev => {
      const existingSessionIndex = prev.findIndex(s => s.id === currentSessionId);
      
      if (existingSessionIndex >= 0) {
        const updatedSessions = [...prev];
        updatedSessions[existingSessionIndex] = {
          ...updatedSessions[existingSessionIndex],
          messages: messages,
          lastUpdated: Date.now()
        };
        updatedSessions.sort((a, b) => {
           if (a.isPinned === b.isPinned) return b.lastUpdated - a.lastUpdated;
           return a.isPinned ? -1 : 1;
        });
        return updatedSessions;
      } else {
        const firstUserMessage = messages.find(m => m.role === Role.USER);
        if (firstUserMessage) {
          const title = firstUserMessage.text.length > 40 
            ? firstUserMessage.text.substring(0, 40) + '...' 
            : firstUserMessage.text;
            
          const newSession: ChatSession = {
            id: currentSessionId,
            title: title || 'New Conversation',
            messages: messages,
            lastUpdated: Date.now(),
            isPinned: false
          };
          
          const newSessions = [newSession, ...prev];
          newSessions.sort((a, b) => {
             if (a.isPinned === b.isPinned) return b.lastUpdated - a.lastUpdated;
             return a.isPinned ? -1 : 1;
          });
          return newSessions;
        }
        return prev;
      }
    });
  }, [messages, currentSessionId]);

  useEffect(() => {
    if (view === 'CHAT') {
      scrollToBottom();
    }
  }, [messages, view, isTyping]);

  useEffect(() => {
    const root = document.documentElement;
    if (userSettings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    
    if (userSettings.font === 'default') {
      document.body.style.fontFamily = '"Plus Jakarta Sans", sans-serif';
      document.body.style.fontWeight = '500';
    } else {
      document.body.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
      document.body.style.fontWeight = '400';
    }
  }, [userSettings]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = userSettings.language;
      }
    }
  }, [userSettings.language]);

  // --- HANDLERS ---
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleToggleMode = (mode: OperationalMode) => {
    if (currentMode === mode) {
        setCurrentMode(OperationalMode.DEFAULT);
    } else {
        setCurrentMode(mode);
    }
  };

  const handleSendMessage = async (textOverride?: string, modeOverride?: OperationalMode) => {
    const textToSend = typeof textOverride === 'string' ? textOverride : inputValue;
    const modeToUse = modeOverride || currentMode;

    if ((!textToSend.trim() && attachments.length === 0) || isTyping) return;

    if (view !== 'CHAT') setView('CHAT');

    const userText = textToSend;
    const currentAttachments = [...attachments];

    setInputValue('');
    setAttachments([]);
    
    const newMessage: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      text: userText,
      attachments: currentAttachments,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, newMessage]);
    setIsTyping(true);

    try {
      const botMessageId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, {
        id: botMessageId,
        role: Role.MODEL,
        text: '',
        timestamp: Date.now()
      }]);

      let accumulatedText = '';
      
      const fullResponse = await sendMessageToGemini(
        messages,
        userText,
        currentAttachments,
        modeToUse,
        (chunk) => {
          accumulatedText += chunk;
          setMessages(prev => prev.map(msg => 
            msg.id === botMessageId ? { ...msg, text: accumulatedText } : msg
          ));
        }
      );

      // Extract and save images if any
      const imageRegex = /!\[.*?\]\(data:image\/.*?;base64,(.*?)\)/g;
      let match;
      while ((match = imageRegex.exec(fullResponse)) !== null) {
          const base64Data = match[1];
          const newItem: LibraryItem = {
              id: Date.now().toString() + Math.random(),
              data: base64Data,
              prompt: userText,
              timestamp: Date.now()
          };
          setLibrary(prev => [newItem, ...prev]);
      }

    } catch (error: any) {
      // Use the specific error message returned from the service
      const errorMessage = error.message || "I apologize, but I encountered an error. Please check your connection.";
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: Role.MODEL,
        text: `**Error:** ${errorMessage}`,
        timestamp: Date.now(),
        isError: true
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Iterate through selected files
    Array.from(files).forEach((file: File) => {
      // Basic validation
      if (!file) return;

      const reader = new FileReader();
      
      reader.onloadend = () => {
        const result = reader.result;
        // Ensure result is valid before proceeding
        if (typeof result === 'string') {
           const parts = result.split(',');
           if (parts.length > 1) {
             const base64Data = parts[1];
             setAttachments(prev => [...prev, {
               mimeType: file.type || 'application/octet-stream', // Fallback MIME type
               data: base64Data,
               name: file.name
             }]);
           }
        }
      };
      
      reader.onerror = () => {
          console.error("Failed to read file");
      };

      try {
          reader.readAsDataURL(file);
      } catch (err) {
          console.error("Error reading file:", err);
      }
    });
    
    // Reset value so same file can be selected again
    e.target.value = '';
    setIsDrawerOpen(false);
  };

  const handleVoiceToggle = () => {
    if (view !== 'VOICE') {
      setView('VOICE');
      setIsListening(true);
      recognitionRef.current?.start();
      recognitionRef.current.onresult = (event: any) => {
         const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
         setInputValue(transcript);
      };
    } else {
      setView(messages.length > 1 ? 'CHAT' : 'HOME');
      setIsListening(false);
      recognitionRef.current?.stop();
    }
  };

  const handleVoiceMicClick = () => {
      if (isListening) {
          recognitionRef.current?.stop();
          setIsListening(false);
      } else {
          recognitionRef.current?.start();
          setIsListening(true);
      }
  };
  
  const handleRegenerate = (msgId: string) => {
      const lastUserMsg = [...messages].reverse().find(m => m.role === Role.USER);
      if (lastUserMsg) {
          handleSendMessage(lastUserMsg.text);
      }
  };

  const handleNewChat = () => {
      const newId = Date.now().toString();
      setCurrentSessionId(newId);
      
      setMessages([{
          id: 'welcome',
          role: Role.MODEL,
          text: "Greetings. I am **Infinity AI**. \n\nI'm ready to assist you.",
          timestamp: Date.now()
      }]);
      setInputValue('');
      setAttachments([]);
      setCurrentMode(OperationalMode.DEFAULT);
      setView('HOME');
      setIsSidebarOpen(false);
  };

  const handleSelectSession = (session: ChatSession) => {
    setCurrentSessionId(session.id);
    setMessages(session.messages);
    setView('CHAT');
    setIsSidebarOpen(false);
  };

  const handleDeleteSession = (id: string) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) {
       handleNewChat();
    }
  };

  const handleRenameSession = (id: string, newTitle: string) => {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, title: newTitle } : s));
  };

  const handleTogglePin = (id: string) => {
     setSessions(prev => {
         const updated = prev.map(s => s.id === id ? { ...s, isPinned: !s.isPinned } : s);
         updated.sort((a, b) => {
             if (a.isPinned === b.isPinned) return b.lastUpdated - a.lastUpdated;
             return a.isPinned ? -1 : 1;
         });
         return updated;
     });
  };
  
  const handleDeleteLibraryItem = (id: string) => {
      setLibrary(prev => prev.filter(item => item.id !== id));
  };
  
  const handleDownloadImage = (data: string) => {
      const link = document.createElement('a');
      link.href = `data:image/png;base64,${data}`;
      link.download = `infinity-ai-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  // --- RENDER HELPERS ---
  
  const renderHomeGrid = () => (
    <div className="flex-1 flex flex-col justify-center px-4 pb-32 animate-slideUpFade">
      <h2 className="text-3xl md:text-4xl font-bold text-center mb-8 text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400">
        What can I help with?
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 max-w-4xl mx-auto w-full">
        {HOME_BUBBLES.map((bubble, idx) => (
          <button
            key={idx}
            onClick={() => {
                if (bubble.mode) setCurrentMode(bubble.mode);
                handleSendMessage(bubble.prompt, bubble.mode);
            }}
            className="group relative p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all active:scale-95 flex flex-col items-center gap-3 text-center overflow-hidden"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${bubble.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
            <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${bubble.color} flex items-center justify-center text-white shadow-lg shadow-black/20 group-hover:scale-110 transition-transform`}>
              <bubble.icon size={20} />
            </div>
            <span className="text-xs font-medium text-slate-300 group-hover:text-white relative z-10">
              {bubble.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  const renderLibrary = () => (
      <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <div className="max-w-6xl mx-auto">
              <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                      <ImageIcon className="text-pink-500" /> My Library
                  </h2>
                  <span className="text-slate-500 text-sm">{library.length} items</span>
              </div>
              
              {library.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-500 bg-white/5 rounded-3xl border border-white/5">
                      <ImageIcon size={64} className="mb-4 opacity-30" />
                      <p className="text-lg">No images generated yet.</p>
                      <button onClick={() => { setCurrentMode(OperationalMode.IMAGE_GEN); setView('HOME'); }} className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-500 transition-colors">
                          Create Image
                      </button>
                  </div>
              ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {library.map((item) => (
                          <div key={item.id} className="group relative aspect-square rounded-2xl overflow-hidden bg-white/5 border border-white/10">
                              <img src={`data:image/png;base64,${item.data}`} alt="Generated" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                                  <p className="text-white text-xs line-clamp-2 mb-3 font-medium">{item.prompt}</p>
                                  <div className="flex items-center gap-2">
                                      <button onClick={() => handleDownloadImage(item.data)} className="p-2 bg-white text-black rounded-full hover:bg-indigo-400 hover:text-white transition-colors">
                                          <Download size={16} />
                                      </button>
                                      <button onClick={() => handleDeleteLibraryItem(item.id)} className="p-2 bg-red-500/20 text-red-400 border border-red-500/50 rounded-full hover:bg-red-500 hover:text-white transition-colors">
                                          <Trash2 size={16} />
                                      </button>
                                  </div>
                              </div>
                          </div>
                      ))}
                  </div>
              )}
          </div>
      </div>
  );

  const renderDrawer = () => (
    <>
      {isDrawerOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm" onClick={() => setIsDrawerOpen(false)} />
      )}
      <div className={`fixed bottom-0 left-0 right-0 bg-[#111]/95 backdrop-blur-xl border-t border-white/10 rounded-t-[2rem] z-50 transition-transform duration-300 p-6 ${isDrawerOpen ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="w-12 h-1 bg-white/10 rounded-full mx-auto mb-6" />
        
        {/* Top Tools */}
        <div className="flex justify-around mb-8">
          {DRAWER_TOOLS.map((tool, idx) => (
            <button 
                key={idx}
                onClick={() => {
                    if (tool.action === 'file') fileInputRef.current?.click();
                    if (tool.action === 'gallery') imageInputRef.current?.click();
                    // Fix: Profile Photo opens File Gallery, removed capture
                    if (tool.action === 'camera') cameraInputRef.current?.click();
                }}
                className="flex flex-col items-center gap-2 group"
            >
              <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-500 transition-all">
                <tool.icon size={28} />
              </div>
              <span className="text-xs font-medium text-slate-400">{tool.label}</span>
            </button>
          ))}
        </div>

        {/* Hidden Inputs */}
        <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleFileSelect} />
        <input type="file" ref={imageInputRef} className="hidden" accept="image/*" multiple onChange={handleFileSelect} />
        {/* Removed capture attribute to act as file/gallery picker */}
        <input type="file" ref={cameraInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />

        {/* Modes List */}
        <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Modes</h3>
            {DRAWER_MODES.map((mode, idx) => {
                const isActive = currentMode === mode.mode;
                return (
                    <button
                        key={idx}
                        onClick={() => {
                            handleToggleMode(mode.mode);
                            setIsDrawerOpen(false);
                        }}
                        className={`w-full text-left p-3.5 rounded-xl border flex items-center justify-between transition-all duration-300 ${
                            isActive
                            ? 'bg-blue-600 border-blue-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]' 
                            : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                    >
                        <span className="font-medium flex items-center gap-2">
                            {mode.label}
                        </span>
                        {isActive ? (
                             <div className="px-2 py-0.5 bg-white/20 rounded-md text-[10px] font-bold uppercase tracking-wider">ON</div>
                        ) : (
                             <div className="w-2 h-2 rounded-full bg-white/10" />
                        )}
                    </button>
                );
            })}
        </div>
      </div>
    </>
  );

  const renderVoiceMode = () => (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
       <button 
         onClick={() => handleVoiceToggle()}
         className="absolute top-6 right-6 p-2 bg-white/10 rounded-full text-white"
       >
         <X size={24} />
       </button>
       
       <div className="relative w-64 h-64 flex items-center justify-center mb-12">
          <div className={`absolute inset-0 bg-blue-500/20 rounded-full blur-[60px] ${isListening ? 'animate-pulse' : ''}`} />
          <svg viewBox="0 0 100 100" className={`w-40 h-40 text-blue-500 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)] ${isListening ? 'animate-pulse-slow' : ''}`}>
             <path fill="currentColor" d="M30,50 C30,40 40,30 50,50 C60,70 70,60 70,50 C70,40 60,30 50,50 C40,70 30,60 30,50 Z M20,50 C20,70 40,80 50,60 C60,40 80,30 80,50 C80,70 60,80 50,60 C40,40 20,30 20,50 Z" />
             <path fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" d="M30,50 C30,20 50,20 50,50 C50,80 70,80 70,50 C70,20 50,20 50,50 C50,80 30,80 30,50" />
          </svg>
       </div>

       <p className="text-2xl font-light text-slate-300 mb-8 text-center px-6">
         {inputValue || "Say something..."}
       </p>

       <button 
         onClick={handleVoiceMicClick}
         className={`p-6 rounded-full transition-all duration-300 ${
            isListening 
            ? 'bg-blue-600 text-white shadow-[0_0_30px_rgba(37,99,235,0.5)] scale-110' 
            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
         }`}
       >
         {isListening ? <Mic size={32} /> : <Mic size={32} className="opacity-50" />}
       </button>
       
       {inputValue && (
           <button 
             onClick={() => {
                 handleSendMessage();
                 setView('CHAT');
                 setIsListening(false);
             }}
             className="mt-8 px-6 py-2 bg-white/10 rounded-full text-sm font-medium hover:bg-white/20"
           >
             Send
           </button>
       )}
    </div>
  );

  const CheckIcon = () => <div className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-white"><span className="text-xs">✓</span></div>;

  const renderSettings = () => (
    <div className="fixed inset-0 bg-[#050505] z-50 flex flex-col animate-scaleIn">
        {/* Settings Header */}
        <div className="flex items-center gap-4 p-6 border-b border-white/5">
            <button onClick={() => {
                if (settingsView === 'MAIN') {
                    setView(messages.length > 1 ? 'CHAT' : 'HOME');
                } else {
                    setSettingsView('MAIN');
                }
            }} className="p-2 -ml-2 hover:bg-white/5 rounded-full">
                <ChevronLeft size={24} />
            </button>
            <h2 className="text-xl font-bold">
                {settingsView === 'MAIN' ? 'Settings' : 
                 settingsView === 'PROFILE' ? 'Edit Profile' :
                 settingsView === 'THEME' ? 'Appearance' :
                 settingsView.charAt(0) + settingsView.slice(1).toLowerCase()}
            </h2>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
            {settingsView === 'MAIN' && (
                <div className="space-y-6">
                     <div className="space-y-4">
                         {/* Theme */}
                         <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                            <h3 className="text-sm font-bold text-slate-400 uppercase mb-3">Theme</h3>
                             <div className="grid grid-cols-2 gap-3">
                                 {['light', 'dark'].map((t) => (
                                     <button 
                                        key={t}
                                        onClick={() => setUserSettings({...userSettings, theme: t as any})}
                                        className={`p-3 rounded-lg border flex items-center justify-center gap-2 capitalize text-sm font-medium ${userSettings.theme === t ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-black/20 border-white/10 text-slate-400'}`}
                                     >
                                        {t === 'light' ? <Sun size={16}/> : <Moon size={16}/>} {t}
                                     </button>
                                 ))}
                             </div>
                         </div>

                         {/* Font */}
                         <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                            <h3 className="text-sm font-bold text-slate-400 uppercase mb-3">Font Style</h3>
                             <div className="grid grid-cols-2 gap-3">
                                 {[
                                     {id: 'default', label: 'Default'},
                                     {id: 'system', label: 'System'}
                                 ].map((f) => (
                                     <button 
                                        key={f.id}
                                        onClick={() => setUserSettings({...userSettings, font: f.id as any})}
                                        className={`p-3 rounded-lg border flex items-center justify-center gap-2 text-sm font-medium ${userSettings.font === f.id ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-black/20 border-white/10 text-slate-400'}`}
                                     >
                                        <Type size={16}/> {f.label}
                                     </button>
                                 ))}
                             </div>
                         </div>

                         {/* Language */}
                         <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                            <h3 className="text-sm font-bold text-slate-400 uppercase mb-3">Speech Language</h3>
                             <div className="space-y-2">
                                 {['en-US', 'hi-IN', 'fr-FR', 'de-DE'].map((l) => (
                                     <button 
                                        key={l}
                                        onClick={() => setUserSettings({...userSettings, language: l})}
                                        className={`w-full p-3 rounded-lg border flex items-center justify-between text-sm font-medium ${userSettings.language === l ? 'bg-indigo-600/20 border-indigo-500 text-white' : 'bg-black/20 border-white/10 text-slate-400'}`}
                                     >
                                        <span className="flex items-center gap-2"><Globe size={16}/> {l}</span>
                                        {userSettings.language === l && <CheckIcon />}
                                     </button>
                                 ))}
                             </div>
                         </div>
                     </div>
                </div>
            )}

            {settingsView === 'PROFILE' && (
                <div className="flex flex-col items-center gap-6">
                    <div className="relative">
                        <div className="w-32 h-32 rounded-full bg-indigo-600 flex items-center justify-center text-4xl font-bold border-4 border-[#050505] shadow-xl overflow-hidden">
                             {userSettings.avatar ? <img src={userSettings.avatar} className="w-full h-full object-cover"/> : userSettings.name.charAt(0)}
                        </div>
                        <button 
                            className="absolute bottom-0 right-0 p-2.5 bg-blue-500 rounded-full text-white shadow-lg"
                            onClick={() => cameraInputRef.current?.click()}
                        >
                            <Camera size={18} />
                        </button>
                    </div>
                    <div className="w-full space-y-2">
                        <label className="text-sm text-slate-500 ml-1">Full Name</label>
                        <input 
                            type="text" 
                            value={userSettings.name}
                            onChange={(e) => setUserSettings({...userSettings, name: e.target.value})}
                            className="w-full p-4 rounded-xl bg-white/5 border border-white/10 focus:border-indigo-500 outline-none transition-colors"
                        />
                    </div>
                    <button onClick={() => setSettingsView('MAIN')} className="w-full p-4 bg-indigo-600 rounded-xl font-bold mt-4 flex items-center justify-center gap-2">
                        <Save size={18} /> Save Changes
                    </button>
                </div>
            )}
        </div>
    </div>
  );

  return (
    <div className={`flex h-screen ${userSettings.theme === 'dark' ? 'bg-midnight text-slate-200' : 'bg-slate-100 text-slate-900'} overflow-hidden font-sans relative`}>
      
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,_rgba(99,102,241,0.15),_transparent_70%)]" />
      </div>

      {/* --- TOP BAR (Updated) --- */}
      {view !== 'VOICE' && view !== 'SETTINGS' && (
          <header className="fixed top-0 left-0 right-0 h-16 flex items-center justify-between px-4 z-30 bg-transparent backdrop-blur-[2px]">
              
              {/* Left: Hamburger + Logo */}
              <div className="flex items-center gap-3">
                 <button 
                   onClick={() => setIsSidebarOpen(true)}
                   className="p-2 -ml-2 rounded-full hover:bg-white/10 transition-colors"
                 >
                   <Menu size={24} className="text-slate-200" />
                 </button>
                 <span className="text-lg font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                   Infinity AI
                 </span>
              </div>

              {/* Right: Empty (Removed Popup) */}
              <div className="w-8"></div>
          </header>
      )}

      {/* --- SIDEBAR --- */}
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        userSettings={userSettings}
        onNewChat={handleNewChat}
        onOpenLibrary={() => setView('LIBRARY')}
        onOpenProfile={() => {
            setView('SETTINGS');
            setSettingsView('PROFILE');
        }}
        onOpenSettings={() => {
            setView('SETTINGS');
            setSettingsView('MAIN');
        }}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
        onTogglePin={handleTogglePin}
      />

      {/* --- MAIN CONTENT AREA --- */}
      <main className="flex-1 w-full h-full relative z-10 flex flex-col pt-16">
          {view === 'HOME' && renderHomeGrid()}
          
          {view === 'CHAT' && (
            <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-40 scroll-smooth custom-scrollbar">
                <div className="max-w-3xl mx-auto">
                    {messages.map((msg) => (
                        <ChatBubble key={msg.id} message={msg} onRegenerate={msg.role === Role.MODEL ? () => handleRegenerate(msg.id) : undefined} language={userSettings.language} />
                    ))}
                    <div ref={messagesEndRef} />
                </div>
            </div>
          )}

          {view === 'LIBRARY' && renderLibrary()}
      </main>

      {/* --- SETTINGS OVERLAY --- */}
      {view === 'SETTINGS' && renderSettings()}

      {/* --- VOICE MODE OVERLAY --- */}
      {view === 'VOICE' && renderVoiceMode()}

      {/* --- DRAWER --- */}
      {renderDrawer()}

      {/* --- BOTTOM FLOATING BAR --- */}
      {(view === 'HOME' || view === 'CHAT') && (
          <div className="fixed bottom-6 left-0 right-0 px-4 md:px-0 z-30">
              <div className="max-w-2xl mx-auto relative">
                
                {/* Mode Tag */}
                {currentMode !== OperationalMode.DEFAULT && (
                    <div className="absolute -top-10 left-4 bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-[0_0_15px_rgba(79,70,229,0.5)] animate-slideUpFade flex items-center gap-1.5 border border-indigo-400/30 backdrop-blur-md">
                         <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                         {currentMode}
                    </div>
                )}
                
                {/* Attachments Preview */}
                {attachments.length > 0 && (
                  <div className="absolute -top-20 left-0 bg-[#111] border border-white/10 p-2 rounded-xl flex gap-2">
                     {attachments.map((att, i) => (
                         <div key={i} className="w-12 h-12 rounded-lg bg-white/10 overflow-hidden relative">
                             {att.mimeType?.startsWith('image') ? <img src={`data:${att.mimeType};base64,${att.data}`} className="w-full h-full object-cover"/> : <div className="flex items-center justify-center h-full"><Paperclip size={16}/></div>}
                             <button onClick={() => setAttachments([])} className="absolute inset-0 bg-black/50 text-white opacity-0 hover:opacity-100 flex items-center justify-center"><X size={12}/></button>
                         </div>
                     ))}
                  </div>
                )}

                <div className="flex items-center gap-2 bg-[#1e1e1e]/80 backdrop-blur-xl border border-white/10 p-2 rounded-full shadow-2xl shadow-black/50">
                    {/* Left Action (+) */}
                    <button 
                        onClick={() => setIsDrawerOpen(true)}
                        className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 transition-colors"
                    >
                        <Plus size={20} />
                    </button>

                    {/* Input */}
                    <input 
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder={isListening ? "Listening..." : "Ask Infinity..."}
                        className="flex-1 bg-transparent border-none outline-none text-slate-200 placeholder-slate-500 px-2 font-medium"
                    />

                    {/* Right Action (Voice/Send) */}
                    {inputValue.trim() || attachments.length > 0 ? (
                        <button 
                            onClick={() => handleSendMessage()} 
                            disabled={isTyping}
                            className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:scale-100"
                        >
                            {isTyping ? <Loader2 size={18} className="animate-spin"/> : <Send size={18} fill="currentColor" />}
                        </button>
                    ) : (
                        <div className="flex items-center gap-1">
                            {/* Blue Voice Icon */}
                            <button 
                                onClick={handleVoiceToggle}
                                className="w-10 h-10 rounded-full bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white flex items-center justify-center transition-all"
                            >
                                <div className="relative">
                                     <div className="absolute inset-0 bg-blue-400 blur-md opacity-20"></div>
                                     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                                         <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                         <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                         <line x1="12" y1="19" x2="12" y2="23" />
                                         <line x1="8" y1="23" x2="16" y2="23" />
                                     </svg>
                                </div>
                            </button>
                        </div>
                    )}
                </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default App;