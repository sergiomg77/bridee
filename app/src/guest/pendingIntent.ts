import AsyncStorage from '@react-native-async-storage/async-storage';

import logger from '../lib/logger';
import { recordSwipe } from '../services/swipe/swipeService';
import { saveBoutique } from '../services/boutique/boutiqueService';
import { saveListing } from '../services/marketplace/marketplaceService';

// What a web guest was doing when she decided to sign up. It is stored because Google sign-in and
// the email confirmation link both leave the page; afterwards she returns to the same page and
// the dress she liked (or boutique she saved) is saved for her.

export type GuestAction = {
  type: 'like_dress' | 'save_boutique' | 'save_listing';
  id: string;
};

export type PendingIntent = {
  path: string;
  action: GuestAction | null;
  savedAt: number;
};

const STORAGE_KEY = 'bridee_guest_intent';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export async function storeIntent(action: GuestAction | null): Promise<void> {
  try {
    const intent: PendingIntent = { path: window.location.pathname, action, savedAt: Date.now() };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(intent));
  } catch (err) {
    logger.error('storeIntent failed', err);
  }
}

export async function clearIntent(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    logger.error('clearIntent failed', err);
  }
}

// Reads the stored intent and removes it, so it runs once
export async function takeIntent(): Promise<PendingIntent | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    await AsyncStorage.removeItem(STORAGE_KEY);
    const intent = JSON.parse(raw) as PendingIntent;
    return Date.now() - intent.savedAt < MAX_AGE_MS ? intent : null;
  } catch (err) {
    logger.error('takeIntent failed', err);
    return null;
  }
}

export async function runGuestAction(action: GuestAction): Promise<{ error: string | null }> {
  switch (action.type) {
    case 'like_dress':
      return recordSwipe(action.id, 'like');
    case 'save_boutique':
      return saveBoutique(action.id);
    case 'save_listing':
      return saveListing(action.id);
  }
}
