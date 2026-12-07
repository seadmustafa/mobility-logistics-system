/** Tiny event channel so the HTTP layer can tell the auth layer that the session is gone. */
type Listener = () => void;
const listeners = new Set<Listener>();

export const authEvents = {
  onSessionExpired(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  emitSessionExpired(): void {
    listeners.forEach((l) => l());
  },
};
