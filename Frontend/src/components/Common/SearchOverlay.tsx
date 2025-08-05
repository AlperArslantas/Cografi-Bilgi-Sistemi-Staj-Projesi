import React, { useState } from 'react';
import '../../styles/SearchOverlay.css';
import { useDebounce } from 'use-debounce';

export interface SearchResult {
  type: 'point' | 'line' | 'polygon';
  id: number;
  name: string;
  description?: string;
  category?: string;
  coordinates: { x: number; y: number }[];
}

interface SearchOverlayProps {
  onSearch: (searchTerm: string, searchTypes: string[]) => void;
  onClear: (showInfo?: boolean) => void;
  isSearching?: boolean;
  resultCount?: number;
  onFocusChange?: (isFocused: boolean) => void;
  visible?: boolean;
  onClose?: () => void;
  onResultsCountClick?: () => void;
  // Yeni eklenenler:
  showResultsDropdown?: boolean;
  results?: { points: any[]; lines: any[]; polygons: any[] };
  onGotoFeature?: (feature: { type: 'point' | 'line' | 'polygon'; coordinates: { x: number; y: number }[]; id: number }) => void;
  onDropdownClose?: () => void;
}

// WKT parse fonksiyonları
const parseWktPoint = (wkt: string) => {
  const match = wkt && wkt.match(/POINT\s*\(([^)]+)\)/);
  if (match) {
    const [x, y] = match[1].trim().split(/\s+/).map(Number);
    return [{ x, y }];
  }
  return [];
};
const parseWktLine = (wkt: string) => {
  const match = wkt && wkt.match(/LINESTRING\s*\(([^)]+)\)/);
  if (match) {
    return match[1].split(',').map(pair => {
      const [x, y] = pair.trim().split(/\s+/).map(Number);
      return { x, y };
    });
  }
  return [];
};
const parseWktPolygon = (wkt: string) => {
  const match = wkt && wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/);
  if (match) {
    return match[1].split(',').map(pair => {
      const [x, y] = pair.trim().split(/\s+/).map(Number);
      return { x, y };
    });
  }
  return [];
};

