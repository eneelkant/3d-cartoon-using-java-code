import {
  PROJECT_SCHEMA_VERSION,
  ProjectDocumentSchema,
  type ProjectDocument,
} from '@cartoon/shared-types';

export function migrateProject(raw: unknown): ProjectDocument {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid project document');
  }
  const doc = raw as { metadata?: { schemaVersion?: number } };
  const version = doc.metadata?.schemaVersion ?? 1;
  if (version > PROJECT_SCHEMA_VERSION) {
    throw new Error(`Unsupported project schema version: ${version}`);
  }
  // v1 is current — future migrations chain here
  return ProjectDocumentSchema.parse(raw);
}
