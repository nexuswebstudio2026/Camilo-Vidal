import { Link } from 'react-router-dom';
import { formatRecordChronology, formatStageYears } from '../../../shared/records';
import { PoliticalManagementPanel } from '../../components/PoliticalManagementPanel';
import { usePublicData } from '../../context/PublicDataContext';
import { usePoliticalManagements } from '../../hooks/usePoliticalManagements';

export function CandidateStagePage() {
  const { records: stages } = usePublicData();
  const { records, loading, error } = usePoliticalManagements('political');
  const stage = stages.find((record) => record.section === 'aspiracion_edil' && record.visibility === 'publica');

  return (
    <div className="page-container section-pad space-y-14">
      <header className="space-y-4 border-b hairline pb-10">
        <Link to="/vida-politica" className="text-link inline-flex text-sm font-semibold">← Vida política</Link>
        <p className="eyebrow">Vida política · Pasto{stage && ` · ${formatStageYears(stage)}`}</p>
        <h1 className="display-title">{stage?.title ?? 'Candidato político'}</h1>
        {stage && (
          <>
            <p className="text-sm font-medium text-[var(--text-muted)]">{formatRecordChronology(stage)} · {stage.status}</p>
            <p className="lead">{stage.detail}</p>
          </>
        )}
      </header>
      <PoliticalManagementPanel
        title="Gestiones de vida política"
        records={records}
        loading={loading}
        error={error}
        showAllByDefault
        emptyMessage="Aún no hay gestiones públicas registradas en esta sección."
      />
    </div>
  );
}
