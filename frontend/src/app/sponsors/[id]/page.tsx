'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { SponsorTransaction } from '../../../types';
import { getSponsorTransactionColumns } from '../../../columns';
import { DetailPageSkeleton } from '../../../components/ui/Skeleton';
import { Header } from '../../../components/Header';
import { fetchApi } from '../../../lib/api';
import { formatNumber } from '../../../lib/format';
import { confirmDelete, showToast } from '../../../lib/alerts';
import { Button } from '../../../components/ui';
import { SponsorTxType } from '../../../components/SponsorTransactionModal';
import { DetailNav } from '../../../components/DetailNav';
import {
  SponsorHero,
  SponsorKpis,
  SponsorLedger,
  SponsorNotes,
  SponsorModals,
  buildSponsorLedger,
  TxModalState,
} from '../../../components/sponsor-detail';

export default function SponsorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const queryClient = useQueryClient();

  // Edit Sponsor Modal state
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);

  // Ledger transaction modal state
  const [txModal, setTxModal] = useState<TxModalState>({
    open: false,
    type: 'investment',
    tx: null,
  });

  // React Queries
  const sponsorQuery = useQuery({
    queryKey: queryKeys.sponsor(id),
    queryFn: () => fetchApi<{ success: boolean; sponsor: any }>(`/sponsors/${id}`),
    enabled: !!id,
  });

  const tourneysQuery = useQuery({
    queryKey: queryKeys.tournaments(),
    queryFn: () => fetchApi<{ success: boolean; tournaments: any[] }>('/tournaments'),
  });

  const sponsor = sponsorQuery.data?.sponsor;
  const tournaments = tourneysQuery.data?.tournaments || [];
  const loading = sponsorQuery.isLoading;

  const applySponsor = (s: any) => {
    queryClient.setQueryData(queryKeys.sponsor(id), { success: true, sponsor: s });
    queryClient.invalidateQueries({ queryKey: ['sponsors'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const invalidateData = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.sponsor(id) });
    queryClient.invalidateQueries({ queryKey: ['sponsors'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const openTxModal = (type: SponsorTxType, tx: any = null) => setTxModal({ open: true, type, tx });

  const handleDeleteTx = async (tx: any) => {
    const label = tx.type === 'investment' ? 'investment' : 'payout';
    const confirmed = await confirmDelete(`${label} transaction of Rs. ${formatNumber(tx.amount)}`);
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean; sponsor: any }>(
        `/sponsors/${id}/transactions/${tx._id}`,
        { method: 'DELETE' }
      );
      if (res.success) {
        showToast.success('Transaction deleted.');
        applySponsor(res.sponsor);
      }
    } catch (err) {
      showToast.error('Failed to delete transaction.');
    }
  };

  const handleDeleteSponsor = async () => {
    const confirmed = await confirmDelete(`sponsor "${sponsor?.sponsorName}"`);
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/sponsors/${id}`, { method: 'DELETE' });
      if (res.success) {
        showToast.success(`Sponsor "${sponsor?.sponsorName}" deleted.`);
        router.push('/sponsors');
      }
    } catch (err) {
      showToast.error('Failed to delete sponsor.');
    }
  };

  const transactionColumns = useMemo(
    () =>
      getSponsorTransactionColumns({
        onEdit: (t: SponsorTransaction) => openTxModal(t.type as any, t),
        onDelete: handleDeleteTx,
      }),
    [id]
  );

  if (loading) {
    return (
      <div>
        <Header title="Sponsor Profile" subtitle="Sponsorship grants, payouts & transaction ledger" />
        <div className="content-body"><DetailPageSkeleton /></div>
      </div>
    );
  }

  if (!sponsor) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--accent-rose)' }}>
        Sponsor not found. <Link href="/sponsors">Back to Sponsors</Link>
      </div>
    );
  }

  const { txs, ledgerRows, investmentCount, payoutCount } = buildSponsorLedger(sponsor.transactions);

  return (
    <>
      <Header
        title={`${sponsor.sponsorName} - Profile`}
        subtitle="Sponsor Investment Profile, Contract Terms & Return Payout Ledger"
      />

      <div className="content-body">
        <DetailNav back={{ href: "/sponsors", label: "Back to All Sponsors" }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsEditOpen(true)}
          >
            Edit Sponsor
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleDeleteSponsor}
          >
            Delete
          </Button>
        </DetailNav>

        <SponsorHero sponsor={sponsor} />

        {/* 3 Stat Cards (status & contract type are shown as badges in the hero) */}
        <SponsorKpis sponsor={sponsor} investmentCount={investmentCount} payoutCount={payoutCount} />

        <SponsorLedger
          txCount={txs.length}
          ledgerRows={ledgerRows}
          columns={transactionColumns}
          onOpenTxModal={openTxModal}
        />

        <SponsorNotes sponsor={sponsor} />
      </div>

      <SponsorModals
        sponsor={sponsor}
        tournaments={tournaments}
        isEditOpen={isEditOpen}
        onCloseEdit={() => setIsEditOpen(false)}
        onEditSuccess={invalidateData}
        txModal={txModal}
        onCloseTx={() => setTxModal((m) => ({ ...m, open: false }))}
        onTxSaved={applySponsor}
      />
    </>
  );
}
