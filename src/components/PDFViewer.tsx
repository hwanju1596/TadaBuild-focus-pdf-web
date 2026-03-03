'use client';

import { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Set worker path
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFViewerProps {
  fileUrl: string;
  currentPage: number;
  highlightBox?: { x0: number; y0: number; x1: number; y1: number } | null;
  onPageChange?: (page: number) => void;
  onPageClick?: (pageIndex: number, x: number, y: number) => void;
}

export default function PDFViewer({ fileUrl, currentPage, highlightBox, onPageChange, onPageClick }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [scale, setScale] = useState<number>(1.2);
  const containerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    pageRefs.current = new Array(numPages).fill(null);
  }

  // Scroll to highlight box or page if provided
  useEffect(() => {
    if (currentPage > 0 && pageRefs.current[currentPage - 1]) {
      const pageElement = pageRefs.current[currentPage - 1];
      if (pageElement) {
        // Only scroll if it's not already in view
        pageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [currentPage, highlightBox]);

  const handlePageClick = (e: React.MouseEvent, pageIndex: number) => {
    if (!onPageClick) return;
    
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    
    onPageClick(pageIndex, x, y);
  };

  return (
    <div className="viewer-container" ref={containerRef} style={{ width: '100%', height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div className="pdf-document-wrapper">
        <Document
          file={fileUrl}
          onLoadSuccess={onDocumentLoadSuccess}
          loading={<div className="loading" style={{ padding: '40px' }}>Loading PDF...</div>}
        >
          {Array.from(new Array(numPages), (el, index) => (
            <div 
              key={`page_${index + 1}`} 
              ref={(el) => { pageRefs.current[index] = el; }}
              onClick={(e) => handlePageClick(e, index)}
              style={{ 
                marginBottom: '20px', 
                position: 'relative', 
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)', 
                background: 'white',
                cursor: 'crosshair'
              }}
            >
              <Page
                pageNumber={index + 1}
                scale={scale}
                renderAnnotationLayer={true}
                renderTextLayer={true}
              />
              {/* Highlight Overlay */}
              {highlightBox && currentPage === index + 1 && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${highlightBox.x0 * scale}px`,
                    top: `${highlightBox.y0 * scale}px`,
                    width: `${(highlightBox.x1 - highlightBox.x0) * scale}px`,
                    height: `${(highlightBox.y1 - highlightBox.y0) * scale}px`,
                    backgroundColor: 'rgba(255, 255, 0, 0.4)',
                    border: '1px solid yellow',
                    pointerEvents: 'none',
                    zIndex: 5,
                    borderRadius: '2px',
                    transition: 'all 0.3s ease'
                  }}
                />
              )}
            </div>
          ))}
        </Document>
      </div>
    </div>
  );
}
