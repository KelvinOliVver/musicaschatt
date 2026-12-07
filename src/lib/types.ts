export type TrackSource = "youtube" | "instagram" | "tiktok";

export interface QueueItem {
  /** Stable local id for React keys and queue operations. */
  id: string;
  roomSlug?: string;
  approvalStatus?: "approved" | "pending" | "rejected";
  source: TrackSource;
  /** YouTube video id. */
  trackId: string;
  url: string;
  title: string | null;
  author: string | null;
  thumbnail: string | null;
  /** Display name of the friend who added the track. */
  requestedBy: string;
  /** Optional color for the friend who added the track. */
  requesterColor: string | null;
  /** Legacy priority flag retained for existing queue ordering. */
  priority: boolean;
  addedAt: number;
  /** When playback finished, used by the history timeline. */
  playedAt?: number | null;
  /** Posição fracionária usada para ordenar/reordenar a fila. */
  position: number;
  /** Última posição de playback gravada pelo host (segundos). */
  playbackPosition: number;
  durationSeconds?: number | null;
  /** Se o host marcou a música como pausada. */
  isPaused: boolean;
  /** Timestamp (ms) do último heartbeat de playback. */
  stateUpdatedAt: number;
}