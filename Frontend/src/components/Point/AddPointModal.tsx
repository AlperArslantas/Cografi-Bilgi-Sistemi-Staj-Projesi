import React, { useState, useEffect } from 'react';
import { getGeometryTypes } from '../../api/geometryTypeApi';
import type { GeometryType } from '../../models/geometryType';
import type { CreatePointDto } from '../../models/point';
import '../../styles/AddPointModal.css';

interface AddPointModalProps {
  visible: boolean;
  onClose: () => void;
  onCancel?: () => void;
  onSubmit: (pointData: CreatePointDto) => void;
  defaultName?: string;
  coordinates?: { x: number; y: number };
}

const AddPointModal: React.FC<AddPointModalProps> = ({ 
  visible, 
  onClose, 
  onCancel, 
  onSubmit, 
  defaultName,
  coordinates 
}) => {
  const [name, setName] = useState(defaultName || '');
  const [description, setDescription] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState(1); // Varsayılan A tipi
  const [geometryTypes, setGeometryTypes] = useState<GeometryType[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setName(defaultName || '');
    setDescription('');
    setSelectedTypeId(1);
  }, [defaultName, visible]);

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

  if (!visible) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !coordinates) return;
    
    const pointData: CreatePointDto = {
      x: coordinates.x,
      y: coordinates.y,
      name: name.trim(),
      description: description.trim() || undefined,
      typeId: selectedTypeId
    };
    
    onSubmit(pointData);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h3>Nokta Bilgilerini Girin</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Nokta Adı *</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Nokta adı"
              minLength={2}
              maxLength={50}
              autoFocus
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="description">Açıklama</label>
            <textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Nokta açıklaması (opsiyonel)"
              maxLength={200}
              rows={3}
            />
          </div>

          <div className="form-group">
            <label htmlFor="type">Tip *</label>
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
          
          <div className="modal-actions">
            <button type="submit" disabled={loading}>Ekle</button>
            <button type="button" onClick={onCancel ?? onClose} style={{marginLeft: '1rem'}}>İptal</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddPointModal; 