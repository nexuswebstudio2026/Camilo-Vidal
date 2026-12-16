import { Link } from 'react-router-dom';
import { PoliticalManagementPanel } from '../../components/PoliticalManagementPanel';
import { usePoliticalManagements } from '../../hooks/usePoliticalManagements';

export function CandidateStagePage() {
  const { records, loading, error } = usePoliticalManagements('political');

  return (
    <div className="page-container section-pad space-y-14">
      <header className="space-y-4 border-b hairline pb-10">
        <Link to="/vida-politica" className="text-link inline-flex text-sm font-semibold">← Vida política</Link>
        <p className="eyebrow">Vida política · Pasto</p>
        <h1 className="display-title">Candidato político</h1>
        <p className="lead">Gestiones y acciones de participación ciudadana documentadas por Andrés Camilo Vidal Canchón.</p>
      </header>
      <PoliticalManagementPanel
        title="Gestiones de vida política"
        records={records}
        loading={loading}
        error={error}
        emptyMessage="Aún no hay gestiones públicas registradas en esta sección."
      />
    </div>
  );
}
