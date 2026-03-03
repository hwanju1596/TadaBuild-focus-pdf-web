'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { Search } from 'lucide-react';

interface TextItem {
  id: string;
  page_index: number;
  item_index: number;
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

interface SidebarProps {
  items: TextItem[];
  selectedItemId: string | null;
  onItemClick: (item: TextItem) => void;
}

export default function Sidebar({ items, selectedItemId, onItemClick }: SidebarProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLDivElement>(null);

  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return items;
    const lowerSearch = searchTerm.toLowerCase();
    return items.filter(item => item.text.toLowerCase().includes(lowerSearch));
  }, [items, searchTerm]);

  useEffect(() => {
    if (selectedItemId && activeItemRef.current) {
      activeItemRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedItemId]);

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div style={{ marginBottom: '12px' }}>Extracted Text ({filteredItems.length}/{items.length})</div>
        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            placeholder="Search text..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 32px',
              borderRadius: '6px',
              border: '1px solid var(--border-color)',
              fontSize: '14px',
              outline: 'none'
            }}
          />
        </div>
      </div>
      <div className="text-list" ref={listRef}>
        {filteredItems.map((item) => (
          <div
            key={item.id}
            ref={selectedItemId === item.id ? activeItemRef : null}
            className={`text-item ${selectedItemId === item.id ? 'active' : ''}`}
            onClick={() => onItemClick(item)}
          >
            {item.text}
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Page {item.page_index + 1}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
