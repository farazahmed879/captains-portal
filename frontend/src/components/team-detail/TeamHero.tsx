'use client';

import React from 'react';
import { formatNumber } from '../../lib/format';
import { Badge, Card } from '../ui';
import { EMPTY_VALUE } from '../../constants';

interface TeamHeroProps {
  team: any;
  stats: any;
  matches: any[];
}

export function TeamHero({ team, stats, matches }: TeamHeroProps) {
  return (
    <Card className="detail-hero" style={{ marginBottom: '24px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            className="detail-avatar"
            style={{
              width: '68px',
              height: '68px',
              borderRadius: '16px',
              background: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              fontWeight: 700,
              color: '#fff',
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
              letterSpacing: '1px',
            }}
          >
            {team.shortName || team.name.slice(0, 3).toUpperCase()}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              {team.shortName && <Badge variant="purple">{team.shortName}</Badge>}
              <Badge variant="primary">FRANCHISE</Badge>
            </div>

            <h1
              style={{
                fontSize: '26px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '6px',
              }}
            >
              {team.name}
            </h1>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
                fontSize: '13px',
                color: 'var(--text-secondary)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {team.city || EMPTY_VALUE}
              </span>
              {(team.phone || team.captain?.phone) && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {team.phone || team.captain?.phone}
                  </strong>
                </span>
              )}
              {(team.captain?.name || team.captainId?.name) && (
                <span>
                  Captain:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {team.captain?.name || team.captainId?.name}
                  </strong>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Total Expenditures Outflow */}
        <div className="detail-hero-figure" style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Total Match Expenses
          </div>
          <div
            style={{
              fontSize: '28px',
              fontWeight: 700,
              fontFamily: 'inherit',
              color: 'var(--accent-blue)',
            }}
          >
            Rs. {formatNumber(stats.totalMatchExpenses)}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Across {stats.totalMatches || matches.length} matches played
          </div>
        </div>
      </div>

      {team.description && (
        <div
          style={{
            marginTop: '16px',
            padding: '10px 14px',
            background: '#f8fafc',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            fontSize: '13px',
            color: 'var(--text-secondary)',
          }}
        >
          {team.description}
        </div>
      )}
    </Card>
  );
}
