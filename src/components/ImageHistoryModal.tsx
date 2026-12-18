import React from 'react';
import { Clock, X, ExternalLink, ImagePlus, ThumbsDown, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ImageHistoryModalProps {
  showImageHistory: boolean;
  setShowImageHistory: (show: boolean) => void;
  historyTab: 'recent' | 'liked';
  setHistoryTab: (tab: 'recent' | 'liked') => void;
  bgImageHistory: { url: string; link: string; date: string }[];
  likedImages: { url: string; link: string; date: string }[];
  setLikedImages: React.Dispatch<React.SetStateAction<{ url: string; link: string; date: string }[]>>;
  setBgImageUrl: (url: string) => void;
  setBgImageLink: (link?: string) => void;
  handleBlockImage: (url: string, link?: string) => void;
  getProxiedUrl: (url: string) => string;
  blockedImages: string[];
}

const ImageHistoryModal: React.FC<ImageHistoryModalProps> = ({
  showImageHistory,
  setShowImageHistory,
  historyTab,
  setHistoryTab,
  bgImageHistory,
  likedImages,
  setLikedImages,
  setBgImageUrl,
  setBgImageLink,
  handleBlockImage,
  getProxiedUrl,
  blockedImages,
}) => {
  const currentImages = (historyTab === 'recent' ? bgImageHistory : likedImages)
    .filter(img => !blockedImages.includes(img.url));

  return (
    <motion.div 
      key="image-history-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-background-glass backdrop-blur-md overflow-y-auto landscape:overflow-hidden"
    >
          <div className="min-h-screen w-full max-w-7xl mx-auto p-4 md:p-8 landscape:h-screen landscape:min-h-0 flex flex-col landscape:flex-row landscape:gap-8">
            <div className="landscape:w-72 landscape:flex-shrink-0 flex flex-col gap-4 md:gap-6 mb-6 landscape:mb-0">
              {/* Header */}
              <div className="flex justify-between items-center bg-background-glass backdrop-blur-md p-4 rounded-2xl border border-border sticky top-4 z-10 landscape:static">
                <h3 className="text-xl md:text-2xl font-bold text-primary flex items-center gap-3 whitespace-nowrap">
                  <Clock className="w-6 h-6 text-accent" />
                  履歴 & お気に入り
                </h3>
                <button 
                  onClick={() => setShowImageHistory(false)} 
                  className="p-2 rounded-full hover:bg-white/10 text-primary transition-colors landscape:hidden"
                >
                  <X className="w-8 h-8" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex gap-4 landscape:flex-col">
                <button 
                  onClick={() => setHistoryTab('recent')} 
                  className={`flex-1 py-3 md:py-4 rounded-2xl font-bold text-base md:text-lg transition-all border ${
                    historyTab === 'recent' 
                      ? 'bg-accent text-white border-accent shadow-[0_0_20px_var(--accent-primary)]' 
                      : 'bg-card text-accent-secondary border-accent-secondary/30 hover:bg-accent-secondary/10'
                  }`}
                >
                  最近の履歴
                </button>
                <button 
                  onClick={() => setHistoryTab('liked')} 
                  className={`flex-1 py-3 md:py-4 rounded-2xl font-bold text-base md:text-lg transition-all border ${
                    historyTab === 'liked' 
                      ? 'bg-accent text-white border-accent shadow-[0_0_20px_var(--accent-primary)]' 
                      : 'bg-card text-accent-secondary border-accent-secondary/30 hover:bg-accent-secondary/10'
                  }`}
                >
                  お気に入り
                </button>
              </div>

              <div className="hidden landscape:flex flex-1 items-end pb-4">
                <button 
                  onClick={() => setShowImageHistory(false)} 
                  className="w-full py-4 rounded-2xl font-bold text-lg transition-all border bg-card text-primary border-border hover:bg-white/5 flex items-center justify-center gap-2"
                >
                  <X className="w-6 h-6" />
                  閉じる
                </button>
              </div>
            </div>

            {/* Grid Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar landscape:pr-4 pb-20 landscape:pb-0">
              {currentImages.length > 0 ? (
                <div className="grid grid-cols-2 landscape:grid-cols-4 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 items-start content-start">
                  <AnimatePresence mode="popLayout">
                    {currentImages.map((img, i) => {
                      const isLiked = likedImages?.some(p => p.url === img.url);
                      return (
                        <motion.div 
                          key={img.url}
                          layout
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
                          transition={{ 
                            layout: { type: "spring", stiffness: 300, damping: 30 },
                            opacity: { duration: 0.2 }
                          }}
                          className="group rounded-2xl overflow-hidden border border-border bg-card shadow-lg hover:shadow-accent/20 transition-shadow"
                        >
                        {/* Image Container - Aspect Ratio Fixed */}
                        <div 
                          className="relative w-full aspect-[2/3] overflow-hidden cursor-pointer bg-black/20"
                          onClick={() => img.link && window.open(img.link, '_blank')}
                        >
                          <img 
                            src={getProxiedUrl(img.url)} 
                            alt="History" 
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                            referrerPolicy="no-referrer"
                            loading="lazy"
                          />
                          
                          {/* Hover Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none">
                            <ExternalLink className="w-10 h-10 text-white drop-shadow-lg" />
                          </div>
                          
                          {/* Date Label */}
                          {img.date && (
                            <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent text-[10px] md:text-xs text-white/90 text-center pointer-events-none font-mono">
                              {img.date}
                            </div>
                          )}
                        </div>
                        
                        {/* Action Bar */}
                        <div className="p-3 bg-card flex justify-between items-center border-t border-border">
                          <button 
                            onClick={() => {
                              setBgImageUrl(img.url);
                              setBgImageLink(img.link);
                              setShowImageHistory(false);
                            }}
                            className="p-2 rounded-xl hover:bg-white/10 text-primary transition-colors"
                            title="背景にセット"
                          >
                            <ImagePlus className="w-5 h-5" />
                          </button>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleBlockImage(img.url, img.link)}
                              className="p-2 rounded-xl hover:bg-destructive/20 text-accent-secondary hover:text-destructive transition-colors"
                              title="ブロック"
                            >
                              <ThumbsDown className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={() => {
                                if (isLiked) {
                                  setLikedImages(prev => prev.filter(p => p.url !== img.url));
                                } else {
                                  setLikedImages(prev => [img, ...prev]);
                                }
                              }}
                              className={`p-2 rounded-xl hover:bg-accent/20 transition-colors ${isLiked ? 'text-accent' : 'text-accent-secondary'}`}
                              title={isLiked ? "お気に入り解除" : "お気に入り追加"}
                            >
                              <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="w-full py-32 flex flex-col items-center justify-center text-accent-secondary opacity-50">
                  <div className="text-6xl mb-4">
                    {historyTab === 'recent' ? '🕒' : '💖'}
                  </div>
                  <div className="text-xl font-bold">
                    {historyTab === 'recent' ? 'まだ履歴がないみたいね' : 'お気に入りが空っぽだよ？'}
                  </div>
                </div>
              )}
            </div>
          </div>
    </motion.div>
  );
};

export default ImageHistoryModal;
