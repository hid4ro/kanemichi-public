export interface ImageRecord {
  url: string;
  link: string;
  date: string;
}

export const getBgImageHistory = (): ImageRecord[] => {
  try {
    const saved = localStorage.getItem('kane_bgImageHistory');
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error('Failed to load bgImageHistory', e);
    return [];
  }
};

export const saveBgImageHistory = (history: ImageRecord[]) => {
  localStorage.setItem('kane_bgImageHistory', JSON.stringify(history));
};

export const getLikedImages = (): ImageRecord[] => {
  try {
    const saved = localStorage.getItem('kane_likedImages');
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error('Failed to load likedImages', e);
    return [];
  }
};

export const saveLikedImages = (images: ImageRecord[]) => {
  localStorage.setItem('kane_likedImages', JSON.stringify(images));
};
