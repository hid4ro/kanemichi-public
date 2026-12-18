import React from 'react';
import { AlertTriangle, Calendar, X, RefreshCw, Send } from 'lucide-react';
import Markdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';

interface RecapModalProps {
  isOpen: boolean;
  isPlainMode: boolean;
  setIsPlainMode: (isPlain: boolean) => void;
  recapStep: 'select' | 'loading' | 'result';
  recapData: any;
  aiName: string;
  aiReplyInput: string;
  setAiReplyInput: (value: string) => void;
  handleGenerateRecap: (mode: 'plain' | 'alt') => void;
  handleRecapReply: () => void;
  onClose: () => void;
  recapScrollRef: React.RefObject<HTMLDivElement | null>;
  recapEndRef: React.RefObject<HTMLDivElement | null>;
  isLandscape?: boolean;
}

const RecapModal: React.FC<RecapModalProps> = ({
  isOpen,
  isPlainMode,
  setIsPlainMode,
  recapStep,
  recapData,
  aiName,
  aiReplyInput,
  setAiReplyInput,
  handleGenerateRecap,
  handleRecapReply,
  onClose,
  recapScrollRef,
  recapEndRef,
  isLandscape,
}) => {

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] overflow-y-auto bg-background-glass backdrop-blur-md flex items-center justify-center p-0 md:p-4"
    >
      <div className={`w-full h-full md:max-w-4xl md:h-[90vh] flex flex-col ${isLandscape ? 'flex-row' : ''} lg:flex-col relative overflow-hidden shrink-0 ${recapStep === 'select' ? 'animate-plain-alt-pulse bg-background-glass backdrop-blur-md md:rounded-3xl md:border-2' : ('bg-background md:rounded-3xl md:border border-border')}`}>
        
        {/* Header */}
        <div className="p-4 border-b bg-card border-border flex justify-between items-center">
          <h2 className="text-lg font-bold flex items-center gap-2 text-primary">
            <Calendar className="w-5 h-5 text-accent" />
            先月の振り返り
          </h2>
          <button onClick={onClose} className="p-2 rounded-full transition-colors hover:bg-accent/10 text-muted hover:text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex flex-col relative z-10 flex-1 min-h-0 relative">
          
          <div ref={recapScrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 overscroll-contain min-h-0">
            <div className="max-w-3xl mx-auto w-full space-y-4 min-h-full flex flex-col relative">
              <AnimatePresence mode="wait">
                {recapStep === 'loading' && (
                  <motion.div 
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col items-center justify-center flex-1 space-y-4 py-12"
                  >
                    <div className="animate-pulse font-bold text-lg text-primary">
                      データを分析中...
                    </div>
                  </motion.div>
                )}

                {recapStep === 'result' && recapData && (
                  <motion.div 
                    key="result"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="flex flex-col gap-4 flex-1"
                  >
                    {/* Error State */}
                    {recapData.isError ? (
                      <div className="flex flex-col items-center gap-4 p-6 rounded-2xl border m-4 border-destructive/20 bg-destructive/5">
                        <AlertTriangle className="w-10 h-10 text-destructive" />
                        <p className="font-bold text-destructive">
                          振り返りの生成に失敗しました。
                        </p>
                        <button 
                          onClick={() => handleGenerateRecap('plain')}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all bg-accent hover:bg-accent/80 text-white"
                        >
                          <RefreshCw className="w-4 h-4" />
                          再試行
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-start w-full">
                          <div className="flex flex-col gap-1 w-full">
                            <div className="text-xs font-bold ml-1 text-muted">
                              {aiName || 'アドバイザー'}
                            </div>
                            <div className="rounded-2xl p-4 text-sm md:text-base font-bold leading-relaxed bg-transparent text-primary w-full text-left">
                              <div className="whitespace-pre-wrap text-left"><Markdown>{recapData.text}</Markdown></div>
                            </div>
                          </div>
                        </div>
                        {recapData.messages && recapData.messages.map((msg: any, i: number) => (
                          <div key={i} className={`flex flex-col w-full ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                            {msg.role === 'user' && <div className="text-xs font-bold mb-1 mr-2 text-muted">あなた</div>}
                            {msg.role === 'model' && <div className="text-xs font-bold mb-1 ml-2 text-muted">{aiName || 'アドバイザー'}</div>}
                            <div className={`rounded-2xl p-4 text-sm md:text-base font-bold leading-relaxed shadow-lg ${msg.role === 'user' ? 'bg-accent text-white border border-accent/50' : 'bg-transparent text-primary'} w-full text-left`}>
                              <div className="whitespace-pre-wrap text-left"><Markdown>{msg.text}</Markdown></div>
                            </div>
                          </div>
                        ))}
                        {recapData.isReplyLoading && (
                          <div className="flex justify-start w-full">
                            <div className="p-4 rounded-2xl rounded-tl-none animate-pulse bg-accent text-white">
                              <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full animate-bounce bg-white" style={{ animationDelay: '0s' }} />
                                <div className="w-2 h-2 rounded-full animate-bounce bg-white" style={{ animationDelay: '0.2s' }} />
                                <div className="w-2 h-2 rounded-full animate-bounce bg-white" style={{ animationDelay: '0.4s' }} />
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <div ref={recapEndRef} />
        </div>

        {recapStep === 'result' && !recapData?.isError && (
          <div className="p-4 border-t bg-card border-border">
            <div className="flex gap-3 max-w-3xl mx-auto w-full mb-4">
              <input
                type="text"
                value={aiReplyInput}
                onChange={(e) => setAiReplyInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRecapReply()}
                placeholder="質問を入力..."
                className="flex-1 bg-transparent border rounded-xl px-4 py-3 outline-none transition-all font-bold border-border focus:border-accent text-primary bg-background"
              />
              <button onClick={handleRecapReply} disabled={recapData.isReplyLoading || !aiReplyInput.trim()} className="px-6 py-2 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center bg-accent hover:bg-accent/80 text-white">
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default RecapModal;
