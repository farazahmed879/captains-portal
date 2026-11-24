'use client';

import React from 'react';
import { Card } from '../ui';
import { SponsorDetail } from './types';

interface SponsorNotesProps {
  sponsor: SponsorDetail;
}

/** 2-Columns: Contract Deliverables & Notes */
export function SponsorNotes({ sponsor }: SponsorNotesProps) {
  return (
    <div className="r-split" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
      {/* Deliverables Card */}
      <Card>
        <h3
          style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          Agreed Deliverables & Visibility
        </h3>

        <div style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
          {sponsor.deliverablesAgreed ? (
            <div
              style={{
                background: '#f8fafc',
                padding: '14px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
              }}
            >
              {sponsor.deliverablesAgreed}
            </div>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No special deliverables or kit branding requirements specified.
            </div>
          )}
        </div>
      </Card>

      {/* Notes & Payout History */}
      <Card>
        <h3
          style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          Captain Notes
        </h3>

        <div style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
          {sponsor.notes ? (
            <div
              style={{
                background: '#f8fafc',
                padding: '14px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
              }}
            >
              {sponsor.notes}
            </div>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No internal notes recorded.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
