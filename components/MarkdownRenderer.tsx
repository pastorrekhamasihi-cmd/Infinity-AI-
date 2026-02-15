import React from 'react';
import { Download, Maximize2 } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const parts = content.split(/(```[\s\S]*?```)/g);

  const handleDownload = (src: string) => {
    try {
      const link = document.createElement('a');
      link.href = src;
      // Generate a filename with a timestamp
      link.download = `infinity-ai-generated-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Failed to download image", error);
    }
  };

  return (
    <div className="text-sm md:text-[15px] leading-7 font-light tracking-wide space-y-3">
      {parts.map((part, index) => {
        // Handle Code Blocks
        if (part.startsWith('```')) {
          const match = part.match(/```(\w+)?\n([\s\S]*?)```/);
          const lang = match ? match[1] : '';
          const code = match ? match[2] : part.replace(/```/g, '');
          
          return (
            <div key={index} className="my-5 rounded-xl overflow-hidden border border-white/10 bg-[#0a0a0a] shadow-inner group">
              {lang && (
                <div className="px-4 py-2 bg-white/5 text-[10px] text-slate-400 font-mono border-b border-white/5 uppercase tracking-wider flex justify-between items-center">
                  <span>{lang}</span>
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/20"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/20"></div>
                  </div>
                </div>
              )}
              <div className="p-4 overflow-x-auto custom-scrollbar">
                <pre className="font-mono text-xs md:text-sm text-blue-100/90">
                  <code>{code}</code>
                </pre>
              </div>
            </div>
          );
        }

        // Handle Regular Text
        const paragraphs = part.split('\n\n');
        
        return (
          <React.Fragment key={index}>
            {paragraphs.map((p, pIndex) => {
              if (!p.trim()) return null;
              
              const segments = p.split(/(\*\*.*?\*\*|!\[.*?\]\(.*?\)|\[.*?\]\(.*?\)|`.*?`)/g);
              
              return (
                <p key={pIndex} className="mb-3 last:mb-0 break-words text-slate-300">
                  {segments.map((segment, sIndex) => {
                    // Bold
                    if (segment.startsWith('**') && segment.endsWith('**')) {
                      return <strong key={sIndex} className="font-semibold text-white/90">{segment.slice(2, -2)}</strong>;
                    }
                    // Images: ![alt](src)
                    if (segment.startsWith('![') && segment.includes('](') && segment.endsWith(')')) {
                      const imgMatch = segment.match(/!\[(.*?)\]\((.*?)\)/);
                      if (imgMatch) {
                        const src = imgMatch[2];
                        const alt = imgMatch[1];
                        return (
                          <div key={sIndex} className="block my-6">
                            <div className="relative group rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-[#050505] max-w-full md:max-w-lg mx-auto md:mx-0">
                              <img 
                                src={src} 
                                alt={alt} 
                                className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105" 
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between p-4">
                                <span className="text-xs text-slate-300 font-medium truncate flex-1 mr-4">{alt || 'Generated Image'}</span>
                                <button
                                  onClick={() => handleDownload(src)}
                                  className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-full hover:bg-indigo-400 hover:text-white transition-all shadow-lg active:scale-95 font-medium text-xs"
                                  title="Download Image"
                                >
                                  <Download size={14} />
                                  Download
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      }
                    }
                    // Inline Code
                    if (segment.startsWith('`') && segment.endsWith('`')) {
                      return <code key={sIndex} className="bg-white/10 px-1.5 py-0.5 rounded text-indigo-300 font-mono text-xs border border-white/5">{segment.slice(1, -1)}</code>;
                    }
                    // Links
                    if (segment.startsWith('[') && segment.includes('](') && segment.endsWith(')')) {
                      const linkMatch = segment.match(/\[(.*?)\]\((.*?)\)/);
                      if (linkMatch) {
                        return (
                          <a 
                            key={sIndex} 
                            href={linkMatch[2]} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-indigo-400 hover:text-indigo-300 underline underline-offset-4 decoration-indigo-500/30 transition-colors"
                          >
                            {linkMatch[1]}
                          </a>
                        );
                      }
                    }
                    // Plain text
                    return <span key={sIndex}>{segment}</span>;
                  })}
                </p>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};