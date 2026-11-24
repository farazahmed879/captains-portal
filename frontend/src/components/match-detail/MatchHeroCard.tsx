'use client';

import React from 'react';
import Link from 'next/link';
import { formatDateWithDay } from '../../lib/format';
import { Badge, Card } from '../ui';
import { getMatchResultVariant } from '../../constants/badgeVariants';
import { EMPTY_VALUE } from '../../constants';
import { MatchMomStrip } from './MatchMomStrip';
import type { MatchData } from './types';

export interface MatchHeroCardProps {
  matchData: MatchData;
  onEditMom: () => void;
}

export function MatchHeroCard({ matchData, onEditMom }: MatchHeroCardProps) {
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
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Badge variant={matchData.matchType === 'tournament' ? 'primary' : 'purple'}>
              {matchData.matchType === 'tournament' ? 'TOURNAMENT MATCH' : 'FRIENDLY MATCH'}
            </Badge>

            {matchData.tournamentId && (
              <Link
                href={`/tournaments/${matchData.tournamentId._id}`}
                style={{ textDecoration: 'none' }}
              >
                <Badge variant="purple">
                  {matchData.tournamentId.name}
                </Badge>
              </Link>
            )}

            {matchData.tournamentStage && (
              <Badge variant="secondary">{matchData.tournamentStage}</Badge>
            )}

            <Badge variant={getMatchResultVariant(matchData.result)}>
              {matchData.result ? matchData.result.toUpperCase() : 'PENDING'}
            </Badge>
          </div>

          <h1
            style={{
              fontSize: '26px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginBottom: '10px',
            }}
          >
            {matchData.teamId?.name || EMPTY_VALUE}{' '}
            <span style={{ color: 'var(--accent-blue)', fontSize: '20px' }}>VS</span>{' '}
            {matchData.opponentTeam}
          </h1>

          {/* Scorecard strip */}
          {(matchData.ourScore || matchData.opponentScore) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                padding: '8px 14px',
                background: '#f8fafc',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                width: 'fit-content',
                marginBottom: '12px',
              }}
            >
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>OUR SCORE: </span>
                <strong style={{ fontSize: '15px', color: 'var(--accent-blue)' }}>
                  {matchData.ourScore || 'N/A'}
                </strong>
              </div>
              <div style={{ color: 'var(--border-color)' }}>|</div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>OPPONENT: </span>
                <strong style={{ fontSize: '15px', color: 'var(--accent-rose)' }}>
                  {matchData.opponentScore || 'N/A'}
                </strong>
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              fontSize: '13px',
              color: 'var(--text-secondary)',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {matchData.venue || 'Standard Ground'}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {formatDateWithDay(matchData.matchDate)}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {matchData.overs} Overs Match
            </span>
          </div>
        </div>
      </div>

      {/* Man of the match card */}
      <MatchMomStrip matchData={matchData} onEditMom={onEditMom} />

      {matchData.notes && (
        <div
          style={{
            marginTop: '12px',
            padding: '8px 12px',
            background: '#f8fafc',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            fontSize: '12px',
            color: 'var(--text-secondary)',
          }}
        >
          {matchData.notes}
        </div>
      )}
    </Card>
  );
}
