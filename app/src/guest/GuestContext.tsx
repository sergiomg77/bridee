import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import SignUpModal from '../components/auth/SignUpModal';
import logger from '../lib/logger';
import { runGuestAction, takeIntent, type GuestAction } from './pendingIntent';

// Web only: visitors can browse without an account and are asked to sign up at major actions.
// On iOS and Android there are no guests, so isGuest is always false there.

export type SignUpReason = 'tryon' | 'contact' | 'book' | 'save' | 'review' | 'report' | 'dna' | 'messages' | 'profile';

type GuestContextValue = {
  isGuest: boolean;
  // Asks a guest to sign up. The action, if any, is carried out once she has an account.
  promptSignUp: (reason: SignUpReason, action?: GuestAction) => void;
  // The guest action that was carried out after sign-up, so the open screen can show it as saved
  completedAction: GuestAction | null;
};

const GuestContext = createContext<GuestContextValue>({
  isGuest: false,
  promptSignUp: () => undefined,
  completedAction: null,
});

export function useGuest(): GuestContextValue {
  return useContext(GuestContext);
}

type Props = {
  isGuest: boolean;
  // Action stored before a Google sign-in or email confirmation reloaded the page
  initialAction: GuestAction | null;
  children: React.ReactNode;
};

export function GuestProvider({ isGuest, initialAction, children }: Props) {
  const [prompt, setPrompt] = useState<{ reason: SignUpReason; action: GuestAction | null } | null>(null);
  const [completedAction, setCompletedAction] = useState<GuestAction | null>(null);
  const wasGuest = useRef(isGuest);

  const promptSignUp = useCallback((reason: SignUpReason, action?: GuestAction) => {
    setPrompt({ reason, action: action ?? null });
  }, []);

  const complete = useCallback(async (action: GuestAction) => {
    const { error } = await runGuestAction(action);
    if (error) {
      logger.error('GuestProvider: action after sign-up failed', { action, error });
      return;
    }
    setCompletedAction(action);
  }, []);

  useEffect(() => {
    if (initialAction) complete(initialAction);
  }, [initialAction, complete]);

  // Signed in without leaving the page (email and password)
  useEffect(() => {
    if (wasGuest.current && !isGuest) {
      setPrompt(null);
      takeIntent().then((intent) => {
        if (intent?.action) complete(intent.action);
      });
    }
    wasGuest.current = isGuest;
  }, [isGuest, complete]);

  const value = useMemo(
    () => ({ isGuest, promptSignUp, completedAction }),
    [isGuest, promptSignUp, completedAction],
  );

  return (
    <GuestContext.Provider value={value}>
      {children}
      {isGuest && prompt ? (
        <SignUpModal reason={prompt.reason} action={prompt.action} onClose={() => setPrompt(null)} />
      ) : null}
    </GuestContext.Provider>
  );
}
