import React from 'react';
import type { LineResponse } from '../../models/line';
import '../../styles/DetailModal.css';

interface LineDetailModalProps {
  visible: boolean;
  line: LineResponse | null;
  onClose: () => void;
}

const LineDetailModal: React.FC<LineDetailModalProps> = ({ visible, line, onClose }) => {
  if (!visible || !line) return null;

  const getCoordinatesFromWkt = (wkt: string) => {
    const wktMatch = wkt.match(/LINESTRING\s*\(([^)]+)\)/);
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

  const coordinates = getCoordinatesFromWkt(line.wkt);

  return (
    <div className="detail-modal-backdrop" onClick={onClose}>
      <div className="detail-modal-content" onClick={e => e.stopPropagation()}>
        <div className="detail-modal-header">
          <h3>📏 Çizgi Detayları</h3>
          <button className="detail-modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="detail-modal-body">
          <div className="detail-section">
            <h4>📝 Temel Bilgiler</h4>
            <div className="detail-info-grid">
              <div className="detail-info-item">
                <span className="detail-label">ID:</span>
                <span className="detail-value">{line.id}</span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Ad:</span>
                <span className="detail-value">{line.name || 'Belirtilmemiş'}</span>
              </div>
              {line.description && (
                <div className="detail-info-item full-width">
                  <span className="detail-label">Açıklama:</span>
                  <span className="detail-value">{line.description}</span>
                </div>
              )}
            </div>
          </div>

          <div className="detail-section">
            <h4>🏷️ Tip Bilgileri</h4>
            <div className="detail-info-grid">
              <div className="detail-info-item">
                <span className="detail-label">Tip Kodu:</span>
                <span className="detail-value detail-type-code" style={{ color: line.typeColor }}>
                  {line.typeCode}
                </span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Tip Adı:</span>
                <span className="detail-value">{line.typeName}</span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Tip Rengi:</span>
                <div className="detail-color-preview">
                  <span 
                    className="detail-color-box" 
                    style={{ backgroundColor: line.typeColor }}
                  ></span>
                  <span className="detail-color-value">{line.typeColor}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h4>📍 Koordinat Bilgileri</h4>
            {coordinates.length > 0 ? (
              <div className="detail-coordinates">
                <div className="detail-info-item">
                  <span className="detail-label">Nokta Sayısı:</span>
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
                  <div className="detail-wkt-text">{line.wkt}</div>
                </div>
              </div>
            ) : (
              <div className="detail-error">Koordinat bilgisi alınamadı.</div>
            )}
          </div>

          <div className="detail-section">
            <h4>⏰ Zaman Bilgileri</h4>
            <div className="detail-info-grid">
              <div className="detail-info-item">
                <span className="detail-label">Oluşturulma:</span>
                <span className="detail-value">
                  {new Date(line.createdAt).toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Güncellenme:</span>
                <span className="detail-value">
                  {new Date(line.updatedAt).toLocaleString('tr-TR')}
                </span>
              </div>
            </div>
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

export default LineDetailModal; 