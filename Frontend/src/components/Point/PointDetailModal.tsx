import React from 'react';
import type { PointResponse } from '../../models/point';
import '../../styles/DetailModal.css';

interface PointDetailModalProps {
  visible: boolean;
  point: PointResponse | null;
  onClose: () => void;
}

const PointDetailModal: React.FC<PointDetailModalProps> = ({ visible, point, onClose }) => {
  if (!visible || !point) return null;

  const getCoordinatesFromWkt = (wkt: string) => {
    const wktMatch = wkt.match(/POINT\s*\(([^)]+)\)/);
    if (wktMatch) {
      const coordsString = wktMatch[1];
      const coords = coordsString.trim().split(/\s+/);
      if (coords.length >= 2) {
        return {
          x: parseFloat(coords[0]),
          y: parseFloat(coords[1])
        };
      }
    }
    return null;
  };

  const coordinates = getCoordinatesFromWkt(point.wkt);

  return (
    <div className="detail-modal-backdrop" onClick={onClose}>
      <div className="detail-modal-content" onClick={e => e.stopPropagation()}>
        <div className="detail-modal-header">
          <h3>📍 Nokta Detayları</h3>
          <button className="detail-modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="detail-modal-body">
          <div className="detail-section">
            <h4>📝 Temel Bilgiler</h4>
            <div className="detail-info-grid">
              <div className="detail-info-item">
                <span className="detail-label">ID:</span>
                <span className="detail-value">{point.id}</span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Ad:</span>
                <span className="detail-value">{point.name || 'Belirtilmemiş'}</span>
              </div>
              {point.description && (
                <div className="detail-info-item">
                  <span className="detail-label">Açıklama:</span>
                  <span className="detail-value">{point.description}</span>
                </div>
              )}
            </div>
          </div>

          <div className="detail-section">
            <h4>🏷️ Tip Bilgileri</h4>
            <div className="detail-info-grid">
              <div className="detail-info-item">
                <span className="detail-label">Tip Kodu:</span>
                <span className="detail-value detail-type-code" style={{ color: point.typeColor }}>
                  {point.typeCode}
                </span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Tip Adı:</span>
                <span className="detail-value">{point.typeName}</span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Tip Rengi:</span>
                <div className="detail-color-preview">
                  <span 
                    className="detail-color-box" 
                    style={{ backgroundColor: point.typeColor }}
                  ></span>
                  <span className="detail-color-value">{point.typeColor}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h4>📍 Koordinat Bilgileri</h4>
            {coordinates ? (
              <div className="detail-coordinates">
                <div className="detail-info-item">
                  <span className="detail-label">Boylam (X):</span>
                  <span className="detail-value">{coordinates.x.toFixed(6)}°</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Enlem (Y):</span>
                  <span className="detail-value">{coordinates.y.toFixed(6)}°</span>
                </div>
                <div className="detail-wkt-box">
                  <span className="detail-label">WKT Formatı:</span>
                  <div className="detail-wkt-text">{point.wkt}</div>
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
                  {new Date(point.createdAt).toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="detail-info-item">
                <span className="detail-label">Güncellenme:</span>
                <span className="detail-value">
                  {new Date(point.updatedAt).toLocaleString('tr-TR')}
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

export default PointDetailModal; 