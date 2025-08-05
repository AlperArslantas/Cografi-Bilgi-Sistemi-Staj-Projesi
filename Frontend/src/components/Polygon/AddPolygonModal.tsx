import React, { useState, useEffect } from 'react';
import '../../styles/AddPolygonModal.css';

interface AddPolygonModalProps {
  visible: boolean;
  coordinates: { x: number; y: number }[];
  onClose: () => void;
  onCancel?: () => void;
  onSubmit: (name: string, description: string, category: string) => void;
  defaultName?: string;
  defaultDescription?: string;
  defaultCategory?: string;
}

const AddPolygonModal: React.FC<AddPolygonModalProps> = ({ visible, coordinates, onClose, onCancel, onSubmit, defaultName, defaultDescription, defaultCategory }) => {
  const [name, setName] = useState(defaultName || '');
  const [description, setDescription] = useState(defaultDescription || '');
  const [category, setCategory] = useState(defaultCategory || '');

  useEffect(() => {
    setName(defaultName || '');
    setDescription(defaultDescription || '');
    setCategory(defaultCategory || '');
  }, [defaultName, defaultDescription, defaultCategory, visible]);

  if (!visible) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || category.trim().length < 2) return;
    onSubmit(name.trim(), description.trim(), category.trim());
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h3>Poligon Bilgilerini Girin</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Poligon Adı *</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Poligon adı"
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
              placeholder="Poligon açıklaması (opsiyonel)"
              maxLength={200}
              rows={3}
            />
          </div>
          <div className="form-group">
            <label htmlFor="category">Kategori *</label>
            <input
              id="category"
              type="text"
              value={category}
              onChange={e => setCategory(e.target.value)}
              placeholder="Kategori"
              minLength={2}
              maxLength={50}
              required
            />
          </div>
          <div className="modal-actions">
            <button type="submit">Ekle</button>
            <button type="button" onClick={onCancel ?? onClose} style={{marginLeft: '1rem'}}>İptal</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddPolygonModal; 