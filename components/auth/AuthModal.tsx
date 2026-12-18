'use client';

import React from 'react';
import type { PublicUser } from '@/lib/types';
import { Modal } from '../ui/Modal';
import { AuthForm } from './AuthForm';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: PublicUser) => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Sign in to CodeMan" maxWidth="400px">
      <AuthForm
        onSuccess={(user) => {
          onSuccess(user);
          onClose();
        }}
      />
    </Modal>
  );
}
