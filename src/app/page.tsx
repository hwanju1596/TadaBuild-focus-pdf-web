'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { Upload, History, FileText, Loader2 } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import HistoryModal from '@/components/HistoryModal';
import dynamic from 'next/dynamic';

const PDFViewer = dynamic(() => import('@/components/PDFViewer'), {
  ssr: false,
  loading: () => <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#333', color: 'white' }}>Loading Viewer...</div>
});

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000/api';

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

function PDFNavigatorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [currentDoc, setCurrentDoc] = useState<DocumentMetadata | null>(null);
  const [textItems, setTextItems] = useState<TextItem[]>([]);
  const [history, setHistory] = useState<DocumentMetadata[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [highlightBox, setHighlightBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  // Read state from URL on mount
  useEffect(() => {
    const docId = searchParams.get('docId');
    const page = searchParams.get('page');
    
    if (docId) {
      loadDocumentFromId(docId, page ? parseInt(page) : 1);
    }
    fetchHistory();
  }, []);

  // Update URL when state changes
  useEffect(() => {
    if (currentDoc) {
      const params = new URLSearchParams();
      params.set('docId', currentDoc.id);
      params.set('page', currentPage.toString());
      router.push(`?${params.toString()}`);
    }
  }, [currentDoc, currentPage]);

  const loadDocumentFromId = async (docId: string, page: number) => {
    try {
      // Get document metadata
      const historyRes = await axios.get(`${API_BASE}/documents`);
      const doc = historyRes.data.find((d: DocumentMetadata) => d.id === docId);
      if (doc) {
        setCurrentDoc(doc);
        fetchItems(docId);
        setCurrentPage(page);
      }
    } catch (error) {
      console.error('Error loading document from URL:', error);
    }
  };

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
      setCurrentPage(1);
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
    console.log('Item Clicked:', item.text, 'BBox:', item.bbox, 'ID:', item.id);
    setSelectedItemId(item.id);
    setCurrentPage(item.page_index + 1);
    setHighlightBox(item.bbox);
  };

  const handlePageClick = (pageIndex: number, x: number, y: number) => {
    console.log('Page Clicked at:', { x, y, pageIndex });
    const pageItems = textItems.filter(item => item.page_index === pageIndex);
    if (pageItems.length === 0) return;

    let matchingItem = pageItems.find(item => {
      const { x0, y0, x1, y1 } = item.bbox;
      return x >= x0 && x <= x1 && y >= y0 && y <= y1;
    });

    if (matchingItem) {
      console.log('Direct Match Found:', matchingItem.text);
    }

    if (!matchingItem) {
      let minDistance = Infinity;
      let nearestItem: TextItem | null = null;
      
      pageItems.forEach(item => {
        const { x0, y0, x1, y1 } = item.bbox;
        const centerX = (x0 + x1) / 2;
        const centerY = (y0 + y1) / 2;
        const distance = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
        
        if (distance < minDistance) {
          minDistance = distance;
          nearestItem = item;
        }
      });
      
      if (nearestItem) {
        console.log('Nearest Match Found:', (nearestItem as TextItem).text, 'Distance:', minDistance);
        matchingItem = nearestItem;
      }
    }

    if (matchingItem) {
      setSelectedItemId(matchingItem.id);
      setHighlightBox(matchingItem.bbox);
      setCurrentPage(pageIndex + 1);
    }
  };

  const handleResetView = () => {
    setSelectedItemId(null);
    setHighlightBox(null);
  };

  return (
    <div className="app-container">
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <FileText className="text-primary" size={24} color="var(--primary-color)" />
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700 }}>PDF Navigator</h1>
          {currentDoc && (
            <span style={{ marginLeft: '12px', fontSize: '14px', color: 'var(--text-secondary)', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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
              onReset={handleResetView}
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

export default function Home() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PDFNavigatorContent />
    </Suspense>
  );
}
