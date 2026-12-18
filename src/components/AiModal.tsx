import React from 'react';
import { AlertTriangle, RefreshCw, X, Bot, Send } from 'lucide-react';
import { motion } from 'motion/react';

interface AiModalProps {
  isOpen: boolean;
  isLoading: boolean;
  month: string;
  messages: { role: 'user' | 'model', text: string, imageUrl?: string }[];
  initialPrompt?: string;
  onClose: () => void;
  aiReplyInput: string;
  setAiReplyInput: (val: string) => void;
  onSubmitReply: () => void;
  isPlainMode: boolean;
  aiName: string;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  messagesContainerRef: React.RefObject<HTMLDivElement>;
  isLandscape?: boolean;
}

export default function AiModal({
  isOpen,
  isLoading,
  month,
  messages,
  onClose,
  aiReplyInput,
  setAiReplyInput,
  onSubmitReply,
  isPlainMode,
  aiName,
  messagesEndRef,
  messagesContainerRef,
  isLandscape
}: AiModalProps) {

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background-glass backdrop-blur-md"
    >
      <div className={`w-full h-full md:max-w-4xl md:h-[90vh] flex flex-col relative overflow-hidden ${'bg-paper-2 md:border-[3px] border-ink'}`}>
        
        {/* Header */}
        <div className="p-4 border-b-[3px] border-ink flex justify-between items-center bg-paper-2 z-50 relative">
          <h3 className={`font-bold text-primary flex items-center gap-2 ${''}`}>
            <Bot className="w-6 h-6 text-accent" />
            {aiName || 'アドバイザー'}
          </h3>
          <button 
            aria-label="閉じる" onClick={onClose} 
            className="p-2 hover:bg-accent/10 rounded-full text-muted hover:text-primary transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Dialogue / Message Area */}
        <div className={`flex flex-col relative z-10 flex-1 overflow-hidden bg-background`}>
          
          {/* Messages Container */}
          <div ref={messagesContainerRef} className={`flex-1 overflow-y-auto p-6 space-y-4 overscroll-contain scrollbar-hide`}>
            <div className="max-w-3xl mx-auto w-full space-y-4">
              {messages.length === 0 && isLoading && (
                 <div className="animate-pulse font-bold text-lg text-primary">
                   {'分析中...'}
                 </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex flex-col w-full ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  {msg.role === 'user' && (
                    <div className={`text-xs font-bold mb-1 mr-2 ${'text-muted'}`}>あなた</div>
                  )}
                  {msg.role === 'model' && (
                    <div className={`text-xs font-bold mb-1 ml-2 ${'text-muted'}`}>
                      {aiName || 'アドバイザー'}
                    </div>
                  )}
                  <div className={`p-4 text-base leading-relaxed ${
                    msg.role === 'user' 
                      ? ('bg-ink text-paper')
                      : ('bg-paper-2 text-primary border-s-[3px] border-ink w-full text-left')
                  }`}>
                    
                    <div className="whitespace-pre-wrap text-left">
                      <p>{msg.text}</p>
                    </div>
                  </div>
                </div>
              ))}
              
              {isLoading && messages.length > 0 && (
                <div className="flex justify-start">
                  <div className={`p-2 rounded-full motion-safe:animate-pulse ${'bg-accent'}`}></div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input Area */}
          <div className={`p-4 border-t ${'bg-paper-2 border-ink'}`}>
            <div className="flex gap-3 max-w-3xl mx-auto w-full">
              <input
                type="text"
                value={aiReplyInput || ''}
                onChange={(e) => setAiReplyInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && onSubmitReply()}
                placeholder={'質問を入力...'}
                className={`flex-1 bg-transparent border rounded-xl px-4 py-3 outline-none transition-colors font-bold ${'border-border focus:border-accent text-primary bg-background'}`}
              />
              <button
                aria-label="送信" onClick={onSubmitReply}
                disabled={isLoading || !aiReplyInput.trim()}
                className={`px-6 py-2 rounded-xl font-bold transition-colors disabled:opacity-50 flex items-center justify-center ${'bg-accent hover:bg-accent/80 text-white'}`}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
