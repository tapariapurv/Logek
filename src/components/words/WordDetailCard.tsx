// ============================================================
// LOGEK — Word Detail Card
// Shared full-detail word display: definitions, examples, synonyms,
// antonyms. Used by the Learn flow (after "I don't know it") and the
// standalone word search feature.
// ============================================================

import { Badge } from '../ui/Badge';
import { capitalize } from '../../utils/format';
import type { Word } from '../../types';

export function WordDetailCard({
  word,
  footer,
  showDifficulty,
}: {
  word: Word;
  footer?: React.ReactNode;
  showDifficulty?: boolean;
}) {
  const defs = word.definitions.slice(0, 3);

  return (
    <div className="card mt-2">
      <div className="flex items-start justify-between mb-4 gap-2">
        <div>
          <h2 className="text-3xl font-black text-text-primary tracking-tight">{word.word}</h2>
          {word.phonetic && <p className="text-text-muted text-sm font-mono mt-0.5">{word.phonetic}</p>}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Badge variant="default">{capitalize(word.partOfSpeech)}</Badge>
          {showDifficulty && (
            <Badge
              variant={
                word.difficulty.category === 'expert' ? 'error' :
                word.difficulty.category === 'advanced' ? 'warning' :
                word.difficulty.category === 'intermediate' ? 'accent' : 'teal'
              }
            >
              {capitalize(word.difficulty.category)}
            </Badge>
          )}
        </div>
      </div>

      {defs.length > 0 && (
        <div className="space-y-4">
          {defs.map((def, i) => (
            <div key={i}>
              <p className="text-xs uppercase tracking-wider text-text-muted mb-1">
                {defs.length > 1 ? `${capitalize(def.partOfSpeech)} — Definition ${i + 1}` : 'Definition'}
              </p>
              <p className="text-text-primary leading-relaxed">{def.definition}</p>
              {(def.example || (i === 0 && word.examples[0])) && (
                <p className="text-text-secondary text-sm italic leading-relaxed mt-1.5">
                  "{def.example || word.examples[0]}"
                </p>
              )}
            </div>
          ))}

          {word.synonyms.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-text-muted mb-2">Synonyms</p>
              <div className="flex flex-wrap gap-1.5">
                {word.synonyms.slice(0, 6).map(s => (
                  <Badge key={s} variant="teal">{s}</Badge>
                ))}
              </div>
            </div>
          )}

          {word.antonyms.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-text-muted mb-2">Antonyms</p>
              <div className="flex flex-wrap gap-1.5">
                {word.antonyms.slice(0, 6).map(a => (
                  <Badge key={a} variant="error">{a}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {footer}
    </div>
  );
}
