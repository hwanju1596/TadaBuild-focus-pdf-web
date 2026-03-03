'use client';

import { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFViewerProps {
  fileUrl: string;
  currentPage: number;
  highlightBox?: { x0: number; y0: number; x1: number; y1: number } | null;
  onPageChange?: (page: number) => void;
  onPageClick?: (pageIndex: number, x: number, y: number) => void;
  onReset?: () => void;
}

export default function PDFViewer({ fileUrl, currentPage, highlightBox, onPageChange, onPageClick, onReset }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [scale, setScale] = useState<number>(1.0);
  const containerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  
  const [pendingScroll, setPendingScroll] = useState(false);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    pageRefs.current = new Array(numPages).fill(null);
    // 문서 로드 직후 중앙 정렬 (새로고침 대응)
    setTimeout(centerPDF, 500);
  }

  // PDF를 화면 중앙에 맞추는 핵심 함수
  const centerPDF = () => {
    const container = containerRef.current;
    const firstPage = pageRefs.current[0];
    if (container && firstPage) {
      const viewWidth = container.clientWidth;
      const viewHeight = container.clientHeight;
      
      // 첫 페이지의 중앙 좌표 계산
      const targetLeft = firstPage.offsetLeft + (firstPage.clientWidth / 2) - (viewWidth / 2);
      // 페이지 상단에서 150px 정도 아래로 더 내려서 본문이 잘 보이게 함
      const targetTop = firstPage.offsetTop - 10;

      container.scrollTo({
        left: targetLeft,
        top: targetTop,
        behavior: 'smooth'
      });
    }
  };

  // 1. 하이라이트 박스 변경 시 배율 설정
  useEffect(() => {
    if (highlightBox) {
      const container = containerRef.current;
      if (container) {
        const boxWidth = Math.max(highlightBox.x1 - highlightBox.x0, 20);
        const boxHeight = Math.max(highlightBox.y1 - highlightBox.y0, 10);
        
        // 타겟 배율 계산
        const targetScale = Math.min(
          (container.clientWidth - 150) / boxWidth,
          (container.clientHeight - 150) / boxHeight
        );
        setScale(Math.min(Math.max(targetScale, 1.8), 4.5));
        setPendingScroll(true);
      }
    }
  }, [highlightBox, currentPage]);

  // 2. 항목 클릭 시 정밀 스크롤
  useEffect(() => {
    if (pendingScroll && containerRef.current && highlightBox) {
      const performScroll = () => {
        const container = containerRef.current;
        const pageIdx = currentPage - 1;
        const pageElement = pageRefs.current[pageIdx];
        
        if (container && pageElement) {
          const centerX = ((highlightBox.x0 + highlightBox.x1) / 2) * scale;
          const centerY = ((highlightBox.y0 + highlightBox.y1) / 2) * scale;
          const viewWidth = container.clientWidth;
          const viewHeight = container.clientHeight;

          const targetLeft = pageElement.offsetLeft + centerX - (viewWidth / 2);
          const targetTop = pageElement.offsetTop + centerY - (viewHeight / 2);

          container.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
          setPendingScroll(false);
        }
      };
      const timer = setTimeout(performScroll, 400);
      return () => clearTimeout(timer);
    }
  }, [pendingScroll, scale, highlightBox, currentPage]);

  const handleReset = () => {
    setScale(1.0);
    if (onReset) onReset();
    setTimeout(centerPDF, 100);
  };

  const handlePageClick = (e: React.MouseEvent, pageIndex: number) => {
    if (!onPageClick) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    onPageClick(pageIndex, x, y);
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', bottom: '24px', right: '24px', display: 'flex', flexDirection: 'column', gap: '8px', zIndex: 20 }}>
        <button className="btn" onClick={() => setScale(s => Math.min(s + 0.3, 5.0))} title="Zoom In" style={{ width: '40px', height: '40px', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>+</button>
        <button className="btn" onClick={handleReset} title="Reset & Center" style={{ width: '50px', height: '40px', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold', background: '#34c759', color: 'white', border: 'none' }}>RESET</button>
        <button className="btn" onClick={() => setScale(s => Math.max(s - 0.3, 0.5))} title="Zoom Out" style={{ width: '40px', height: '40px', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>-</button>
        <div className="btn" style={{ fontSize: '11px', background: 'white', fontWeight: 700 }}>{Math.round(scale * 100)}%</div>
      </div>

      <div className="viewer-container" ref={containerRef} style={{ width: '100%', height: '100%', overflow: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', backgroundColor: '#333' }}>
        <div className="pdf-document-wrapper" style={{ padding: '300px 1000px', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <Document file={fileUrl} onLoadSuccess={onDocumentLoadSuccess}>
            {Array.from(new Array(numPages), (el, index) => (
              <div 
                key={`page_${index + 1}`} 
                ref={(el) => { pageRefs.current[index] = el; }}
                onClick={(e) => handlePageClick(e, index)}
                style={{ marginBottom: '50px', position: 'relative', background: 'white', boxShadow: '0 10px 50px rgba(0,0,0,0.6)' }}
              >
                <Page pageNumber={index + 1} scale={scale} />
                
                {highlightBox && currentPage === index + 1 && (
                  <div style={{
                    position: 'absolute',
                    left: `${highlightBox.x0 * scale}px`,
                    top: `${highlightBox.y0 * scale}px`,
                    width: `${(highlightBox.x1 - highlightBox.x0) * scale}px`,
                    height: `${(highlightBox.y1 - highlightBox.y0) * scale}px`,
                    backgroundColor: 'rgba(255, 235, 59, 0.5)',
                    border: '3px solid #ff9100',
                    pointerEvents: 'none',
                    zIndex: 10,
                    boxShadow: '0 0 25px rgba(255, 145, 0, 0.8)',
                    animation: 'pulse 1.5s infinite'
                  }} />
                )}
              </div>
            ))}
          </Document>
        </div>
      </div>
      <style jsx global>{`@keyframes pulse { 0% { opacity: 0.3; } 50% { opacity: 1; } 100% { opacity: 0.3; } }`}</style>
    </div>
  );
}
