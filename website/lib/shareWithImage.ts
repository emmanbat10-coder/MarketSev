'use client';

import { useEffect, useRef } from 'react';

export function useShareImage(imageUrl: string | null, filename: string) {
  const fileRef = useRef<File | null>(null);
  const promiseRef = useRef<Promise<File | null>>(Promise.resolve(null));

  useEffect(() => {
    let cancelled = false;
    fileRef.current = null;

    promiseRef.current = (async () => {
      if (!imageUrl) return null;

      try {
        const response = await fetch(imageUrl);
        if (!response.ok) return null;

        const blob = await response.blob();
        if (!blob.size) return null;

        const type = blob.type || 'image/jpeg';
        const extension = type.includes('png') ? 'png' : 'jpg';

        const file = new File(
          [blob],
          filename.replace(/\.[^.]+$/, '') + '.' + extension,
          { type }
        );

        if (!cancelled) fileRef.current = file;
        return file;
      } catch {
        return null;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [imageUrl, filename]);

  return { fileRef, promiseRef };
}

export async function shareWithImage({
  title,
  text,
  file,
}: {
  title: string;
  text: string;
  file: File | null;
}): Promise<'copied' | 'text' | 'shared'> {
  if (navigator.share) {
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ title, text, files: [file] });
      return 'shared';
    }

    await navigator.share({ title, text });
    return 'text';
  }

  if (file) {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(url);
  }

  await navigator.clipboard.writeText(text);
  return 'copied';
}