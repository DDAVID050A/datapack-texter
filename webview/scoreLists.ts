import type { Around, Completions } from '../src/text/completions.ts';
import { selectorsOf } from '../src/text/selectors.ts';
import { el } from './dom.ts';
import { S } from './strings.ts';
import { suggest } from './suggest.ts';
import { currentVersion } from './version.ts';

/** The fields of the Score form: names on the left, objectives on the right. */
export function scoreLists(holder: HTMLInputElement, objective: HTMLInputElement, [holderRow, objectiveRow]: HTMLElement[], around: (name: string) => Around | undefined) {
  const status = el('p', { className: 'note', hidden: true }, S.noSpyglass);
  const onAnswer = ({ installed }: Completions) => { status.hidden = installed; };
  const holders = suggest(holder, { around: () => around('score.name'), list: true, always: () => selectorsOf(currentVersion()), onAnswer });
  const objectives = suggest(objective, { around: () => around('score.objective'), list: true, onAnswer });
  return {
    body: [
      el('div', { className: 'columns' }, el('div', { className: 'column' }, holderRow, ...holders.list), el('div', { className: 'column' }, objectiveRow, ...objectives.list)),
      status, holders.popup, objectives.popup,
    ],
    destroy: () => {
      holders.destroy();
      objectives.destroy();
    },
  };
}