const SearchOverlay: React.FC<SearchOverlayProps> = ({ onSearch, onClear, isSearching = false, resultCount = 0, onFocusChange, visible = true, onClose, onResultsCountClick, showResultsDropdown, results, onGotoFeature, onDropdownClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [searchTypes, setSearchTypes] = useState({
    points: true,
    lines: true,
    polygons: true
  });

  // Debounced arama tetikleyici
  React.useEffect(() => {
    if (debouncedSearchTerm.length === 0) {
      onClear(false); // Otomatik temizlikte showInfo gösterme
      return;
    }
    if (debouncedSearchTerm.length < 2) {
      onClear(false); // Otomatik temizlikte showInfo gösterme
      return;
    }
    const types = [];
    if (searchTypes.points) types.push('points');
    if (searchTypes.lines) types.push('lines');
    if (searchTypes.polygons) types.push('polygons');
    if (types.length === 0) return;
    onSearch(debouncedSearchTerm, types);
    // eslint-disable-next-line
  }, [debouncedSearchTerm, searchTypes]);

  if (!visible) return null;

  const handleSearch = () => {
    if (!searchTerm.trim()) {
      onClear();
      return;
    }
    const types = [];
    if (searchTypes.points) types.push('points');
    if (searchTypes.lines) types.push('lines');
    if (searchTypes.polygons) types.push('polygons');
    if (types.length === 0) return;
    onSearch(searchTerm.trim(), types);
  };

  const handleClear = () => {
    setSearchTerm('');
    onClear(true); // X butonunda showInfo göster
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const toggleSearchType = (type: keyof typeof searchTypes) => {
    setSearchTypes(prev => ({
      ...prev,
      [type]: !prev[type]
    }));
  };

  return (
    <div className="search-overlay">
      <div className="search-container" style={{ position: 'relative' }}>
        {/* Arama input ve filtreler */}
        <div className="search-input-group">
          <input
            type="text"
            placeholder="Arama yapın... (nokta, çizgi, poligon adı veya açıklaması)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={handleKeyPress}
            onFocus={() => onFocusChange?.(true)}
            onBlur={() => onFocusChange?.(false)}
            className="search-input"
          />
          <button onClick={handleSearch} className="search-button" disabled={isSearching}>
            {isSearching ? <span className="search-loading-spinner">⏳</span> : '🔍'}
          </button>
          <button onClick={handleClear} className="clear-button">
            ✕
          </button>
          {onClose && (
            <button className="search-close-btn" onClick={onClose} title="Kapat">×</button>
          )}
        </div>
        <div className="search-filters">
          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={searchTypes.points}
              onChange={() => toggleSearchType('points')}
            />
            <span>Noktalar</span>
          </label>
          
          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={searchTypes.lines}
              onChange={() => toggleSearchType('lines')}
            />
            <span>Çizgiler</span>
          </label>
          
          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={searchTypes.polygons}
              onChange={() => toggleSearchType('polygons')}
            />
            <span>Poligonlar</span>
          </label>
          
          {resultCount > 0 && (
            <button
              type="button"
              className="search-results-count"
              style={{ cursor: 'pointer', background: 'none', border: 'none', color: '#4F46E5', fontWeight: 600, fontSize: 15, padding: 0, marginLeft: 16 }}
              onClick={onResultsCountClick}
              tabIndex={0}
            >
              {resultCount} sonuç bulundu
            </button>
          )}
        </div>
        {/* Dropdown burada */}
        {showResultsDropdown && results && (results.points.length + results.lines.length + results.polygons.length > 0) && (
          <div
            style={{
              position: 'absolute',
              top: '115%',
              left: 0,
              width: '100%',
              zIndex: 1300,
              background: 'var(--dropdown-bg, #fff)',
              border: '1.5px solid #4F46E5',
              borderRadius: 12,
              boxShadow: '0 8px 32px rgba(79,70,229,0.10)',
              maxHeight: 320,
              overflow: 'hidden',
              marginTop: 4,
              padding: 0
            }}
          >
            <div style={{ padding: '10px 18px', borderBottom: '1px solid #e5e7eb', fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(79,70,229,0.07)' }}>
              Sonuçlar
              <button onClick={onDropdownClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#4F46E5', fontWeight: 700, borderRadius: 6, padding: '0 8px', transition: 'background 0.2s' }} title="Kapat" onMouseOver={e => (e.currentTarget.style.background='#ede9fe')} onMouseOut={e => (e.currentTarget.style.background='none')}>×</button>
            </div>
            <div
              style={{
                overflowY: 'auto',
                maxHeight: 260,
                scrollbarWidth: 'thin',
                scrollbarColor: '#4F46E5 #ede9fe',
                background: 'var(--dropdown-bg, #fff)'
              }}
              className="dropdown-scrollable"
            >
              {(() => {
                const allResults = [
                  ...results.points.map((p: any) => ({
                    id: p.id,
                    type: 'point' as const,
                    name: p.name,
                    coordinates: parseWktPoint(p.wkt)
                  })),
                  ...results.lines.map((l: any) => ({
                    id: l.id,
                    type: 'line' as const,
                    name: l.name,
                    coordinates: parseWktLine(l.wkt)
                  })),
                  ...results.polygons.map((poly: any) => ({
                    id: poly.id,
                    type: 'polygon' as const,
                    name: poly.name,
                    coordinates: parseWktPolygon(poly.wkt)
                  }))
                ];
                return allResults.length === 0 ? (
                  <div style={{ padding: 16, color: '#888' }}>Sonuç yok</div>
                ) : (
                  allResults.map((item) => (
                    <div
                      key={item.type + '-' + item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '12px 18px',
                        borderBottom: '1px solid #f3f4f6',
                        background: 'none',
                        transition: 'background 0.18s',
                        cursor: 'pointer'
                      }}
                      onMouseOver={e => (e.currentTarget.style.background='#ede9fe')}
                      onMouseOut={e => (e.currentTarget.style.background='none')}
                    >
                      <span style={{ flex: 1, fontWeight: 500, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 10 }}>
                        {item.name || (item.type + ' ' + item.id)}
                        <span style={{
                          fontSize: 12,
                          fontWeight: 600,
                          borderRadius: 8,
                          padding: '2px 10px',
                          marginLeft: 8,
                          background: item.type === 'point' ? '#f1f5f9' : item.type === 'line' ? '#ede9fe' : '#fef9c3',
                          color: item.type === 'point' ? '#2563eb' : item.type === 'line' ? '#7c3aed' : '#ca8a04',
                          border: '1px solid ' + (item.type === 'point' ? '#2563eb22' : item.type === 'line' ? '#7c3aed22' : '#ca8a0422'),
                          textTransform: 'uppercase',
                          letterSpacing: 0.5
                        }}>
                          {item.type === 'point' ? 'Nokta' : item.type === 'line' ? 'Çizgi' : 'Poligon'}
                        </span>
                      </span>
                      <button
                        style={{
                          background: '#4F46E5',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 6,
                          padding: '5px 14px',
                          marginLeft: 8,
                          cursor: 'pointer',
                          fontSize: 15,
                          fontWeight: 600,
                          boxShadow: '0 2px 8px rgba(79,70,229,0.08)',
                          transition: 'background 0.18s, transform 0.18s'
                        }}
                        onMouseOver={e => (e.currentTarget.style.background='#4338ca')}
                        onMouseOut={e => (e.currentTarget.style.background='#4F46E5')}
                        onClick={() => onGotoFeature && onGotoFeature(item)}
                      >
                        Haritada Gör
                      </button>
                    </div>
                  ))
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchOverlay; 