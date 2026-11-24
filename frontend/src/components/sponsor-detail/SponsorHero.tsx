'use client';

import React from 'react';
import Link from 'next/link';
import { formatDate } from '../../lib/format';
import { Badge, Card } from '../ui';
import { SponsorDetail } from './types';

interface SponsorHeroProps {
  sponsor: SponsorDetail;
}

export function SponsorHero({ sponsor }: SponsorHeroProps) {
  return (
    <Card className="detail-hero card-static" hoverable={false} style={{ marginBottom: '24px' }}>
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
              fontSize: '28px',
              fontWeight: 700,
              color: '#fff',
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
            }}
          >
            {(sponsor.companyName || sponsor.sponsorName || 'S').substring(0, 2).toUpperCase()}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <Badge variant="purple">
                {sponsor.contractType
                  ? sponsor.contractType.replace(/_/g, ' ').toUpperCase()
                  : 'GENERAL GRANT'}
              </Badge>
              <Badge
                variant={
                  sponsor.status === 'active'
                    ? 'success'
                    : sponsor.status === 'fulfilled'
                    ? 'primary'
                    : 'secondary'
                }
              >
                {sponsor.status ? sponsor.status.toUpperCase() : 'ACTIVE'}
              </Badge>
              {sponsor.companyName && (
                <Badge variant="secondary">
                  {sponsor.companyName}
                </Badge>
              )}
            </div>

            <h1
              style={{
                fontSize: '26px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '6px',
              }}
            >
              {sponsor.sponsorName}
            </h1>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                flexWrap: 'wrap',
              }}
            >
              {sponsor.phone && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {sponsor.phone}
                </span>
              )}
              {sponsor.email && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {sponsor.email}
                </span>
              )}
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                First Investment:{' '}
                {sponsor.investmentDate
                  ? formatDate(sponsor.investmentDate, 'N/A')
                  : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Linked entities pill bar */}
      <div
        style={{
          marginTop: '16px',
          padding: '10px 14px',
          background: '#f8fafc',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          fontSize: '13px',
          color: 'var(--text-secondary)',
          display: 'flex',
          gap: '24px',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        {sponsor.teamId && (
          <div>
            Franchise Team:{' '}
            <Link
              href={`/teams/${sponsor.teamId._id}`}
              style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline' }}
            >
              {sponsor.teamId.name}
            </Link>
          </div>
        )}
        {sponsor.tournamentId && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>Sponsored Tournament: </span>
            <Link
              href={`/tournaments/${sponsor.tournamentId._id}`}
              style={{
                color: 'var(--accent-blue)',
                fontWeight: 600,
                textDecoration: 'underline',
              }}
            >
              {sponsor.tournamentId.name}
            </Link>
          </div>
        )}
        {sponsor.returnDate && (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Last Payout Date: {formatDate(sponsor.returnDate)}
          </div>
        )}
      </div>
    </Card>
  );
}
