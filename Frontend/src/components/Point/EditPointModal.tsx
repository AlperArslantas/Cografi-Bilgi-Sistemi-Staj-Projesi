import React, { useState, useEffect } from 'react';
import { getGeometryTypes } from '../../api/geometryTypeApi';
import type { GeometryType } from '../../models/geometryType';
import type { PointResponse } from '../../models/point';
import '../../styles/EditPointModal.css';

interface EditPointModalProps {
  visible: boolean;
  point: PointResponse | null;
  onClose: () => void;
  onSubmit: (id: number, name: string, x: number, y: number, description?: string, typeId: number) => void;
}

const EditPointModal: React.FC<EditPointModalProps> = ({ visible, point, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [description, setDescription] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState(1);
  const [geometryTypes, setGeometryTypes] = useState<GeometryType[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (point) {
      setName(point.name || '');
      setDescription(point.description || '');
      setSelectedTypeId(point.typeId || 1);
      // WKT'den koordinatları çıkar
      const wktMatch = point.wkt.match(/POINT\s*\(([^)]+)\)/);
      if (wktMatch) {
        const coords = wktMatch[1].trim().split(/\s+/);
        if (coords.length >= 2) {
          setX(parseFloat(coords[0]));
          setY(parseFloat(coords[1]));
        }
      }
    }
  }, [point]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (point) {
      onSubmit(point.id, name, x, y, description.trim() || undefined, selectedTypeId);
    }
  };

  if (!visible || !point) return null;

  return (
    <div className="edit-modal-backdrop" onClick={onClose}>
      <div className="edit-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="edit-modal-header">
          <h3>
            📍 Nokta Düzenle
          </h3>
          <button className="edit-modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="edit-coordinates-info">
          <h4>📍 Mevcut Koordinatlar</h4>
          <p>Boylam: {x.toFixed(6)} | Enlem: {y.toFixed(6)}</p>
        </div>

        <form onSubmit={handleSubmit} className="edit-modal-form">
          <div className="edit-form-group">
            <label htmlFor="name">
              📝 Nokta Adı
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nokta adını girin"
              required
            />
          </div>
          
          <div className="edit-form-group">
            <label htmlFor="description">
              📄 Açıklama
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nokta açıklaması (opsiyonel)"
              maxLength={200}
              rows={3}
            />
          </div>

          <div className="edit-form-group">
            <label htmlFor="type">
              🏷️ Tip
            </label>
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
          
          <div className="edit-form-group">
            <label htmlFor="x">
              🌐 Boylam (X)
            </label>
            <input
              type="number"
              id="x"
              value={x}
              onChange={(e) => setX(parseFloat(e.target.value))}
              step="any"
              required
              placeholder="Boylam değeri"
            />
          </div>
          
          <div className="edit-form-group">
            <label htmlFor="y">
              🌍 Enlem (Y)
            </label>
            <input
              type="number"
              id="y"
              value={y}
              onChange={(e) => setY(parseFloat(e.target.value))}
              step="any"
              required
              placeholder="Enlem değeri"
            />
          </div>
          
          <div className="edit-modal-actions">
            <button type="button" onClick={onClose} className="edit-btn edit-btn-secondary">
              ❌ İptal
            </button>
            <button type="submit" className="edit-btn edit-btn-primary" disabled={loading}>
              ✅ Güncelle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPointModal; 