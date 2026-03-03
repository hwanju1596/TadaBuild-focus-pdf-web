'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, History, FileText, Loader2 } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import PDFViewer from '@/components/PDFViewer';
import HistoryModal from '@/components/HistoryModal';

const API_BASE = 'http://localhost:8000/api';

interface DocumentMetadata {
  id: string;
  filename: string;
  page_count: number;
  created_at: string;
}

interface TextItem {
  id: string;
  page_index: number;
  item_index: number;
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

export default function Home() {
  const [currentDoc, setCurrentDoc] = useState<DocumentMetadata | null>(null);
  const [textItems, setTextItems] = useState<TextItem[]>([]);
  const [history, setHistory] = useState<DocumentMetadata[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [highlightBox, setHighlightBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  // Fetch history on mount
  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE}/documents`);
      setHistory(response.data);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  const fetchItems = async (docId: string) => {
    try {
      const response = await axios.get(`${API_BASE}/documents/${docId}/items`);
      setTextItems(response.data);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setIsUploading(true);
    try {
      const response = await axios.post(`${API_BASE}/documents`, formData);
      const newDoc = response.data;
      setCurrentDoc(newDoc);
      fetchItems(newDoc.id);
      fetchHistory();
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Failed to upload PDF. Please ensure it is a valid PDF file.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelectDoc = (doc: DocumentMetadata) => {
    setCurrentDoc(doc);
    fetchItems(doc.id);
    setIsHistoryOpen(false);
    setSelectedItemId(null);
    setCurrentPage(1);
    setHighlightBox(null);
  };

  const handleItemClick = (item: TextItem) => {
    setSelectedItemId(item.id);
    setCurrentPage(item.page_index + 1);
    setHighlightBox(item.bbox);
  };

  const handlePageClick = (pageIndex: number, x: number, y: number) => {
    // Filter items by page
    const pageItems = textItems.filter(item => item.page_index === pageIndex);
    if (pageItems.length === 0) return;

    // 1. Check if point is inside any bbox
    let matchingItem = pageItems.find(item => {
      const { x0, y0, x1, y1 } = item.bbox;
      return x >= x0 && x <= x1 && y >= y0 && y <= y1;
    });

    // 2. If not, find nearest item by distance to center
    if (!matchingItem) {
      let minDistance = Infinity;
      pageItems.forEach(item => {
        const { x0, y0, x1, y1 } = item.bbox;
        const centerX = (x0 + x1) / 2;
        const centerY = (y0 + y1) / 2;
        const distance = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
        
        if (distance < minDistance) {
          minDistance = distance;
          matchingItem = item;
        }
      });
    }

    if (matchingItem) {
      setSelectedItemId(matchingItem.id);
      setHighlightBox(matchingItem.bbox);
      // We don't change page here because we are already on the page
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <FileText className="text-primary" size={24} color="var(--primary-color)" />
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700 }}>PDF Navigator</h1>
          {currentDoc && (
            <span style={{ marginLeft: '12px', fontSize: '14px', color: 'var(--text-secondary)' }}>
              {currentDoc.filename}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <label className="btn btn-primary">
            {isUploading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
            {isUploading ? 'Uploading...' : 'Upload PDF'}
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              disabled={isUploading}
            />
          </label>
          <button className="btn" onClick={() => setIsHistoryOpen(true)}>
            <History size={18} />
            History
          </button>
        </div>
      </header>

      <main className="main-content">
        {currentDoc ? (
          <>
            <Sidebar
              items={textItems}
              selectedItemId={selectedItemId}
              onItemClick={handleItemClick}
            />
            <PDFViewer
              fileUrl={`${API_BASE}/documents/${currentDoc.id}/file`}
              currentPage={currentPage}
              highlightBox={highlightBox}
              onPageChange={(page) => setCurrentPage(page)}
              onPageClick={handlePageClick}
            />
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            <FileText size={64} style={{ marginBottom: '16px', opacity: 0.2 }} />
            <p style={{ fontSize: '1.2rem' }}>Upload a PDF document to start navigating</p>
          </div>
        )}
      </main>

      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        documents={history}
        onSelect={handleSelectDoc}
      />
    </div>
  );
}
