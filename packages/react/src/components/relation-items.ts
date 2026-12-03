import type { AstraRecord } from '../model/records.js';
import type { Analysis } from '@astra-spec/sdk/reports';
import type { LinkedRecord } from '../model/relations.js';
import { recordTitle, recordKind } from '../model/records.js';
import { linkUniverseName } from '../model/universes.js';
import type { RelationItem } from '../primitives/relation-list.js';
import type { OpenRecordHandler } from '../lib/detail-stack.js';

// Glue between model records and the RelationList primitive: it needs both
// `recordTitle` from model and the item shape from primitives, which no lower
// layer can see together, so it stays here beside the components that use it.

/** Builds a relation-list item for a record, with navigation when the caller handles it. */
export function relationItemForRecord(
  record: AstraRecord,
  analysis: Analysis | undefined,
  onOpen: OpenRecordHandler | undefined,
  overrides: Partial<RelationItem> = {},
): RelationItem {
  const title = recordTitle(record);
  return {
    key: record.ref,
    label: title,
    kind: recordKind(record),
    accessibleLabel: `View ${recordKind(record)}: ${title}`,
    onOpen:
      analysis && onOpen
        ? () => {
            onOpen(record, analysis);
          }
        : undefined,
    ...overrides,
  };
}

/**
 * Builds relation-list items for linked records; unresolved links show their
 * ref. A link names its universe where that says something — it pins one, or
 * another link reads the same record in another — and when opened passes on
 * its universe only as a pin, so an unpinned record follows the viewed one.
 * `describe` adds a caller's own detail ahead of the universe.
 */
export function relationItemsForLinks(
  links: LinkedRecord[],
  onOpen: OpenRecordHandler | undefined,
  describe?: (link: LinkedRecord) => string | undefined,
): RelationItem[] {
  const universes = new Map<string, Set<string | undefined>>();
  for (const { ref, universeRef } of links) universes.set(ref, (universes.get(ref) ?? new Set()).add(universeRef));
  return links.map((link) => {
    const { record, analysis, pinned } = link;
    const universe = linkUniverseName(link, (universes.get(link.ref)?.size ?? 0) > 1);
    const key = JSON.stringify([link.ref, link.universeRef]);
    const detail = [describe?.(link), universe].filter(Boolean).join(' · ') || undefined;
    if (!record) return { key, label: link.ref, identifier: link.ref, detail };
    return relationItemForRecord(record, analysis, undefined, {
      key,
      detail,
      accessibleLabel: `View ${recordKind(record)}: ${recordTitle(record)}${universe ? ` (${universe})` : ''}`,
      onOpen:
        analysis && onOpen
          ? () => {
              onOpen(record, analysis, pinned ? link.universeRef : undefined);
            }
          : undefined,
    });
  });
}
