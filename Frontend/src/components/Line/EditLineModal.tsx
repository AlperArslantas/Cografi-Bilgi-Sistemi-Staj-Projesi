import React, { useState, useEffect } from 'react';
import { getGeometryTypes } from '../../api/geometryTypeApi';
import type { GeometryType } from '../../models/geometryType';
import type { LineResponse, Coordinate } from '../../models/line';
import '../../styles/EditLineModal.css';

interface EditLineModalProps {
  visible: boolean;
  line: LineResponse | null;
  onClose: () => void;
  onSubmit: (id: number, name: string, description: string, coordinates: Coordinate[], typeId: number) => void;
}

const EditLineModal: React.FC<EditLineModalProps> = ({ visible, line, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coordinates, setCoordinates] = useState<Coordinate[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState(1);
  const [geometryTypes, setGeometryTypes] = useState<GeometryType[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (line) {
      setName(line.name || '');
      setDescription(line.description || '');
      setSelectedTypeId(line.typeId || 1);
      setCoordinates(getCoordinatesFromWkt(line.wkt));
    }
  }, [line]);

  useEffect(() => {
    if (visible) {
      loadGeometryTypes();
    }
  }, [visible]);

  const loadGeometryTypes = async () => {
    try {
      setLoading(true);
      const types = await getGeometryTypes();
      setGeometryTypes(types);
    } catch (error) {
      console.error('Geometri tipleri yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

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

  const handleCoordChange = (idx: number, key: 'x' | 'y', value: string) => {
    setCoordinates(prev => prev.map((c, i) => i === idx ? { ...c, [key]: parseFloat(value) } : c));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (line) {
      onSubmit(line.id, name, description, coordinates, selectedTypeId);
    }
  };

  if (!visible || !line) return null;

  // Mevcut koordinatlar stringi
  const coordsString = coordinates.map(c => `${c.x.toFixed(6)}, ${c.y.toFixed(6)}`).join(' | ');

  return (
    <div className="edit-line-modal-backdrop" onClick={onClose}>
      <div className="edit-line-modal-content" onClick={e => e.stopPropagation()}>
        <div className="edit-line-modal-header">
          <h3>🛤️ Çizgi Düzenle</h3>
          <button className="edit-line-modal-close" onClick={onClose}>×</button>
        </div>
        <div className="edit-line-coords-info-box">
          <span className="edit-line-coords-info-title">📍 Mevcut Koordinatlar</span>
          <div className="edit-line-coords-info-list">{coordsString}</div>
        </div>
        <form onSubmit={handleSubmit} className="edit-line-modal-form">
          <div className="edit-line-form-group">
            <label htmlFor="name">📝 Çizgi Adı</label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Çizgi adını girin"
              required
            />
          </div>
          <div className="edit-line-form-group">
            <label htmlFor="description">📄 Açıklama</label>
            <textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Çizgi hakkında açıklama..."
              rows={3}
            />
          </div>

          <div className="edit-line-form-group">
            <label htmlFor="type">🏷️ Tip</label>
            <select
              id="type"
              value={selectedTypeId}
              onChange={e => setSelectedTypeId(Number(e.target.value))}
              required
              disabled={loading}
            >
              {loading ? (
                <option>Yükleniyor...</option>
              ) : (
                geometryTypes.map(type => (
                  <option key={type.id} value={type.id}>
                    {type.code} - {type.name}
                  </option>
                ))
              )}
            </select>
            {geometryTypes.length > 0 && (
              <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
                {geometryTypes.find(t => t.id === selectedTypeId)?.description}
              </small>
            )}
          </div>

          <div className="edit-line-form-group">
            <label>📍 Koordinatlar ({coordinates.length} nokta)</label>
            <div className="edit-line-coordinates-list">
              {coordinates.map((coord, idx) => (
                <div key={idx} className="edit-line-coordinate-item">
                  <span className="edit-line-coord-number">{idx + 1}</span>
                  <span className="edit-line-coord-text">
                    <input
                      type="number"
                      value={coord.x}
                      step="any"
                      onChange={e => handleCoordChange(idx, 'x', e.target.value)}
                      className="edit-line-coord-input"
                      style={{ width: 140, marginRight: 8 }}
                    />
                    ,
                    <input
                      type="number"
                      value={coord.y}
                      step="any"
                      onChange={e => handleCoordChange(idx, 'y', e.target.value)}
                      className="edit-line-coord-input"
                      style={{ width: 140, marginLeft: 8 }}
                    />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="edit-line-modal-actions">
            <button type="button" onClick={onClose} className="edit-line-btn edit-line-btn-secondary">
              ❌ İptal
            </button>
            <button type="submit" className="edit-line-btn edit-line-btn-primary" disabled={loading}>
              ✅ Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditLineModal; 