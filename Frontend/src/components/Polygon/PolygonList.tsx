import React, { useState } from 'react';
import { useDebounce } from 'use-debounce';
import type { PolygonResponse } from '../../models/polygon';
import '../../styles/PolygonList.css';

interface PolygonListProps {
  polygons: PolygonResponse[];
  onEdit: (polygon: PolygonResponse) => void;
  onDelete: (id: number) => void;
  onDetail: (polygon: PolygonResponse) => void;
  page: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onSearch?: (term: string) => void;
  searchTerm?: string;
  isSearching?: boolean;
  // Çoklu seçim için eklenenler:
  selectedObjects: { type: 'point' | 'line' | 'polygon'; id: number }[];
  handleSelectObject: (type: 'point' | 'line' | 'polygon', id: number, multi?: boolean) => void;
  onBulkDelete: () => void;
  clearSelectedObjects: () => void;
  refreshKey?: number;
}

const PolygonList: React.FC<PolygonListProps> = ({ polygons, onEdit, onDelete, onDetail, page, pageSize, totalPages, totalCount, onPageChange, onSearch, searchTerm = '', isSearching, selectedObjects, handleSelectObject, onBulkDelete, clearSelectedObjects, refreshKey = 0 }) => {
  const [sortKey, setSortKey] = useState<'id' | 'name'>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [inputValue, setInputValue] = useState(searchTerm);
  const [debouncedValue] = useDebounce(inputValue, 300);

  React.useEffect(() => {
    if (onSearch) {
      onSearch(debouncedValue);
    }
    // eslint-disable-next-line
  }, [debouncedValue, refreshKey]);

  // Sıralama
  const sortedPolygons = [...polygons].sort((a, b) => {
    if (sortKey === 'id') {
      return sortDir === 'asc' ? a.id - b.id : b.id - a.id;
    } else {
      const aName = a.name || '';
      const bName = b.name || '';
      return sortDir === 'asc' ? aName.localeCompare(bName) : bName.localeCompare(aName);
    }
  });

  // Pagination bar
  const renderPagination = () => {
    if (totalPages <= 1) return null;
    const pages = [];
    const maxPageButtons = 7;
    let start = Math.max(1, page - 2);
    let end = Math.min(totalPages, page + 2);
    if (page <= 3) {
      end = Math.min(totalPages, maxPageButtons);
    } else if (page >= totalPages - 2) {
      start = Math.max(1, totalPages - maxPageButtons + 1);
    }
    // İlk sayfa
    if (start > 1) {
      pages.push(
        <button key={1} className={page === 1 ? 'active' : ''} onClick={() => onPageChange(1)}>1</button>
      );
      if (start > 2) pages.push(<span key="start-ellipsis">...</span>);
    }
    for (let i = start; i <= end; i++) {
      pages.push(
        <button key={i} className={page === i ? 'active' : ''} onClick={() => onPageChange(i)}>{i}</button>
      );
    }
    // Son sayfa
    if (end < totalPages) {
      if (end < totalPages - 1) pages.push(<span key="end-ellipsis">...</span>);
      pages.push(
        <button key={totalPages} className={page === totalPages ? 'active' : ''} onClick={() => onPageChange(totalPages)}>{totalPages}</button>
      );
    }
    return (
      <div className="pagination-bar">
        <button onClick={() => onPageChange(1)} disabled={page === 1}>İlk</button>
        <button onClick={() => onPageChange(page - 1)} disabled={page === 1}>Geri</button>
        {pages}
        <button onClick={() => onPageChange(page + 1)} disabled={page === totalPages}>İleri</button>
        <button onClick={() => onPageChange(totalPages)} disabled={page === totalPages}>Son</button>
        <span className="pagination-info">Toplam: {totalCount}</span>
      </div>
    );
  };

  if (sortedPolygons.length === 0) {
    return (
      <div className="polygon-list">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>🔷 Poligon Listesi ({totalCount})</h3>
          <input
            type="text"
            placeholder="Ara..."
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 15, minWidth: 120 }}
          />
          <select value={`${sortKey}-${sortDir}`} onChange={e => {
            const [key, dir] = e.target.value.split('-');
            setSortKey(key as 'id' | 'name');
            setSortDir(dir as 'asc' | 'desc');
          }} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 15 }}>
            <option value="id-asc">ID (Artan)</option>
            <option value="id-desc">ID (Azalan)</option>
            <option value="name-asc">İsim (A-Z)</option>
            <option value="name-desc">İsim (Z-A)</option>
          </select>
          {isSearching && <span style={{ color: '#ca8a04', fontWeight: 500 }}>⏳</span>}
        </div>
        <div className="polygon-list-empty">
          <p style={{ fontStyle: 'italic', color: '#888' }}>
            {inputValue.length >= 2 ? 'Arama sonucu bulunamadı.' : 'Henüz poligon eklenmemiş.'}
          </p>
        </div>
        {renderPagination()}
      </div>
    );
  }

  return (
    <div className="polygon-list">
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8, position: 'relative' }}>
        <h3 style={{ margin: 0 }}>🔷 Poligon Listesi ({totalCount})</h3>
        <input
          type="text"
          placeholder="Ara..."
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 15, minWidth: 120 }}
        />
        <select value={`${sortKey}-${sortDir}`} onChange={e => {
          const [key, dir] = e.target.value.split('-');
          setSortKey(key as 'id' | 'name');
          setSortDir(dir as 'asc' | 'desc');
        }} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 15 }}>
          <option value="id-asc">ID (Artan)</option>
          <option value="id-desc">ID (Azalan)</option>
          <option value="name-asc">İsim (A-Z)</option>
          <option value="name-desc">İsim (Z-A)</option>
        </select>
        {isSearching && <span style={{ color: '#ca8a04', fontWeight: 500 }}>⏳</span>}
        {selectedObjects.filter(obj => obj.type === 'polygon').length > 1 && (
          <div style={{ position: 'absolute', right: 0, top: -10, display: 'flex', gap: 8 }}>
            <button className="popup-btn popup-btn-danger" onClick={onBulkDelete}>🗑️ Toplu Sil</button>
            <button className="popup-btn" onClick={clearSelectedObjects}>Seçimi Temizle</button>
          </div>
        )}
      </div>
      <div className="polygon-list-container">
        {sortedPolygons.map((polygon) => (
          <div 
            key={polygon.id} 
            className="polygon-item"
            style={{ cursor: 'pointer' }}
            onClick={() => handleSelectObject('polygon', polygon.id, true)}
          >
            <input
              type="checkbox"
              checked={selectedObjects.some(obj => obj.type === 'polygon' && obj.id === polygon.id)}
              onChange={e => handleSelectObject('polygon', polygon.id, true)}
              onClick={e => e.stopPropagation()}
              style={{ marginRight: 8 }}
            />
            <div className="polygon-info">
              <h4>{polygon.name || `Poligon ${polygon.id}`}</h4>
              {polygon.description && (
                <p className="polygon-description">{polygon.description}</p>
              )}
              {polygon.category && (
                <p className="polygon-category">
                  📂 {polygon.category}
                </p>
              )}
              <p className="polygon-id">ID: {polygon.id}</p>
            </div>
            <div className="polygon-actions" onClick={e => e.stopPropagation()}>
              <button className="btn-detail" onClick={() => onDetail(polygon)} title="Detay"><span role="img" aria-label="Göz">👁️</span></button>
              <button className="btn-edit" onClick={() => onEdit(polygon)} title="Düzenle">✏️</button>
              <button className="btn-delete" onClick={() => onDelete(polygon.id)} title="Sil">🗑️</button>
            </div>
          </div>
        ))}
      </div>
      {renderPagination()}
    </div>
  );
};

export default PolygonList; 