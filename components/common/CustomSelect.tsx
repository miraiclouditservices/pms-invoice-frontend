'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface CustomSelectProps {
  id?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  placement?: 'bottom' | 'top' | 'auto';
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  id,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  disabled = false,
  className = '',
  ariaLabel,
  placement = 'auto',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openUp, setOpenUp] = useState(placement === 'top');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => {
    if (!isOpen) return;

    if (placement === 'top') {
      setOpenUp(true);
    } else if (placement === 'bottom') {
      setOpenUp(false);
    } else if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const estimatedMenuHeight = Math.min(options.length * 38 + 16, 240);
      setOpenUp(spaceBelow < estimatedMenuHeight && rect.top > spaceBelow);
    }

    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);

    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (highlightedIndex >= 0 && options[highlightedIndex]) {
          e.preventDefault();
          onChange(options[highlightedIndex].value);
          setIsOpen(false);
          triggerRef.current?.focus();
        }
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, options, selectedIndex, highlightedIndex, onChange]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen((prev) => !prev);
  };

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={containerRef} className={`cs-root ${isOpen ? 'is-open' : ''} ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`cs-trigger ${isOpen ? 'is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
      >
        <span className={`cs-value ${!selectedOption ? 'is-placeholder' : ''}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          strokeWidth={2}
          className={`cs-chevron ${isOpen ? 'is-open' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <ul
          className={`cs-menu ${openUp ? 'is-up' : ''}`}
          role="listbox"
          aria-labelledby={id}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`cs-option ${isSelected ? 'is-selected' : ''} ${isHighlighted ? 'is-highlighted' : ''}`}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => handleSelect(opt.value)}
                >
                  <span className="cs-option-text">
                    <span className="cs-option-label">{opt.label}</span>
                    {opt.hint && <span className="cs-option-hint">{opt.hint}</span>}
                  </span>
                  {isSelected && (
                    <Check size={14} strokeWidth={2.4} className="cs-check" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <style jsx global>{`
        .cs-root {
          position: relative;
          width: 100%;
        }

        .cs-root.is-open {
          z-index: 60;
        }

        .cs-trigger {
          width: 100%;
          height: 38px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.82rem;
          font-weight: 500;
          line-height: 1.2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          text-align: left;
          cursor: pointer;
          outline: none;
          transition: border-color 0.14s ease, box-shadow 0.14s ease, background-color 0.14s ease;
        }

        .cs-trigger:hover:not(:disabled) {
          border-color: color-mix(in srgb, var(--pms-secondary) 45%, var(--pms-border));
        }

        .cs-trigger:focus-visible,
        .cs-trigger.is-open {
          border-color: var(--pms-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 14%, transparent);
        }

        .cs-trigger:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          background-color: var(--pms-bg);
        }

        .cs-value {
          flex: 1 1 auto;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .cs-value.is-placeholder {
          color: var(--pms-text-muted);
          font-weight: 400;
        }

        .cs-chevron {
          flex-shrink: 0;
          color: var(--pms-text-muted);
          transition: transform 0.18s ease, color 0.14s ease;
        }

        .cs-chevron.is-open {
          transform: rotate(180deg);
          color: var(--pms-primary);
        }

        .cs-menu {
          position: absolute;
          top: calc(100% + 6px);
          left: 0;
          right: 0;
          margin: 0;
          padding: 5px;
          list-style: none;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          box-shadow: 0 14px 32px -8px color-mix(in srgb, var(--pms-text-main) 14%, transparent),
                      0 4px 10px -4px color-mix(in srgb, var(--pms-text-main) 6%, transparent);
          max-height: 240px;
          overflow-y: auto;
          animation: csFadeIn 0.14s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .cs-menu.is-up {
          top: auto;
          bottom: calc(100% + 6px);
          animation: csFadeInUp 0.14s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .cs-option {
          width: 100%;
          padding: 8px 10px;
          border: none;
          border-radius: 7px;
          background: transparent;
          color: var(--pms-text-main);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          text-align: left;
          cursor: pointer;
          transition: background-color 0.12s ease, color 0.12s ease;
        }

        .cs-option.is-highlighted {
          background-color: var(--pms-bg);
        }

        .cs-option.is-selected {
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          color: var(--pms-primary);
        }

        .cs-option.is-selected.is-highlighted {
          background-color: color-mix(in srgb, var(--pms-primary) 14%, var(--pms-card-bg));
        }

        .cs-option-text {
          display: flex;
          flex-direction: column;
          min-width: 0;
          gap: 1px;
        }

        .cs-option-label {
          font-size: 0.82rem;
          font-weight: 500;
          line-height: 1.3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .cs-option.is-selected .cs-option-label {
          font-weight: 600;
        }

        .cs-option-hint {
          font-size: 0.7rem;
          font-weight: 400;
          color: var(--pms-text-muted);
          line-height: 1.25;
        }

        .cs-check {
          flex-shrink: 0;
          color: var(--pms-primary);
        }

        @keyframes csFadeIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes csFadeInUp {
          from {
            opacity: 0;
            transform: translateY(4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};
