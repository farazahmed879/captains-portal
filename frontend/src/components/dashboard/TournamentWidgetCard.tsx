import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, SubCard, KpiCell, CustomSelect } from '../ui';
import {
  TrophyIcon, ChevronRightIcon
} from '../icons';
import { DashboardWidgetWrapper } from './DashboardWidgetWrapper';
import styles from './TournamentWidgetCard.module.css';
import { formatNumber } from '../../lib/format';
import { DASHBOARD_LIST_LIMIT, EMPTY_VALUE } from '../../constants';

export interface TournamentWidgetCardProps {
  tournamentsList: any[];
  selectedTournamentId: string;
  selectedTournament: any | null;
  stats: any | null;
  onSelectTournament: (id: string) => void;
  onRemove: () => void;
}

export const TournamentWidgetCard: React.FC<TournamentWidgetCardProps> = ({
  tournamentsList,
  selectedTournamentId,
  selectedTournament,
  stats,
  onSelectTournament,
  onRemove,
}) => {
  const router = useRouter();
  const tournamentOptions = [
    { value: 'all', label: 'All Tournaments' },
    ...tournamentsList.map((t) => ({ value: t._id, label: t.name })),
  ];

  const selectorDropdown = (
    <div style={{ width: '160px' }}>
      <CustomSelect
        size="sm"
        value={selectedTournamentId}
        onChange={(e) => onSelectTournament(e.target.value)}
        options={tournamentOptions}
        title="Select an individual tournament or view all"
      />
    </div>
  );

  // Compact footer: the list page on the left, the selected item's page on the right.
  const footerContent = (
    <>
      <Link href="/tournaments">All tournaments</Link>
      {selectedTournament && (
        <span className="widget-footer-actions">
          <Link href={`/tournaments/${selectedTournament._id}`}>
            Open tournament
            <ChevronRightIcon size={12} />
          </Link>
        </span>
      )}
    </>
  );

  return (
    <DashboardWidgetWrapper
      title="Tournaments & Leagues"
      icon={<TrophyIcon size={16} />}
      iconBg="#e2e8f0"
      iconColor="#334155"
      selector={selectorDropdown}
      onRemove={onRemove}
      removeTitle="Remove Tournament Widget"
      footer={footerContent}
    >
      {/* OPTION A: INDIVIDUAL TOURNAMENT SPOTLIGHT */}
      {selectedTournament ? (
        <div className={styles.tournamentSpotlightWrapper}>
          {/* Individual Tournament Header Card */}
          <SubCard
            padding="lg"
            className={styles.tournamentHeaderCard}
            onClick={() => router.push(`/tournaments/${selectedTournament._id}`)}
            title={`Open ${selectedTournament.name}`}
          >
            <div>
              <div className={styles.badgeRow}>
                <Badge variant="purple" className={styles.formatBadge}>
                  {selectedTournament.format || 'Tape Ball'}
                </Badge>
                <Badge
                  variant={
                    selectedTournament.status === 'champions'
                      ? 'gold'
                      : selectedTournament.status === 'ongoing'
                      ? 'primary'
                      : 'success'
                  }
                  className={styles.statusBadge}
                >
                  {selectedTournament.status || 'ongoing'}
                </Badge>
              </div>
              <div className={styles.tournamentName}>
                {selectedTournament.name}
              </div>
              <div className={styles.venueRow}>
                <span>{selectedTournament.venue || EMPTY_VALUE}</span>
              </div>
            </div>

            <div className={styles.netRoiCol}>
              <div className={styles.netRoiLabel}>
                Net ROI
              </div>
              <div
                className={`${styles.netRoiValue} ${
                  (selectedTournament.financials?.netPnl ?? 0) >= 0
                    ? styles.roiPositive
                    : styles.roiNegative
                }`}
              >
                {(selectedTournament.financials?.netPnl ?? 0) >= 0 ? '+' : ''}
                Rs. {formatNumber(selectedTournament.financials?.netPnl ?? 0)}
              </div>
            </div>
          </SubCard>

          {/* 4 Financial KPI Cells */}
          <div className="widget-kpi-row">
            <KpiCell
              label="Entry Fee"
              value={`Rs. ${formatNumber(selectedTournament.entryFee || 0)}`}
              valueColor="var(--accent-rose)"
            />
            <KpiCell
              label="Match Costs"
              value={`Rs. ${formatNumber(
                selectedTournament.financials?.matchExpenses ??
                  selectedTournament.financials?.totalMatchExpenses ??
                  0
              )}`}
            />
            <KpiCell
              label="Prize Won"
              value={`Rs. ${formatNumber(
                selectedTournament.financials?.actualWinningPrizeWon ||
                  selectedTournament.actualWinningPrizeWon ||
                  0
              )}`}
              valueColor="var(--accent-green)"
            />
            <KpiCell
              label="Matches"
              value={selectedTournament.matchesPlayed || 0}
              valueColor="var(--accent-blue)"
            />
          </div>

        </div>
      ) : (
        /* OPTION B: ALL TOURNAMENTS OVERVIEW */
        <>
          {/* KPI Row */}
          <div className="widget-kpi-row">
            <KpiCell
              label="Active Leagues"
              value={
                tournamentsList.length > 0
                  ? tournamentsList.filter((t) => t.status === 'ongoing').length
                  : stats?.summary?.activeTournaments || 0
              }
              valueColor="var(--accent-amber)"
            />
            <KpiCell
              label="Prize Returns"
              value={`Rs. ${formatNumber(stats?.finances?.totalPrizeMoney)}`}
              valueColor="var(--accent-green)"
            />
            <KpiCell
              label="Total Leagues"
              value={tournamentsList.length || stats?.summary?.totalTournaments || 0}
            />
          </div>

          {/* High Density Tournaments List */}
          <div className={styles.tournamentsList}>
            {tournamentsList.length === 0 ? (
              <div className={styles.emptyMessage}>
                No tournaments registered yet.
              </div>
            ) : (
              tournamentsList.slice(0, DASHBOARD_LIST_LIMIT).map((trn) => {
                const netPnl = trn.financials?.netPnl ?? 0;
                const isProfitable = netPnl >= 0;

                return (
                  <SubCard
                    key={trn._id}
                    padding="md"
                    borderRadius="8px"
                    onClick={() => router.push(`/tournaments/${trn._id}`)}
                    className={styles.tournamentCard}
                    title={`Open ${trn.name}`}
                  >
                    <div>
                      <div className={styles.badgeRow}>
                        <span className={styles.tournamentListTitle}>
                          {trn.name}
                        </span>
                        <Badge
                          variant="purple"
                          className={styles.tournamentListBadge}
                        >
                          {trn.format || 'Tape Ball'}
                        </Badge>
                      </div>
                      <div className={styles.venueRow}>
                        <span>{trn.venue || EMPTY_VALUE}</span>
                      </div>
                    </div>

                    <div className={styles.tournamentListRight}>
                      <Badge
                        variant={
                          trn.status === 'champions'
                            ? 'gold'
                            : trn.status === 'ongoing'
                            ? 'primary'
                            : 'success'
                        }
                        className={styles.statusBadge}
                      >
                        {trn.status || 'ongoing'}
                      </Badge>
                      <div
                        className={`${styles.roiValueText} ${
                          isProfitable ? styles.roiPositive : styles.roiNegative
                        }`}
                      >
                        {isProfitable ? '+' : ''}Rs. {formatNumber(netPnl)} ROI
                      </div>
                    </div>
                  </SubCard>
                );
              })
            )}
          </div>
        </>
      )}
    </DashboardWidgetWrapper>
  );
};
