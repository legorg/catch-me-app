import { useState } from 'react';

/** Android: the map type's dropdown menu, opened by its control; choosing a type closes it. */
export function useMapTypeMenu<T>(onChange: (mapType: T) => void) {
  const [open, setOpen] = useState(false);
  const show = () => setOpen(true);
  const close = () => setOpen(false);
  const choose = (mapType: T) => {
    onChange(mapType);
    setOpen(false);
  };
  return { open, show, close, choose };
}
