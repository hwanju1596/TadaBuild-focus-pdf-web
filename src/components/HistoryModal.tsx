'use client';

import { X } from 'lucide-react';

interface DocumentMetadata {
  id: string;
  filename: string;
  page_count: number;
  created_at: string;
}

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: DocumentMetadata[];
  onSelect: (doc: DocumentMetadata) => void;
}

export default function HistoryModal({ isOpen, onClose, documents, onSelect }: HistoryModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>History</h2>
          <button className="btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          {documents.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px' }}>
              No history yet. Upload a PDF to get started!
            </div>
          ) : (
            documents.map((doc) => (
              <div key={doc.id} className="history-item" onClick={() => onSelect(doc)}>
                <div style={{ fontWeight: 600, marginBottom: '4px' }}>{doc.filename}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', gap: '16px' }}>
                  <span>{doc.page_count} pages</span>
                  <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
