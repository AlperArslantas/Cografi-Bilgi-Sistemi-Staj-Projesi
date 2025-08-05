import React, { useEffect, useState } from 'react';
import { getPoints, searchPoints, type PagedResponse } from '../../api/pointApi';
import { getLines, searchLines, type PagedResponse as LinePagedResponse } from '../../api/lineApi';
import { getPolygons, searchPolygons, type PagedResponse as PolygonPagedResponse } from '../../api/polygonApi';
import { useDebounce } from 'use-debounce';
import type { PointResponse } from '../../models/point';
import type { LineResponse } from '../../models/line';
import type { PolygonResponse } from '../../models/polygon';
import '../../styles/PointList.css';

const PAGE_SIZE = 10;

export type CombinedItem =
  | (PointResponse & { type: 'point' })
  | (LineResponse & { type: 'line' })
  | (PolygonResponse & { type: 'polygon' });

type SortKey = 'id' | 'type' | 'name';
type SortDir = 'asc' | 'desc';

const typeOrder = { point: 0, line: 1, polygon: 2 };

// Yeni prop'lar:
interface CombinedListProps {
  onEditPoint: (point: PointResponse) => void;
  onDeletePoint: (id: number) => void;
  onDetailPoint: (point: PointResponse) => void;
  onEditLine: (line: LineResponse) => void;
  onDeleteLine: (id: number) => void;
  onDetailLine: (line: LineResponse) => void;
  onEditPolygon: (polygon: PolygonResponse) => void;
  onDeletePolygon: (id: number) => void;
  onDetailPolygon: (polygon: PolygonResponse) => void;
  selectedObjects: { type: 'point' | 'line' | 'polygon'; id: number }[];
  handleSelectObject: (type: 'point' | 'line' | 'polygon', id: number, multi?: boolean) => void;
  onBulkDelete: () => void;
  clearSelectedObjects: () => void;
  refreshKey?: number;
}

