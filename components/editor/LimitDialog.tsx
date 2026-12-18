'use client';

import React from 'react';
import { MAX_TOTAL_CHARS } from '@/lib/validation';
import { Modal } from '../ui/Modal';

interface LimitDialogProps {
  open: boolean;
  onClose: () => void;
  totalChars: number;
}

export function LimitDialog({ open, onClose, totalChars }: LimitDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title="Save limit exceeded" maxWidth="440px">
      <div className="space-y-4">
        <p className="text-[14px] leading-[1.5]" style={{ color: 'var(--text-secondary)' }}>
          Saving is disabled because this pen has{' '}
          <strong className="tabular-nums" style={{ color: 'var(--status-error)' }}>
            {totalChars.toLocaleString('en-US')}
          </strong>{' '}
          characters, which exceeds the{' '}
          <strong className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {MAX_TOTAL_CHARS.toLocaleString('en-US')}
          </strong>{' '}
          character limit across HTML, CSS, and JS.
        </p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[6px] px-4 text-[13px] font-medium"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-on-solid)',
            }}
          >
            Back to Editor
          </button>
        </div>
      </div>
    </Modal>
  );
}
