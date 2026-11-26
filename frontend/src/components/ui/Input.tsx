import React, { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { DatePicker } from './DatePicker';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, icon, iconRight, className = '', id, style, ...props }, ref) => {
    // Password fields get a show/hide (eye) button. Declared before any early return (rules of hooks).
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = props.type === 'password';

    if (props.type === 'date') {
      return (
        <DatePicker
          ref={ref}
          label={label}
          error={error}
          helperText={helperText}
          className={className}
          id={id}
          style={style}
          {...props}
        />
      );
    }

    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="form-group">
        {label && (
          <label
            htmlFor={inputId}
            className="form-label"
            style={{
              display: 'block',
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              marginBottom: '6px',
            }}
          >
            {label}
            {props.required && <span style={{ color: 'var(--accent-rose)', marginLeft: '4px' }}>*</span>}
          </label>
        )}

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          {icon && (
            <span
              style={{
                position: 'absolute',
                left: '12px',
                display: 'flex',
                alignItems: 'center',
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            >
              {icon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            className={`form-input ${className}`.trim()}
            style={{
              paddingLeft: icon ? '36px' : '12px',
              paddingRight: isPassword ? '42px' : iconRight ? '36px' : '12px',
              borderColor: error ? 'var(--accent-rose)' : undefined,
              ...style,
            }}
            onWheel={(e) => {
              if (props.type === 'number') {
                e.currentTarget.blur();
              }
              props.onWheel?.(e);
            }}
            {...props}
            type={isPassword && showPassword ? 'text' : props.type}
          />

          {isPassword ? (
            <button
              type="button"
              className="input-eye-btn"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              title={showPassword ? 'Hide password' : 'Show password'}
              disabled={props.disabled}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          ) : iconRight && (
            <span
              style={{
                position: 'absolute',
                right: '12px',
                display: 'flex',
                alignItems: 'center',
                color: 'var(--text-muted)',
              }}
            >
              {iconRight}
            </span>
          )}
        </div>

        {error && (
          <span style={{ display: 'block', fontSize: '11px', color: 'var(--accent-rose)', marginTop: '4px' }}>
            {error}
          </span>
        )}

        {!error && helperText && (
          <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
            {helperText}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
