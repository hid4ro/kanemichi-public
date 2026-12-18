import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

interface NotificationOverlayProps {
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  confirm: { title: string; message: string; onConfirm: () => void; isDanger?: boolean } | null;
  onCloseConfirm: () => void;
  isPlainMode: boolean;
}

export const NotificationOverlay: React.FC<NotificationOverlayProps> = ({
  toast,
  confirm,
  onCloseConfirm,
  isPlainMode
}) => {
  return (
    <>
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -50, x: '-50%' }}
            className="fixed top-6 left-1/2 z-[300] pointer-events-none"
          >
            <div className={`px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 backdrop-blur-md border ${
              toast.type === 'success' ? 'bg-emerald-500/90 border-emerald-400 text-white' :
              toast.type === 'error' ? 'bg-destructive/90 border-destructive/50 text-white' :
              'bg-blue-500/90 border-blue-400 text-white'
            }`}>
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
              {toast.type === 'error' && <AlertCircle className="w-5 h-5" />}
              {toast.type === 'info' && <Info className="w-5 h-5" />}
              <span className="font-bold text-sm">{toast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Modal */}
      <AnimatePresence>
        {confirm && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`w-full max-w-sm p-6 rounded-3xl shadow-2xl border-2 ${
                'bg-card border-border'
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className={`p-2 rounded-xl ${confirm.isDanger ? 'bg-destructive/10 text-destructive' : 'bg-accent/10 text-accent'}`}>
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-primary">{confirm.title}</h3>
              </div>
              
              <p className="text-secondary mb-8 leading-relaxed">
                {confirm.message}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={onCloseConfirm}
                  className="flex-1 py-3 rounded-xl font-bold bg-secondary/10 text-secondary hover:bg-secondary/20 transition-colors"
                >
                  {'キャンセル'}
                </button>
                <button
                  onClick={() => {
                    confirm.onConfirm();
                    onCloseConfirm();
                  }}
                  className={`flex-1 py-3 rounded-xl font-bold text-white transition-all ${
                    confirm.isDanger ? 'bg-destructive hover:bg-destructive/80' : 'bg-accent hover:bg-accent/80'
                  }`}
                >
                  {'実行'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
