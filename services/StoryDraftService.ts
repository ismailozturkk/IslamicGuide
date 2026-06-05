import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  BorderSyncMode,
  StoryBlock,
} from "@/components/shareStory/types";

const DRAFTS_STORAGE_KEY = "@story_drafts";
const MAX_DRAFTS = 50;
const MAX_THUMBNAIL_SIZE = 200_000; // ~200KB data-uri limit

export type StoryDraft = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  blocks: StoryBlock[];
  ratioId: string;
  selectedImageId: string;
  galleryImageUri: string | null;
  backgroundBlur: number;
  scrimOpacity: number;
  imagePadding: number;
  backgroundBorderRadius?: number;
  borderSyncMode?: BorderSyncMode;
  watermarkPosition: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  thumbnailUri?: string;
};

const sanitizeThumbnail = (uri?: string): string | undefined => {
  if (!uri) return undefined;
  if (uri.length > MAX_THUMBNAIL_SIZE) {
    console.warn(`Thumbnail too large (${uri.length} chars), discarding`);
    return undefined;
  }
  return uri;
};

export const StoryDraftService = {
  getDrafts: async (): Promise<StoryDraft[]> => {
    try {
      const data = await AsyncStorage.getItem(DRAFTS_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) {
          console.error("Story drafts data is not an array, resetting");
          await AsyncStorage.removeItem(DRAFTS_STORAGE_KEY);
          return [];
        }
        return parsed.filter(
          (item: any) => item && typeof item === "object" && typeof item.id === "string"
        );
      }
      return [];
    } catch (error) {
      console.error("Error getting story drafts:", error);
      return [];
    }
  },

  getDraftById: async (id: string): Promise<StoryDraft | null> => {
    const drafts = await StoryDraftService.getDrafts();
    return drafts.find((d) => d.id === id) ?? null;
  },

  saveDraft: async (draft: Omit<StoryDraft, "id" | "createdAt" | "updatedAt">): Promise<StoryDraft> => {
    try {
      const drafts = await StoryDraftService.getDrafts();
      const newDraft: StoryDraft = {
        ...draft,
        thumbnailUri: sanitizeThumbnail(draft.thumbnailUri),
        id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      drafts.unshift(newDraft);
      // Enforce max drafts limit
      const trimmed = drafts.slice(0, MAX_DRAFTS);
      await AsyncStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(trimmed));
      return newDraft;
    } catch (error) {
      console.error("Error saving story draft:", error);
      throw error;
    }
  },
  
  updateDraft: async (id: string, updates: Partial<Omit<StoryDraft, "id" | "createdAt" | "updatedAt">>): Promise<boolean> => {
    try {
      const drafts = await StoryDraftService.getDrafts();
      const index = drafts.findIndex((d) => d.id === id);
      if (index > -1) {
        const sanitizedUpdates = {
          ...updates,
          ...(updates.thumbnailUri !== undefined
            ? { thumbnailUri: sanitizeThumbnail(updates.thumbnailUri) }
            : {}),
        };
        drafts[index] = { ...drafts[index], ...sanitizedUpdates, updatedAt: Date.now() };
        await AsyncStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
        return true;
      }
      return false;
    } catch (error) {
      console.error("Error updating story draft:", error);
      throw error;
    }
  },

  deleteDraft: async (id: string): Promise<void> => {
    try {
      const drafts = await StoryDraftService.getDrafts();
      const filtered = drafts.filter((d) => d.id !== id);
      await AsyncStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error("Error deleting story draft:", error);
      throw error;
    }
  },
};
