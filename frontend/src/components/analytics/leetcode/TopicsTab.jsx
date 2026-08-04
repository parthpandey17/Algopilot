import { usePlatformTopics } from '../../../lib/hooks/usePlatformData.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import { Card, CardHeader, CardBody } from '../../ui/Card.jsx';
import ConfidenceBar from '../../ui/ConfidenceBar.jsx';
import ClassificationChips from '../shared/ClassificationChips.jsx';

export default function TopicsTab({ platform }) {
  const q = usePlatformTopics(platform);
  return (
    <QueryBoundary query={q} isEmpty={(d) => !d?.topics?.length}>
      {(d) => {
        const rows = [...d.topics].filter((t) => t.problemsSolved > 0).sort((a, b) => b.confidence - a.confidence);
        return (
          <div className="space-y-5">
            <Card>
              <CardHeader title="Topic confidence" subtitle="Higher is stronger — based on the signals available for each topic" />
              <CardBody className="space-y-3">
                {rows.map((t) => (
                  <div key={t.tag} className="flex items-center gap-3">
                    <ConfidenceBar label={t.tag} value={t.confidence} />
                    <span className="tabular w-14 shrink-0 text-right text-xs text-muted">{t.problemsSolved} solved</span>
                  </div>
                ))}
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="At a glance" subtitle="Strong, weak, and untouched areas" />
              <CardBody><ClassificationChips classification={d.classification} /></CardBody>
            </Card>
          </div>
        );
      }}
    </QueryBoundary>
  );
}
