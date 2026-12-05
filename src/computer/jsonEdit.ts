import * as jsonc from 'jsonc-parser';

/**
 * Writes `json` into the text of a JSON file by changing only what differs, so that comments, trailing
 * commas and the layout of the rest stay as they are. Undefined when the text cannot be read as JSON;
 * then the whole file has to be written.
 */
export function editJson(text: string, json: unknown, indent: string | number, eol: string): string | undefined {
  const errors: jsonc.ParseError[] = [];
  const old: unknown = text.trim() ? jsonc.parse(text, errors, { allowTrailingComma: true }) : undefined;
  if (errors.length || old === undefined) return undefined;
  const formattingOptions: jsonc.FormattingOptions = { insertSpaces: indent !== '\t', tabSize: typeof indent === 'number' ? indent : 4, eol };
  let out = text;
  const set = (path: jsonc.JSONPath, value: unknown) => {
    out = jsonc.applyEdits(out, jsonc.modify(out, path, value, { formattingOptions }));
  };
  const walk = (path: jsonc.JSONPath, before: unknown, after: unknown) => {
    if (same(before, after)) return;
    if (isObject(before) && isObject(after)) {
      for (const key of Object.keys(before)) if (!(key in after)) set([...path, key], undefined);
      for (const [key, value] of Object.entries(after)) {
        if (key in before) walk([...path, key], before[key], value);
        else set([...path, key], value);
      }
    } else if (Array.isArray(before) && Array.isArray(after) && before.length === after.length) {
      after.forEach((value, i) => walk([...path, i], before[i], value));
    } else set(path, after);
  };
  walk([], old, json);
  return out;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (isObject(a) && isObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(k => k in b && same(a[k], b[k]));
  }
  return false;
}
