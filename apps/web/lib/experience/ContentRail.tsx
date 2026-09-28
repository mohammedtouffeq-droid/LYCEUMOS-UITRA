'use client';

import React, {useRef} from 'react';

export interface ContentRailProps {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function ContentRail({
  title,
  action,
  className = '',
  children,
}: ContentRailProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollBy = (offset: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({left: offset, behavior: 'smooth'});
    }
  };

  return (
    <section className={`content-rail-section ${className}`} style={{marginBottom: 'var(--ly-spacing-xl, 32px)'}}>
      {(title || action) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--ly-spacing-sm, 12px)',
          }}
        >
          {title && (
            <h3
              style={{
                margin: 0,
                fontSize: 'var(--ly-font-size-lg, 1.15rem)',
                fontWeight: 700,
                color: 'var(--ly-color-text-primary, #ffffff)',
              }}
            >
              {title}
            </h3>
          )}

          <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
            {action}
            <div style={{display: 'flex', gap: 4}}>
              <button
                type="button"
                className="btn btn-ghost compact"
                onClick={() => scrollBy(-320)}
                aria-label="Scroll content backward"
                style={{padding: '4px 8px'}}
              >
                ‹
              </button>
              <button
                type="button"
                className="btn btn-ghost compact"
                onClick={() => scrollBy(320)}
                aria-label="Scroll content forward"
                style={{padding: '4px 8px'}}
              >
                ›
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        className="content-rail-scroll"
        style={{
          display: 'flex',
          gap: 'var(--ly-spacing-md, 16px)',
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          paddingBottom: 8,
          scrollbarWidth: 'thin',
        }}
      >
        {React.Children.map(children, child => (
          <div
            style={{
              flex: '0 0 auto',
              width: 'min(340px, 85vw)',
              scrollSnapAlign: 'start',
            }}
          >
            {child}
          </div>
        ))}
      </div>
    </section>
  );
}
