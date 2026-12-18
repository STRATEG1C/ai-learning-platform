import { useMatches } from 'react-router';

/** What a route tells the app shell about its page, as its `handle`. */
export interface RouteHandle {
  /** The page fills the screen below the header instead of scrolling (the world map). */
  fillScreen?: boolean;
}

export function useFillScreen(): boolean {
  return useMatches().some((match) => (match.handle as RouteHandle | undefined)?.fillScreen);
}
