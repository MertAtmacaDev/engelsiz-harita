import { useLayoutEffect, useState } from "react";

// Next.js does not unmount a page the user leaves, it hides it and runs its effect cleanups
// (cacheComponents). A react-leaflet map is destroyed by those cleanups and never comes back.
// This key changes when the page is hidden, so whatever uses it is created again on return.
export function useRemountKey(): number {
  const [key, setKey] = useState(0);
  useLayoutEffect(() => () => setKey((current) => current + 1), []);
  return key;
}
