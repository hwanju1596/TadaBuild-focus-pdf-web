'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { Search, Pin, PinOff } from 'lucide-react';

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
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const listRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLDivElement>(null);

  // 로컬 스토리지에서 고정된 아이템 불러오기 (선택 사항)
  useEffect(() => {
    const saved = localStorage.getItem('pinned_items');
    if (saved) {
      try {
        setPinnedIds(new Set(JSON.parse(saved)));
      } catch (e) {
        console.error('Failed to load pinned items', e);
      }
    }
  }, []);

  // 고정 상태 변경 및 저장
  const togglePin = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // 부모 클릭 이벤트(아이템 선택) 방지
    const newPinned = new Set(pinnedIds);
    if (newPinned.has(id)) {
      newPinned.delete(id);
    } else {
      newPinned.add(id);
    }
    setPinnedIds(newPinned);
    localStorage.setItem('pinned_items', JSON.stringify(Array.from(newPinned)));
  };

  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return items;
    const lowerSearch = searchTerm.toLowerCase();
    return items.filter(item => item.text.toLowerCase().includes(lowerSearch));
  }, [items, searchTerm]);

  // 고정된 아이템과 일반 아이템 분리
  const { pinnedList, unpinnedList } = useMemo(() => {
    const pinned: TextItem[] = [];
    const unpinned: TextItem[] = [];
    filteredItems.forEach(item => {
      if (pinnedIds.has(item.id)) {
        pinned.push(item);
      } else {
        unpinned.push(item);
      }
    });
    return { pinnedList: pinned, unpinnedList: unpinned };
  }, [filteredItems, pinnedIds]);

  useEffect(() => {
    if (selectedItemId && activeItemRef.current) {
      activeItemRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedItemId]);

  const renderItem = (item: TextItem) => {
    const isPinned = pinnedIds.has(item.id);
    return (
      <div
        key={item.id}
        ref={selectedItemId === item.id ? activeItemRef : null}
        className={`text-item ${selectedItemId === item.id ? 'active' : ''}`}
        onClick={() => onItemClick(item)}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ wordBreak: 'break-all' }}>{item.text}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Page {item.page_index + 1}
          </div>
        </div>
        <button 
          onClick={(e) => togglePin(e, item.id)}
          style={{ 
            background: 'none', 
            border: 'none', 
            cursor: 'pointer', 
            padding: '4px',
            color: isPinned ? 'var(--primary-color)' : '#ccc'
          }}
          title={isPinned ? "Unpin" : "Pin to top"}
        >
          {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
        </button>
      </div>
    );
  };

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
      <div className="text-list">
        {pinnedList.length > 0 && (
          <>
            <div style={{ padding: '8px 16px', fontSize: '12px', fontWeight: 'bold', backgroundColor: '#f0f0f0', color: '#666' }}>
              PINNED
            </div>
            {pinnedList.map(renderItem)}
            <div style={{ padding: '8px 16px', fontSize: '12px', fontWeight: 'bold', backgroundColor: '#f0f0f0', color: '#666', borderTop: '1px solid var(--border-color)' }}>
              ALL ITEMS
            </div>
          </>
        )}
        {unpinnedList.map(renderItem)}
      </div>
    </aside>
  );
}
