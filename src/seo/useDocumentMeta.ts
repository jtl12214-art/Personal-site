import { useEffect } from 'react';
import { applyDocumentMeta, type DocumentMetaSnapshot } from './documentMeta';

export function useDocumentMeta(meta: DocumentMetaSnapshot | null) {
  useEffect(() => {
    if (!meta) return;
    applyDocumentMeta(meta);
  }, [meta?.title, meta?.description, meta?.ogType, meta?.robots, meta?.canonicalPath]);
}