'use client';

import React, { useState, useEffect } from 'react';
import { Trash2, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  itemName?: string;
  itemCode?: string;
  warningNote?: string;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'danger' | 'warning' | 'primary' | 'success';
  requireReason?: boolean;
  loading?: boolean;
  loadingText?: string;
  onConfirm: (reason?: string) => void;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  title,
  message,
  itemName,
  itemCode,
  warningNote,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'danger',
  requireReason = false,
  loading = false,
  loadingText = 'Processing...',
  onConfirm,
  onCancel,
}) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setReason('');
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  const renderIcon = () => {
    switch (confirmVariant) {
      case 'danger':
        return <Trash2 size={24} strokeWidth={1.9} />;
      case 'warning':
        return <AlertTriangle size={24} strokeWidth={1.9} />;
      case 'success':
        return <CheckCircle2 size={24} strokeWidth={1.9} />;
      default:
        return <Info size={24} strokeWidth={1.9} />;
    }
  };

  return (
    <div
      className="pms-confirm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pms-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <div className="pms-confirm-dialog">
        <button
          type="button"
          className="pms-confirm-close"
          onClick={onCancel}
          disabled={loading}
          aria-label="Close dialog"
          title="Close"
        >
          <X size={16} strokeWidth={2} />
        </button>

        <div className="pms-confirm-body">
          <div className={`pms-confirm-icon pms-confirm-icon--${confirmVariant}`} aria-hidden="true">
            {renderIcon()}
          </div>

          <h5 id="pms-confirm-title" className="pms-confirm-title">
            {title}
          </h5>

          <p className="pms-confirm-message">{message}</p>

          {(itemName || itemCode) && (
            <div className="pms-confirm-target">
              {itemName && <span className="pms-confirm-target-name">{itemName}</span>}
              {itemCode && <span className="pms-confirm-target-code">CODE: {itemCode}</span>}
            </div>
          )}

          {warningNote && (
            <div className={`pms-confirm-note pms-confirm-note--${confirmVariant}`}>
              <AlertTriangle size={15} strokeWidth={1.9} className="pms-confirm-note-icon" aria-hidden="true" />
              <span>{warningNote}</span>
            </div>
          )}

          {requireReason && (
            <div className="pms-confirm-reason">
              <label htmlFor="pms-confirm-reason-input" className="pms-confirm-reason-label">
                Reason / Justification
              </label>
              <textarea
                id="pms-confirm-reason-input"
                className="pms-confirm-textarea"
                rows={2}
                placeholder="Provide reason for audit log..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={loading}
              />
            </div>
          )}
        </div>

        <div className="pms-confirm-footer">
          <button
            type="button"
            className="pms-confirm-btn pms-confirm-btn--cancel"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`pms-confirm-btn pms-confirm-btn--${confirmVariant}`}
            onClick={() => onConfirm(reason)}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                <span>{loadingText}</span>
              </>
            ) : (
              <span>{confirmText}</span>
            )}
          </button>
        </div>
      </div>

      <style jsx>{`
        .pms-confirm-backdrop {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          height: 100dvh;
          background-color: color-mix(in srgb, var(--pms-sidebar-bg) 68%, transparent);
          backdrop-filter: blur(6px);
          z-index: 1100;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          animation: pmsConfirmFade 0.16s ease-out;
        }

        .pms-confirm-dialog {
          position: relative;
          width: 100%;
          max-width: 440px;
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 18px;
          overflow: hidden;
          box-shadow: 0 28px 60px -16px color-mix(in srgb, var(--pms-sidebar-bg) 42%, transparent);
          animation: pmsConfirmScale 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .pms-confirm-close {
          position: absolute;
          top: 14px;
          right: 14px;
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: none;
          background: transparent;
          color: var(--pms-text-muted);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 0.15s ease, color 0.15s ease;
        }

        .pms-confirm-close:hover:not(:disabled) {
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
        }

        .pms-confirm-body {
          padding: 28px 24px 22px;
          text-align: center;
        }

        .pms-confirm-icon {
          width: 56px;
          height: 56px;
          margin: 0 auto 14px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .pms-confirm-icon--danger {
          background-color: color-mix(in srgb, var(--pms-danger) 12%, var(--pms-card-bg));
          color: var(--pms-danger);
          box-shadow: 0 0 0 6px color-mix(in srgb, var(--pms-danger) 8%, transparent);
        }

        .pms-confirm-icon--warning {
          background-color: color-mix(in srgb, var(--pms-warning) 16%, var(--pms-card-bg));
          color: var(--pms-warning);
          box-shadow: 0 0 0 6px color-mix(in srgb, var(--pms-warning) 10%, transparent);
        }

        .pms-confirm-icon--success {
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
          color: var(--pms-success);
          box-shadow: 0 0 0 6px color-mix(in srgb, var(--pms-success) 8%, transparent);
        }

        .pms-confirm-icon--primary {
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
          box-shadow: 0 0 0 6px color-mix(in srgb, var(--pms-primary) 8%, transparent);
        }

        .pms-confirm-title {
          margin: 0 0 8px;
          font-family: 'Poppins', sans-serif;
          font-size: 1.15rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.3;
        }

        .pms-confirm-message {
          margin: 0;
          font-size: 0.875rem;
          line-height: 1.55;
          color: var(--pms-secondary);
        }

        .pms-confirm-target {
          margin-top: 14px;
          padding: 10px 14px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .pms-confirm-target-name {
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--pms-text-main);
          word-break: break-word;
        }

        .pms-confirm-target-code {
          font-family: monospace;
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--pms-secondary);
          letter-spacing: 0.04em;
        }

        .pms-confirm-note {
          margin-top: 14px;
          padding: 10px 12px;
          border-radius: 10px;
          display: flex;
          align-items: flex-start;
          gap: 8px;
          text-align: left;
          font-size: 0.78rem;
          line-height: 1.45;
          border: 1px solid var(--pms-border);
        }

        .pms-confirm-note--danger {
          background-color: color-mix(in srgb, var(--pms-danger) 8%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-danger) 24%, var(--pms-border));
          color: var(--pms-danger);
        }

        .pms-confirm-note--warning {
          background-color: color-mix(in srgb, var(--pms-warning) 10%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-warning) 30%, var(--pms-border));
          color: var(--pms-text-main);
        }

        .pms-confirm-note--success {
          background-color: color-mix(in srgb, var(--pms-success) 8%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-success) 24%, var(--pms-border));
          color: var(--pms-success);
        }

        .pms-confirm-note--primary {
          background-color: color-mix(in srgb, var(--pms-primary) 8%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-primary) 24%, var(--pms-border));
          color: var(--pms-primary-hover);
        }

        :global(.pms-confirm-note-icon) {
          flex-shrink: 0;
          margin-top: 1px;
        }

        .pms-confirm-reason {
          margin-top: 14px;
          text-align: left;
        }

        .pms-confirm-reason-label {
          display: block;
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--pms-secondary);
          margin-bottom: 6px;
        }

        .pms-confirm-textarea {
          width: 100%;
          padding: 9px 12px;
          border-radius: 9px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.84rem;
          resize: vertical;
          outline: none;
        }

        .pms-confirm-textarea:focus {
          border-color: var(--pms-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 12%, transparent);
        }

        .pms-confirm-footer {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          padding: 14px 20px;
          background-color: var(--pms-bg);
          border-top: 1px solid var(--pms-border);
        }

        .pms-confirm-btn {
          flex: 1 1 0;
          height: 40px;
          padding: 0 16px;
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          cursor: pointer;
          transition: opacity 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;
        }

        .pms-confirm-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .pms-confirm-btn--cancel {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-secondary);
        }

        .pms-confirm-btn--cancel:hover:not(:disabled) {
          background-color: var(--pms-bg);
          border-color: var(--pms-secondary);
          color: var(--pms-text-main);
        }

        .pms-confirm-btn--danger {
          background-color: var(--pms-danger);
          border: 1px solid var(--pms-danger);
          color: var(--pms-card-bg);
        }

        .pms-confirm-btn--warning {
          background-color: var(--pms-warning);
          border: 1px solid var(--pms-warning);
          color: var(--pms-text-main);
        }

        .pms-confirm-btn--success {
          background-color: var(--pms-success);
          border: 1px solid var(--pms-success);
          color: var(--pms-card-bg);
        }

        .pms-confirm-btn--primary {
          background-color: var(--pms-primary);
          border: 1px solid var(--pms-primary);
          color: var(--pms-card-bg);
        }

        .pms-confirm-btn--danger:hover:not(:disabled),
        .pms-confirm-btn--warning:hover:not(:disabled),
        .pms-confirm-btn--success:hover:not(:disabled),
        .pms-confirm-btn--primary:hover:not(:disabled) {
          opacity: 0.9;
        }

        @keyframes pmsConfirmFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes pmsConfirmScale {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
};
