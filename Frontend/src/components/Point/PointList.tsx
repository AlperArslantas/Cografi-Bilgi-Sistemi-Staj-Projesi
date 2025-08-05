import React, { useState } from 'react';
import { useDebounce } from 'use-debounce';
import type { PointResponse } from '../../models/point';
import '../../styles/PointList.css';

interface PointListProps {
  points: PointResponse[];
  onEdit: (point: PointResponse) => void;
  onDelete: (id: number) => void;
  onDetail: (point: PointResponse) => void;
  page: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onSearch?: (term: string) => void;
  searchTerm?: string;
  isSearching?: boolean;
  selectedObjects: { type: 'point' | 'line' | 'polygon'; id: number }[];
  handleSelectObject: (type: 'point' | 'line' | 'polygon', id: number, multi?: boolean) => void;
  onBulkDelete: () => void;
  clearSelectedObjects: () => void;
  refreshKey?: number;
}

const PointList: React.FC<PointListProps> = ({
  points, onEdit, onDelete, onDetail, page, pageSize, totalPages, totalCount, onPageChange, onSearch, searchTerm = '', isSearching,
  selectedObjects, handleSelectObject, onBulkDelete, clearSelectedObjects,
  refreshKey = 0
}) => {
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

  const getCoordinatesFromWkt = (wkt: string) => {
    const wktMatch = wkt.match(/POINT\s*\(([^)]+)\)/);
    if (wktMatch) {
      const coords = wktMatch[1].trim().split(/\s+/);
      if (coords.length >= 2) {
        const lon = parseFloat(coords[0]);
        const lat = parseFloat(coords[1]);
        return { lon, lat };
      }
    }
    return { lon: 0, lat: 0 };
  };

  // Sıralama
  const sortedPoints = [...points].sort((a, b) => {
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

  if (sortedPoints.length === 0) {
    return (
      <div className="point-list">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>📍 Nokta Listesi ({totalCount})</h3>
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
          {isSearching && <span style={{ color: '#4F46E5', fontWeight: 500 }}>⏳</span>}
        </div>
        <div className="point-list-empty">
          <p style={{ fontStyle: 'italic', color: '#888' }}>
            {inputValue.length >= 2 ? 'Arama sonucu bulunamadı.' : 'Henüz nokta eklenmemiş.'}
          </p>
        </div>
        {renderPagination()}
      </div>
    );
  }

  return (
    <div className="point-list">
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8, position: 'relative' }}>
        <h3 style={{ margin: 0 }}>📍 Nokta Listesi ({totalCount})</h3>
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
        {isSearching && <span style={{ color: '#2563eb', fontWeight: 500 }}>⏳</span>}
        {selectedObjects.filter(obj => obj.type === 'point').length > 1 && (
          <div style={{ position: 'absolute', right: 0, top: -10, display: 'flex', gap: 8 }}>
            <button className="popup-btn popup-btn-danger" onClick={onBulkDelete}>🗑️ Toplu Sil</button>
            <button className="popup-btn" onClick={clearSelectedObjects}>Seçimi Temizle</button>
          </div>
        )}
      </div>
      <div className="point-list-container">
        {sortedPoints.map((point) => (
          <div
            key={point.id}
            className="point-item"
            style={{ cursor: 'pointer' }}
            onClick={() => handleSelectObject('point', point.id, true)}
          >
            <input
              type="checkbox"
              checked={selectedObjects.some(obj => obj.type === 'point' && obj.id === point.id)}
              onChange={e => handleSelectObject('point', point.id, true)}
              onClick={e => e.stopPropagation()}
              style={{ marginRight: 8 }}
            />
            <div className="point-info">
              <h4>{point.name || `Nokta ${point.id}`}</h4>
              <p className="point-coordinates">📍 {point.wkt}</p>
              {point.description && <p className="point-description">{point.description}</p>}
              <p className="point-id">ID: {point.id}</p>
              <div className="point-type-info">
                <span className="point-type-code" style={{ color: point.typeColor }}>
                  {point.typeCode}
                </span>
                <span className="point-type-name">{point.typeName}</span>
              </div>
            </div>
            <div className="point-actions" onClick={e => e.stopPropagation()}>
              <button className="btn-detail" onClick={() => onDetail(point)} title="Detay"><span role="img" aria-label="Göz">👁️</span></button>
              <button className="btn-edit" onClick={() => onEdit(point)} title="Düzenle">✏️</button>
              <button className="btn-delete" onClick={() => onDelete(point.id)} title="Sil">🗑️</button>
            </div>
          </div>
        ))}
      </div>
      {renderPagination()}
    </div>
  );
};

export default PointList; 