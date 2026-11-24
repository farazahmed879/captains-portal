import React, { forwardRef } from 'react';

export interface AuthInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  /** Small helper line under the field (hidden while an error is shown). */
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  (
    {
      label,
      error,
      hint,
      icon,
      rightElement,
      id,
      className = '',
      containerClassName = '',
      required,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);

    return (
      <div className={`auth-field ${containerClassName}`.trim()}>
        {label && (
          <label className="auth-label" htmlFor={inputId}>
            {label}
            {required && <span style={{ color: '#dc2626', marginLeft: '3px' }}>*</span>}
          </label>
        )}

        <div className="auth-input-container">
          {icon && <span className="auth-input-icon">{icon}</span>}

          <input
            ref={ref}
            id={inputId}
            className={`auth-input ${className}`.trim()}
            style={{
              paddingLeft: icon ? '38px' : '12px',
              paddingRight: rightElement ? '40px' : '12px',
            }}
            aria-invalid={error ? true : undefined}
            {...props}
          />

          {rightElement}
        </div>

        {error ? (
          <span className="auth-input-hint auth-input-error">{error}</span>
        ) : hint ? (
          <span className="auth-input-hint">{hint}</span>
        ) : null}
      </div>
    );
  }
);

AuthInput.displayName = 'AuthInput';
