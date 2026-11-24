'use client';

import React from 'react';
import { EditTournamentModal } from '../EditTournamentModal';
import { CreateMatchModal } from '../CreateMatchModal';
import { MatchExpenseModal } from '../MatchExpenseModal';
import { EditMomModal } from '../EditMomModal';
import { SquadFeesModal } from '../SquadFeesModal';
import { ExtraPaymentModal } from '../ExtraPaymentModal';

type Setter<T> = React.Dispatch<React.SetStateAction<T>>;

export interface TournamentModalsProps {
  tournament: any;
  matches: any[];
  teams: any[];
  players: any[];
  invalidateData: () => void;
  handleOpenMatchFees: (m: any) => void;
  isCreateMatchOpen: boolean;
  setIsCreateMatchOpen: Setter<boolean>;
  isEditOpen: boolean;
  setIsEditOpen: Setter<boolean>;
  isExpenseModalOpen: boolean;
  setIsExpenseModalOpen: Setter<boolean>;
  selectedMatchForExpense: any;
  setSelectedMatchForExpense: Setter<any>;
  isMomModalOpen: boolean;
  setIsMomModalOpen: Setter<boolean>;
  selectedMatchForMom: any;
  setSelectedMatchForMom: Setter<any>;
  isExtraPaymentOpen: boolean;
  setIsExtraPaymentOpen: Setter<boolean>;
  isFeesModalOpen: boolean;
  setIsFeesModalOpen: Setter<boolean>;
  selectedMatchForFees: any;
  matchPayments: any[];
}

export function TournamentModals({
  tournament,
  matches,
  teams,
  players,
  invalidateData,
  handleOpenMatchFees,
  isCreateMatchOpen,
  setIsCreateMatchOpen,
  isEditOpen,
  setIsEditOpen,
  isExpenseModalOpen,
  setIsExpenseModalOpen,
  selectedMatchForExpense,
  setSelectedMatchForExpense,
  isMomModalOpen,
  setIsMomModalOpen,
  selectedMatchForMom,
  setSelectedMatchForMom,
  isExtraPaymentOpen,
  setIsExtraPaymentOpen,
  isFeesModalOpen,
  setIsFeesModalOpen,
  selectedMatchForFees,
  matchPayments,
}: TournamentModalsProps) {
  return (
    <>
      {/* Modal: Create Match Associated with this Tournament */}
      <CreateMatchModal
        isOpen={isCreateMatchOpen}
        onClose={() => setIsCreateMatchOpen(false)}
        teams={teams}
        tournaments={[tournament]}
        defaultTournamentId={tournament._id}
        defaultTeamId={tournament.teamId?._id || tournament.teamId}
        lockTournament
        onSuccess={invalidateData}
      />

      {/* Modal: Edit Tournament */}
      <EditTournamentModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        tournament={tournament}
        onSuccess={invalidateData}
      />

      {/* Modal: Match Fee & Ground Expenses Paid to Organizer */}
      <MatchExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => {
          setIsExpenseModalOpen(false);
          setSelectedMatchForExpense(null);
        }}
        match={selectedMatchForExpense}
        onSuccess={invalidateData}
      />

      {/* Modal: Edit Man of the Match & Organizer Cash Prize */}
      <EditMomModal
        isOpen={isMomModalOpen}
        onClose={() => {
          setIsMomModalOpen(false);
          setSelectedMatchForMom(null);
        }}
        match={selectedMatchForMom}
        players={players}
        onSuccess={() => {
          invalidateData();
          if (selectedMatchForFees) {
            handleOpenMatchFees({ _id: selectedMatchForFees._id });
          }
        }}
      />

      {/* Add Extra Tournament Payment */}
      <ExtraPaymentModal
        isOpen={isExtraPaymentOpen}
        onClose={() => setIsExtraPaymentOpen(false)}
        onSuccess={invalidateData}
        tournament={tournament}
      />

      {/* Unified 2-Column Squad Fees Ledger Modal */}
      <SquadFeesModal
        isOpen={isFeesModalOpen}
        onClose={() => setIsFeesModalOpen(false)}
        match={selectedMatchForFees}
        initialPayments={matchPayments}
        players={players}
        tournamentMatches={matches}
        onSuccess={() => {
          invalidateData();
          if (selectedMatchForFees) {
            handleOpenMatchFees({ _id: selectedMatchForFees._id });
          }
        }}
      />
    </>
  );
}
