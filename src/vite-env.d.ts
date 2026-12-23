/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The score server's address for this game. Unset: high scores stay in the browser. */
  readonly VITE_SCORES_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
