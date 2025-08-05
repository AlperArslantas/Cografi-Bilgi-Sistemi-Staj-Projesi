import React from 'react';
import type { PolygonResponse } from '../../models/polygon';
import '../../styles/DetailModal.css';

interface PolygonDetailModalProps {
  visible: boolean;
  polygon: PolygonResponse | null;
  onClose: () => void;
}

const PolygonDetailModal: React.FC<PolygonDetailModalProps> = ({ visible, polygon, onClose }) => {
  if (!visible || !polygon) return null;

  const getCoordinatesFromWkt = (wkt: string) => {
    const wktMatch = wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/);
    if (wktMatch) {
      const coordsString = wktMatch[1];
      const coordPairs = coordsString.split(',').map(pair => pair.trim());
      return coordPairs.map(pair => {
        const [x, y] = pair.split(/\s+/);
        return { x: parseFloat(x), y: parseFloat(y) };
      });
    }
    return [];
  };

  const coordinates = getCoordinatesFromWkt(polygon.wkt);

  return (
    <div className="detail-modal-backdrop" onClick={onClose}>
      <div className="detail-modal-content" onClick={e => e.stopPropagation()}>
        <div className="detail-modal-header">
          <h3>🟩 Poligon Detayları</h3>
          <button className="detail-modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="detail-modal-body">
          <div className="detail-section">
            <h4>📝 Temel Bilgiler</h4>
            <div className="detail-info-grid">
              <div className="detail-info-item">
                <span className="detail-label">ID:</span>
                <span className="detail-value">{polygon.id}</span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Ad:</span>
                <span className="detail-value">{polygon.name || 'Belirtilmemiş'}</span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">İçerdiği Nokta:</span>
                <span className="detail-value">{polygon.pointCount}</span>
              </div>
              {polygon.description && (
                <div className="detail-info-item full-width">
                  <span className="detail-label">Açıklama:</span>
                  <span className="detail-value">{polygon.description}</span>
                </div>
              )}
              {polygon.category && (
                <div className="detail-info-item">
                  <span className="detail-label">Kategori:</span>
                  <span className="detail-value">{polygon.category}</span>
                </div>
              )}
              <div className="detail-info-item">
                <span className="detail-label">Alan:</span>
                <span className="detail-value">
                  {polygon.area.toLocaleString(undefined, { maximumFractionDigits: 4 })} derece²
                  <br />
                  ≈ {(polygon.area * 12364 * 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 0 })} m²
                  <br />
                  ≈ {(polygon.area * 12364).toLocaleString(undefined, { maximumFractionDigits: 2 })} km²
                </span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Çevre:</span>
                <span className="detail-value">
                  {polygon.perimeter.toLocaleString(undefined, { maximumFractionDigits: 4 })} derece
                  <br />
                  ≈ {(polygon.perimeter * 111320).toLocaleString(undefined, { maximumFractionDigits: 0 })} m
                  <br />
                  ≈ {(polygon.perimeter * 111.32).toLocaleString(undefined, { maximumFractionDigits: 2 })} km
                </span>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h4>📍 Koordinat Bilgileri</h4>
            {coordinates.length > 0 ? (
              <div className="detail-coordinates">
                <div className="detail-info-item">
                  <span className="detail-label">Köşe Sayısı:</span>
                  <span className="detail-value">{coordinates.length}</span>
                </div>
                <div className="detail-coordinates-list">
                  <span className="detail-label">Koordinatlar:</span>
                  <div className="detail-coordinates-container">
                    {coordinates.map((coord, index) => (
                      <div key={index} className="detail-coordinate-item">
                        <span className="detail-coord-number">{index + 1}</span>
                        <span className="detail-coord-text">
                          [{coord.x.toFixed(6)}, {coord.y.toFixed(6)}]
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="detail-wkt-box">
                  <span className="detail-label">WKT Formatı:</span>
                  <div className="detail-wkt-text">{polygon.wkt}</div>
                </div>
              </div>
            ) : (
              <div className="detail-error">Koordinat bilgisi alınamadı.</div>
            )}
          </div>
        </div>

        <div className="detail-modal-actions">
          <button onClick={onClose} className="detail-btn detail-btn-secondary">
            ❌ Kapat
          </button>
        </div>
      </div>
    </div>
  );
};

export default PolygonDetailModal; 