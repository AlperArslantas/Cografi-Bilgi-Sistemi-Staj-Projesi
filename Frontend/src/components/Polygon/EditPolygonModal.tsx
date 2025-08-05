import React, { useState, useEffect } from 'react';
import type { PolygonResponse } from '../../models/polygon';
import '../../styles/EditPolygonModal.css';

interface EditPolygonModalProps {
  visible: boolean;
  polygon: PolygonResponse | null;
  onClose: () => void;
  onSubmit: (id: number, name: string, description: string, category: string, coordinates: { x: number; y: number }[]) => void;
}

const EditPolygonModal: React.FC<EditPolygonModalProps> = ({ visible, polygon, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [coordinates, setCoordinates] = useState<{ x: number; y: number }[]>([]);

  useEffect(() => {
    if (polygon) {
      setName(polygon.name || '');
      setDescription(polygon.description || '');
      setCategory(polygon.category || '');
      setCoordinates(getCoordinatesFromWkt(polygon.wkt));
    }
  }, [polygon]);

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

  const handleCoordChange = (idx: number, key: 'x' | 'y', value: string) => {
    setCoordinates(prev => prev.map((c, i) => i === idx ? { ...c, [key]: parseFloat(value) } : c));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (polygon) {
      onSubmit(polygon.id, name, description, category, coordinates);
    }
  };

  if (!visible || !polygon) return null;

  const coordsString = coordinates.map(c => `${c.x.toFixed(6)}, ${c.y.toFixed(6)}`).join(' | ');

  return (
    <div className="edit-polygon-modal-backdrop" onClick={onClose}>
      <div className="edit-polygon-modal-content" onClick={e => e.stopPropagation()}>
        <div className="edit-polygon-modal-header">
          <h3>🟩 Poligon Düzenle</h3>
          <button className="edit-polygon-modal-close" onClick={onClose}>×</button>
        </div>
        <div className="edit-polygon-coords-info-box">
          <span className="edit-polygon-coords-info-title">📍 Mevcut Koordinatlar</span>
          <div className="edit-polygon-coords-info-list">{coordsString}</div>
        </div>
        <form onSubmit={handleSubmit} className="edit-polygon-modal-form">
          <div className="edit-polygon-form-group">
            <label htmlFor="name">📝 Poligon Adı</label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Poligon adını girin"
              required
            />
          </div>
          <div className="edit-polygon-form-group">
            <label htmlFor="description">📄 Açıklama</label>
            <textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Poligon hakkında açıklama..."
              rows={3}
            />
          </div>
          <div className="edit-polygon-form-group">
            <label htmlFor="category">🏷️ Kategori</label>
            <input
              type="text"
              id="category"
              value={category}
              onChange={e => setCategory(e.target.value)}
              placeholder="Kategori girin"
              required
            />
          </div>
          <div className="edit-polygon-form-group">
            <label>📍 Koordinatlar ({coordinates.length} nokta)</label>
            <div className="edit-polygon-coordinates-list">
              {coordinates.map((coord, idx) => (
                <div key={idx} className="edit-polygon-coordinate-item">
                  <span className="edit-polygon-coord-number">{idx + 1}</span>
                  <span className="edit-polygon-coord-text">
                    <input
                      type="number"
                      value={coord.x}
                      step="any"
                      onChange={e => handleCoordChange(idx, 'x', e.target.value)}
                      className="edit-polygon-coord-input"
                      style={{ width: 140, marginRight: 8 }}
                    />
                    ,
                    <input
                      type="number"
                      value={coord.y}
                      step="any"
                      onChange={e => handleCoordChange(idx, 'y', e.target.value)}
                      className="edit-polygon-coord-input"
                      style={{ width: 140, marginLeft: 8 }}
                    />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="edit-polygon-modal-actions">
            <button type="button" onClick={onClose} className="edit-polygon-btn edit-polygon-btn-secondary">
              ❌ İptal
            </button>
            <button type="submit" className="edit-polygon-btn edit-polygon-btn-primary">
              ✅ Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPolygonModal; 