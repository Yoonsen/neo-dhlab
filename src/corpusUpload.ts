import { ActiveCorpus, buildCorpusRequest, CorpusResponse, extractCorpusToken, importCorpusToken } from './api';
import { parseCorpusFile } from './excelCorpusParser';
import type { UiStrings } from './i18n';

/** File types a corpus can be read from: id/URN lists (.xlsx, .csv, .tsv, .txt) or a saved token. */
export const CORPUS_FILE_ACCEPT = '.xlsx,.csv,.tsv,.txt,.json,.token';

/**
 * Reads a corpus file into an active corpus: a saved Roaring token (.token.json / .txt) is imported
 * as is; otherwise the dhlabid or urn column is sent to /corpus and comes back as a token.
 * Throws with a readable message when the file holds no ids.
 */
export async function corpusFromFile(
  baseUrl: string,
  file: File,
  t: UiStrings,
  label?: string
): Promise<ActiveCorpus> {
  if (!/\.xlsx$/i.test(file.name)) {
    const token = extractCorpusToken(await file.text());
    if (token) {
      const { data, clientMs } = await importCorpusToken(baseUrl, token);
      return {
        enabled: true,
        label: label || file.name.replace(/(\.token)?\.(txt|json|token)$/i, ''),
        corpusToken: data.corpusToken,
        filterIds: [],
        size: data.size,
        sourceDescription: `Roaring-token (${clientMs} ms)`,
      };
    }
  }
  const extracted = await parseCorpusFile(file);
  if (extracted.dhlabids.length === 0 && extracted.urns.length === 0) {
    throw new Error(t.uploadNoIds(file.name));
  }
  const req: { dhlabids?: number[]; urns?: string[] } = {};
  if (extracted.dhlabids.length > 0) req.dhlabids = extracted.dhlabids;
  if (extracted.urns.length > 0) req.urns = extracted.urns;
  const { data, clientMs } = await buildCorpusRequest(baseUrl, req);
  const byteSize = Math.round((data.corpusToken.length * 3) / 4);
  return {
    enabled: true,
    label: label || file.name.replace(/\.(xlsx|csv|tsv|txt)$/i, ''),
    corpusToken: data.corpusToken,
    filterIds: [],
    size: data.size,
    sourceDescription: `Roaring (${byteSize} B · ${clientMs} ms)${unknownNote(data, t)}`,
  };
}

function unknownNote(data: CorpusResponse, t: UiStrings): string {
  return data.unknownUrns > 0 ? ` · ${data.unknownUrns.toLocaleString('nb-NO')} ${t.unknownUrnsNote}` : '';
}
