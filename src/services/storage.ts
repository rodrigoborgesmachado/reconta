import type {
  ParsedChat,
  Filters,
  MomentEdit,
  ParseOptions,
  WrappedCreative,
  StorySettings,
  Analysis,
} from "../core/types";
export interface SavedSettings {
  wrappedYears?: Record<string, Analysis>;
  wrappedAI?: WrappedCreative | null;
  filters: Filters;
  edits: Record<string, MomentEdit>;
  options: ParseOptions;
  storySettings: StorySettings;
}
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("wpp-group-data", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("chats");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function saveChat(
  chat: ParsedChat,
  name: string,
  settings?: SavedSettings,
) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("chats", "readwrite");
      tx.objectStore("chats").put({ chat, name, settings }, "current");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function loadChat(): Promise<
  { chat: ParsedChat; name: string; settings?: SavedSettings } | undefined
> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const request = db
        .transaction("chats")
        .objectStore("chats")
        .get("current");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}
export async function clearStorage() {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase("wpp-group-data");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () =>
      reject(
        new Error(
          "Feche outras abas deste aplicativo para limpar o banco local.",
        ),
      );
  });
  localStorage.removeItem("wpp-theme");
}
