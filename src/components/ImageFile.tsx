import {useState} from 'react';

export function ImageFile({onChange}: {onChange: (value: string) => void}) {
  const [error, setError] = useState('');
  return <label className="my-2 block text-xs">Telefon yoki kompyuterdan rasm yuklash
    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
      const file = e.currentTarget.files?.[0];
      if (!file) return;
      setError('');
      try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        const value = canvas.toDataURL('image/webp', 0.74);
        if (value.length > 180000 || !value.startsWith('data:image/webp;base64,')) throw new Error();
        onChange(value);
      } catch { setError('Kichikroq JPG, PNG yoki WebP rasm tanlang.'); }
    }}/>{error && <span role="alert">{error}</span>}
  </label>;
}
