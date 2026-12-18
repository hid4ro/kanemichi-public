export const getProxiedUrl = (url: string) => {
  if (!url) return '';
  
  if (url.startsWith('data:')) return url;
  if (url.startsWith('/api/image-proxy')) return url;

  let targetUrl = url;
  
  // Extract original URL if it was previously saved with weserv proxy
  if (url.startsWith('https://images.weserv.nl')) {
    const match = url.match(/[?&]url=([^&]+)/);
    if (match) {
      targetUrl = decodeURIComponent(match[1]);
    }
  }
  
  return `/api/image-proxy?url=${encodeURIComponent(targetUrl)}`;
};
