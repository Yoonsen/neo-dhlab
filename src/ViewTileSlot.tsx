import React, { createContext, useContext, useLayoutEffect } from 'react';

/**
 * Where the view tile (ViewSwitcher) goes. Each panel puts <ViewTileSlot /> first in its own top
 * row, so the tile shares the row with the panel's heading or info line. While no slot is
 * mounted (empty states, compare mode), App shows the tile on a row of its own instead.
 */
export interface ViewTileContextValue {
  tile: React.ReactNode | null;
  /** Called by a mounted slot; returns the cleanup. */
  register: () => () => void;
}

export const ViewTileContext = createContext<ViewTileContextValue>({
  tile: null,
  register: () => () => {},
});

export const ViewTileSlot: React.FC = () => {
  const { tile, register } = useContext(ViewTileContext);
  // Register on whether there is a tile, not on the tile itself (a new element every render).
  const hasTile = tile !== null;
  useLayoutEffect(() => (hasTile ? register() : undefined), [hasTile, register]);
  return tile ? <>{tile}</> : null;
};