const CombinedList: React.FC<CombinedListProps> = ({
  onEditPoint, onDeletePoint, onDetailPoint,
  onEditLine, onDeleteLine, onDetailLine,
  onEditPolygon, onDeletePolygon, onDetailPolygon,
  selectedObjects, handleSelectObject,
  onBulkDelete, clearSelectedObjects,
  refreshKey = 0
}) => {
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [items, setItems] = useState<CombinedItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      let pointsRes, linesRes, polygonsRes;
      if (debouncedSearchTerm && debouncedSearchTerm.length >= 2) {
        [pointsRes, linesRes, polygonsRes] = await Promise.all([
          searchPoints(debouncedSearchTerm, page, PAGE_SIZE),
          searchLines(debouncedSearchTerm, page, PAGE_SIZE),
          searchPolygons(debouncedSearchTerm, page, PAGE_SIZE)
        ]);
      } else {
        [pointsRes, linesRes, polygonsRes] = await Promise.all([
          getPoints(page, PAGE_SIZE),
          getLines(page, PAGE_SIZE),
          getPolygons(page, PAGE_SIZE)
        ]);
      }
      const points = pointsRes.data.map(p => ({ ...p, type: 'point' as const }));
      const lines = linesRes.data.map(l => ({ ...l, type: 'line' as const }));
      const polygons = polygonsRes.data.map(poly => ({ ...poly, type: 'polygon' as const }));
      const combined: CombinedItem[] = [...points, ...lines, ...polygons];
      // Sıralama
      let sorted = [...combined];
      if (sortKey === 'id') {
        sorted.sort((a, b) => sortDir === 'asc' ? a.id - b.id : b.id - a.id);
      } else if (sortKey === 'type') {
        sorted.sort((a, b) => sortDir === 'asc' ? typeOrder[a.type] - typeOrder[b.type] : typeOrder[b.type] - typeOrder[a.type]);
      } else if (sortKey === 'name') {
        sorted.sort((a, b) => {
          const aName = (a as any).name || '';
          const bName = (b as any).name || '';
          return sortDir === 'asc' ? aName.localeCompare(bName) : bName.localeCompare(aName);
        });
      }
      setItems(sorted);
      setTotalPages(Math.max(pointsRes.totalPages, linesRes.totalPages, polygonsRes.totalPages));
      setTotalCount(pointsRes.totalCount + linesRes.totalCount + polygonsRes.totalCount);
      setLoading(false);
    };
    fetchAll();
  }, [page, sortKey, sortDir, debouncedSearchTerm, refreshKey]);

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [key, dir] = e.target.value.split('-');
    setSortKey(key as SortKey);
    setSortDir(dir as SortDir);
  };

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
    if (start > 1) {
      pages.push(
        <button key={1} className={page === 1 ? 'active' : ''} onClick={() => setPage(1)}>1</button>
      );
      if (start > 2) pages.push(<span key="start-ellipsis">...</span>);
    }
    for (let i = start; i <= end; i++) {
      pages.push(
        <button key={i} className={page === i ? 'active' : ''} onClick={() => setPage(i)}>{i}</button>
      );
    }
    if (end < totalPages) {
      if (end < totalPages - 1) pages.push(<span key="end-ellipsis">...</span>);
      pages.push(
        <button key={totalPages} className={page === totalPages ? 'active' : ''} onClick={() => setPage(totalPages)}>{totalPages}</button>
      );
    }
    return (
      <div className="pagination-bar">
        <button onClick={() => setPage(1)} disabled={page === 1}>İlk</button>
        <button onClick={() => setPage(page - 1)} disabled={page === 1}>Geri</button>
        {pages}
        <button onClick={() => setPage(page + 1)} disabled={page === totalPages}>İleri</button>
        <button onClick={() => setPage(totalPages)} disabled={page === totalPages}>Son</button>
        <span className="pagination-info">Toplam: {totalCount}</span>
      </div>
    );
  };

  return (
    <div className="point-list" style={{ position: 'relative' }}>
      {selectedObjects.length > 1 && (
        <div style={{ position: 'absolute', right: 0, top: 0, display: 'flex', gap: 8, zIndex: 2 }}>
          <button className="popup-btn popup-btn-danger" onClick={onBulkDelete}>🗑️ Toplu Sil</button>
          <button className="popup-btn" onClick={clearSelectedObjects}>Seçimi Temizle</button>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <h3 style={{ margin: 0 }}>📑 Tüm Objelerin Listesi</h3>
        <input
          type="text"
          placeholder="Ara..."
          value={searchTerm}
          onChange={e => { setSearchTerm(e.target.value); setPage(1); }}
          style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 15, minWidth: 120 }}
        />
        <select value={`${sortKey}-${sortDir}`} onChange={handleSortChange} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 15 }}>
          <option value="id-asc">ID (Artan)</option>
          <option value="id-desc">ID (Azalan)</option>
          <option value="type-asc">Tip (A-Z)</option>
          <option value="type-desc">Tip (Z-A)</option>
          <option value="name-asc">İsim (A-Z)</option>
          <option value="name-desc">İsim (Z-A)</option>
        </select>
        {loading && <span style={{ color: '#4F46E5', fontWeight: 500 }}>⏳ Yükleniyor...</span>}
      </div>
    
      <div className="point-list-container">
        {items.length === 0 ? (
          <div className="point-list-empty">
            <p style={{ fontStyle: 'italic', color: '#888' }}>
              {searchTerm.length >= 2 ? 'Arama sonucu bulunamadı.' : 'Kayıt yok.'}
            </p>
          </div>
        ) : (
          items.map(item => (
            <div
              key={item.type + '-' + item.id}
              className={item.type === 'point' ? 'point-item' : item.type === 'line' ? 'line-item' : 'polygon-item'}
              style={{ borderLeft: `5px solid ${item.type === 'point' ? '#2563eb' : item.type === 'line' ? '#7c3aed' : '#ca8a04'}`, cursor: 'pointer' }}
              onClick={() => {
                if (item.type === 'point') handleSelectObject('point', item.id, true);
                else if (item.type === 'line') handleSelectObject('line', item.id, true);
                else handleSelectObject('polygon', item.id, true);
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={selectedObjects.some(obj => obj.type === item.type && obj.id === item.id)}
                  onChange={e => handleSelectObject(item.type, item.id, true)}
                  onClick={e => e.stopPropagation()}
                  style={{ marginRight: 8 }}
                />
                <h4 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {item.name || `${item.type} ${item.id}`}
                  <span style={{ fontSize: 13, fontWeight: 600, borderRadius: 8, padding: '2px 10px', background: item.type === 'point' ? '#f1f5f9' : item.type === 'line' ? '#ede9fe' : '#fef9c3', color: item.type === 'point' ? '#2563eb' : item.type === 'line' ? '#7c3aed' : '#ca8a04', border: '1px solid ' + (item.type === 'point' ? '#2563eb22' : item.type === 'line' ? '#7c3aed22' : '#ca8a0422'), textTransform: 'uppercase', letterSpacing: 0.5 }}>{item.type === 'point' ? 'Nokta' : item.type === 'line' ? 'Çizgi' : 'Poligon'}</span>
                  {/* Tip bilgisi - sadece nokta ve çizgi için */}
                  {(item.type === 'point' || item.type === 'line') && (
                    <>
                      <span style={{ 
                        fontSize: 12, 
                        fontWeight: 600, 
                        borderRadius: 6, 
                        padding: '2px 8px', 
                        background: item.typeId === 1 ? '#4CAF50' : item.typeId === 2 ? '#2196F3' : '#FF9800',
                        color: 'white',
                        border: '1px solid ' + (item.typeId === 1 ? '#4CAF5022' : item.typeId === 2 ? '#2196F322' : '#FF980022'),
                        textTransform: 'uppercase',
                        letterSpacing: 0.5
                      }}>
                        {item.typeId === 1 ? 'A' : item.typeId === 2 ? 'B' : 'C'} Tipi
                      </span>
                      {/* Tip açıklaması */}
                      <span style={{ 
                        fontSize: 11, 
                        color: '#666',
                        fontStyle: 'italic'
                      }}>
                        {item.typeId === 1 ? '(Serbest)' : item.typeId === 2 ? '(Bağlantılı)' : '(İzole)'}
                      </span>
                    </>
                  )}
                </h4>
                {/* Detaylı bilgi */}
                {item.type === 'point' && (
                  <>
                    <p className="point-coordinates">📍 {(() => {
                      const wktMatch = item.wkt.match(/POINT\s*\(([^)]+)\)/);
                      if (wktMatch) {
                        const coords = wktMatch[1].trim().split(/\s+/);
                        if (coords.length >= 2) {
                          return `${parseFloat(coords[0]).toFixed(4)}, ${parseFloat(coords[1]).toFixed(4)}`;
                        }
                      }
                      return item.wkt;
                    })()}</p>
                    {item.description && <p className="point-description">📄 {item.description}</p>}
                    <p className="point-id">ID: {item.id}</p>
                  </>
                )}
                {item.type === 'line' && (
                  <>
                    <p className="line-coordinates">📍 {(() => {
                      const wktMatch = item.wkt.match(/LINESTRING\s*\(([^)]+)\)/);
                      if (wktMatch) {
                        const coordsString = wktMatch[1];
                        const coordPairs = coordsString.split(',').map(pair => pair.trim());
                        return `${coordPairs.length} nokta`;
                      }
                      return item.wkt;
                    })()}</p>
                    {item.description && <p className="line-description">{item.description}</p>}
                    <p className="line-id">ID: {item.id}</p>
                  </>
                )}
                {item.type === 'polygon' && (
                  <>
                    <p className="polygon-coordinates">🟩 {(() => {
                      const wktMatch = item.wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/);
                      if (wktMatch) {
                        const coordsString = wktMatch[1];
                        const coordPairs = coordsString.split(',').map(pair => pair.trim());
                        return `${coordPairs.length} nokta`;
                      }
                      return item.wkt;
                    })()}</p>
                    {item.description && <p className="polygon-description">{item.description}</p>}
                    <p className="polygon-id">ID: {item.id}</p>
                  </>
                )}
              </div>
              <div className={item.type === 'point' ? 'point-actions' : item.type === 'line' ? 'line-actions' : 'polygon-actions'} onClick={e => e.stopPropagation()}>
                <button className="btn-detail" onClick={() => (item.type === 'point' ? onDetailPoint(item) : item.type === 'line' ? onDetailLine(item) : onDetailPolygon(item))} title="Detay">👁️</button>
                {item.type === 'point' && (
                  <>
                    <button className="btn-edit" onClick={() => onEditPoint(item)} title="Düzenle">✏️</button>
                    <button className="btn-delete" onClick={() => onDeletePoint(item.id)} title="Sil">🗑️</button>
                  </>
                )}
                {item.type === 'line' && (
                  <>
                    <button className="btn-edit" onClick={() => onEditLine(item)} title="Düzenle">✏️</button>
                    <button className="btn-delete" onClick={() => onDeleteLine(item.id)} title="Sil">🗑️</button>
                  </>
                )}
                {item.type === 'polygon' && (
                  <>
                    <button className="btn-edit" onClick={() => onEditPolygon(item)} title="Düzenle">✏️</button>
                    <button className="btn-delete" onClick={() => onDeletePolygon(item.id)} title="Sil">🗑️</button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
      {renderPagination()}
    </div>
  );
};

export default CombinedList; 