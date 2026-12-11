import React from "react";
import { AppShell } from "@/app/app-shell";

// Essentials MVP Apps (dedicated domain implementations)
import { VaultApp } from "@/features/personal-life/essentials/VaultApp";
import { DocumentsApp } from "@/features/personal-life/essentials/DocumentsApp";
import { SubscriptionsApp } from "@/features/personal-life/essentials/SubscriptionsApp";
import { BudgetApp } from "@/features/personal-life/essentials/BudgetApp";
import { InsuranceApp } from "@/features/personal-life/essentials/InsuranceApp";

// Dedicated Innovations Hub MVP
import { InnovationsHub } from "./dashboard/InnovationsHub";
import { WorkspaceRecordsLayout } from "./WorkspaceRecordsLayout";

export { WorkspaceRecordsLayout };

function wrapWithShell(title: string, subtitle: string, Component: React.ComponentType) {
  return function ShellWrappedView() {
    return (
      <WorkspaceRecordsLayout>
        <AppShell title={title} subtitle={subtitle}>
          <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 py-4 space-y-6">
            <Component />
          </div>
        </AppShell>
      </WorkspaceRecordsLayout>
    );
  };
}

export const VaultRecordView = wrapWithShell(
  "Brankas Sandi & Kunci",
  "Penyimpanan aman kredensial, kunci akses, PIN & catatan sensitif",
  VaultApp
);
export const DocumentsRecordView = wrapWithShell(
  "Dokumen & Garansi",
  "Sentralisasi berkas legal, kartu garansi fisik & polis aktif",
  DocumentsApp
);
export const SubscriptionsRecordView = wrapWithShell(
  "Langganan & Tagihan",
  "Pantau biaya berulang, siklus tagihan & proyeksi anggaran tahunan",
  SubscriptionsApp
);
export const BudgetRecordView = wrapWithShell(
  "Anggaran & Alokasi",
  "Perencanaan pos belanja, batas limit bulanan & evaluasi pengeluaran",
  BudgetApp
);
export const InsuranceRecordView = wrapWithShell(
  "Asuransi & Polis",
  "Portofolio perlindungan jiwa, kesehatan, kendaraan & klaim",
  InsuranceApp
);

export function InnovationsHubRecordView() {
  return (
    <WorkspaceRecordsLayout>
      <AppShell
        title="Innovations Hub"
        subtitle="Katalog inisiatif eksperimen, hipotesis prototipe, dan log validasi inovasi"
      >
        <div className="w-full">
          <InnovationsHub />
        </div>
      </AppShell>
    </WorkspaceRecordsLayout>
  );
}
