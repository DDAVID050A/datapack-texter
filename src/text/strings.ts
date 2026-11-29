import * as vscode from 'vscode';

export type TextStrings = ReturnType<typeof textStrings>;

export function textStrings() {
  const t = vscode.l10n.t;
  return {
    formatting: t('Formatting'),
    bold: t('Bold'),
    italic: t('Italic'),
    underlined: t('Underline'),
    strikethrough: t('Strikethrough'),
    obfuscated: t('Obfuscated'),
    clear: t('Clear formatting'),
    undo: t('Undo'),
    redo: t('Redo'),
    color: t('Color'),
    noColor: t('Default color'),
    customColor: t('Custom color'),
    shadow: t('Shadow Color'),
    defaultShadow: t('Default shadow'),
    noShadow: t('No shadow'),
    shadowColor: t('Shadow Color'),
    shadowOpacity: t('Shadow opacity'),
    page: t('Text to edit'),
    output: t('Output'),
    linesHint: t('Each line is one line of the list.'),
    showSource: t('Show in text editor'),
    lost: t('This text component was removed or can no longer be read. Fix it in the text editor to continue.'),
    other: t('Also has: {0}', '{0}'),
    save: t('Save'),
    unsaved: t('Unsaved changes'),
    conflict: t('This text component was changed in the file. Saving here replaces that change.'),
    insert: t('Insert'),
    apply: t('Apply'),
    cancel: t('Cancel'),
    remove: t('Delete'),
    required: t('Required'),
    editHint: t('Double-click to edit'),
    listHint: t('One per line. Plain text, or a component such as {0}.', '{"text":"a","bold":true}'),
    componentHint: t('Plain text, or a component such as {0}.', '{"text":"a","bold":true}'),
    plainConflict: t('This cannot be used together with interpreting as a text component.'),
    fields: {
      key: t('Translation key'), fallback: t('Fallback text'), arguments: t('Arguments (one per line)'),
      holder: t('Score holder'), objective: t('Objective'), selector: t('Selector'), separator: t('Separator'),
      keybind: t('Key'), path: t('NBT path'), position: t('Block position'), entity: t('Entity'), storage: t('Storage ID'),
      interpret: t('Interpret as a text component'), plain: t('No NBT coloring'),
      atlas: t('Atlas'), sprite: t('Sprite'), player: t('Player name'), hat: t('Show hat layer'),
    },
    colors: {
      black: t('Black'), dark_blue: t('Dark blue'), dark_green: t('Dark green'), dark_aqua: t('Dark aqua'),
      dark_red: t('Dark red'), dark_purple: t('Dark purple'), gold: t('Gold'), gray: t('Gray'),
      dark_gray: t('Dark gray'), blue: t('Blue'), green: t('Green'), aqua: t('Aqua'),
      red: t('Red'), light_purple: t('Light purple'), yellow: t('Yellow'), white: t('White'),
    } as Record<string, string>,
  };
}
