import { useEffect, useState } from 'react';

export interface FacebookPreviewData {
  author: string;
  description: string;
  image: string;
}

export function useFacebookPreview(url?: string) {
  const [preview, setPreview] = useState<FacebookPreviewData | null>(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!url) {
      setPreview(null);
      setLoading(false);
      setError('');
      return;
    }

    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const load = async () => {
      try {
        const response = await fetch(`/api/public/facebook-preview?url=${encodeURIComponent(url)}`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        const data = (await response.json()) as FacebookPreviewData & { error?: string };
        if (!response.ok) throw new Error(data.error || 'No fue posible cargar la publicación de Facebook.');
        if (active) setPreview(data);
      } catch (reason) {
        if (active && !controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : 'No fue posible cargar la publicación de Facebook.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [url]);

  return { preview, loading, error };
}
