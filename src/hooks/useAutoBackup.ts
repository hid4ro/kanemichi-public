import { useEffect, useRef } from 'react';
import { uploadBackup } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface AutoBackupProps {
  enabled: boolean;
  interval: number;
  supabaseUser: User | null;
  data: any;
  onBackupSuccess?: (time: string) => void;
}

export const useAutoBackup = ({
  enabled,
  interval,
  supabaseUser,
  data,
  onBackupSuccess
}: AutoBackupProps) => {
  
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const uploadToSupabase = async (retryCount = 0) => {
    if (!supabaseUser) return;
    
    try {
      const { error } = await uploadBackup(supabaseUser.id, dataRef.current);
      if (error) throw error;
      
      const time = new Date().toLocaleString('ja-JP');
      if (onBackupSuccess) {
        onBackupSuccess(time);
      }
      console.log(`Successfully uploaded backup to Supabase Storage at ${time}`);
    } catch (error) {
      console.error(`Supabase Upload Attempt ${retryCount + 1} failed:`, error);
      if (retryCount < 3) {
        // Exponential backoff: 2s, 4s, 8s
        const delay = Math.pow(2, retryCount + 1) * 1000;
        setTimeout(() => uploadToSupabase(retryCount + 1), delay);
      }
    }
  };

  useEffect(() => {
    if (!enabled || !supabaseUser) return;

    const intervalId = setInterval(() => {
      uploadToSupabase();
    }, interval * 60 * 1000);

    // Backup when page is hidden (e.g., tab closed, switched)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        uploadToSupabase();
      }
    };
    
    const handleBeforeUnload = () => {
      uploadToSupabase();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [enabled, interval, supabaseUser]);

  return {
    manualBackup: uploadToSupabase
  };
};
