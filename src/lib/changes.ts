/**
 * Lets the core say "the diary changed" without knowing who cares. Sync listens
 * to push changes; the storage check listens to know when there's something to
 * protect. Merging a backup doesn't count: nothing new was written here.
 */
type Listener = () => void;

function signal() {
  const listeners = new Set<Listener>();
  return {
    on(fn: Listener) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    emit() {
      for (const fn of listeners) fn();
    },
  };
}

const changed = signal();
const wiped = signal();

export const onDiaryChange = changed.on;
export const diaryChanged = changed.emit;
/** Everything on the device was deleted, so forget anything held in memory too. */
export const onWipe = wiped.on;
export const dataWiped = wiped.emit;
