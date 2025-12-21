import React from 'react';

interface CardAction {
  icon: React.ReactNode;
  onClick: () => void;
  label: string;
  variant?: 'edit' | 'delete' | 'duplicate' | 'default';
}

interface CardProps {
  title: string;
  subtitle?: string;
  badge?: { text: string; color?: string };
  actions?: CardAction[];
  children?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

/**
 * Reusable Card component for displaying items with title, content, and actions
 * Used throughout the application for consistent card styling
 */
export default function Card({
  title,
  subtitle,
  badge,
  actions,
  children,
  onClick,
  className = '',
}: CardProps) {
  const cardClasses = `card ${className}`.trim();

  return (
    <div
      className={cardClasses}
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : undefined}
    >
      {/* Header with title and badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: subtitle ? '0.25rem' : '0.75rem' }}>
        <h4 style={{ margin: 0 }}>{title}</h4>
        {badge && (
          <span
            style={{
              display: 'inline-block',
              padding: '0.25rem 0.75rem',
              backgroundColor: badge.color || '#007bff',
              color: 'white',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: 'bold',
            }}
          >
            {badge.text}
          </span>
        )}
      </div>

      {/* Subtitle */}
      {subtitle && (
        <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: '#666' }}>
          {subtitle}
        </p>
      )}

      {/* Card body */}
      {children && <div className="card-body">{children}</div>}

      {/* Actions */}
      {actions && actions.length > 0 && (
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #eee' }}>
          {actions.map((action, index) => (
            <button
              key={index}
              onClick={(e) => {
                e.stopPropagation();
                action.onClick();
              }}
              title={action.label}
              className={`btn-icon btn-${action.variant || 'default'}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.25rem',
                cursor: 'pointer',
              }}
            >
              {action.icon}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
