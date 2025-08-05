import React, { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import '../../styles/Navbar.css';

interface NavbarProps {
  onAddPoint: () => void;
  onShowPoints: () => void;
  onShowPointList: () => void;
  onClearPoints: () => void;
  onAddLine: () => void;
  onShowLines: () => void;
  onShowLineList: () => void;
  onClearLines: () => void;
  onAddPolygon: () => void;
  onShowPolygons: () => void;
  onShowPolygonList: () => void;
  onClearPolygons: () => void;
  onGetAll: () => void;
  onClearAll?: () => void;
  onShowAllLists?: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ 
  onAddPoint, onShowPoints, onShowPointList, onClearPoints,
  onAddLine, onShowLines, onShowLineList, onClearLines,
  onAddPolygon, onShowPolygons, onShowPolygonList, onClearPolygons,
  onGetAll, onClearAll, onShowAllLists
}) => {
  const [pointOpen, setPointOpen] = useState(true);
  const [lineOpen, setLineOpen] = useState(false);
  const [polygonOpen, setPolygonOpen] = useState(false);

  return (
    <nav className="sidebar-navbar">
      <div className="navbar-header">
        <h2 className="navbar-title">Harita Uygulaması</h2>
        <ThemeToggle />
      </div>
      <div style={{ margin: '1rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <button className="sidebar-btn sidebar-btn-all" onClick={onGetAll} title="Tüm geometrileri getir">
          🌐 Tümünü Getir
        </button>
        <button className="sidebar-btn" onClick={onShowAllLists} title="Tüm objelerin listesi" style={{ marginTop: 4 }}>
         📑 Tüm Objelerin Listesi
       </button>
        <button className="sidebar-btn sidebar-btn-danger" onClick={onClearAll} title="Tümünü Temizle" style={{ marginTop: 4 }}>
         🗑️ Tümünü Temizle
       </button>

      </div>
      
      <div className="sidebar-title" onClick={() => setPointOpen(v => !v)} style={{ cursor: 'pointer' }}>
        Nokta İşlemleri {pointOpen ? '▲' : '▼'}
      </div>
      {pointOpen && (
        <div className="sidebar-section">
          <button className="sidebar-btn" onClick={onAddPoint} title="Ctrl+N">📍 Nokta Ekle</button>
          <button className="sidebar-btn" onClick={onShowPoints} title="Noktaları haritaya yükle">📋 Noktaları Getir</button>
          <button className="sidebar-btn" onClick={onShowPointList} title="Ctrl+1">📝 Nokta Listesi</button>
          <button className="sidebar-btn sidebar-btn-danger" onClick={onClearPoints}>🗑️ Noktaları Temizle</button>
        </div>
      )}

      <div className="sidebar-title" onClick={() => setLineOpen(v => !v)} style={{ cursor: 'pointer' }}>
        Çizgi İşlemleri {lineOpen ? '▲' : '▼'}
      </div>
      {lineOpen && (
        <div className="sidebar-section">
          <button className="sidebar-btn" onClick={onAddLine} title="Ctrl+L">🛤️ Çizgi Ekle</button>
          <button className="sidebar-btn" onClick={onShowLines} title="Çizgileri haritaya yükle">📋 Çizgileri Getir</button>
          <button className="sidebar-btn" onClick={onShowLineList} title="Ctrl+2">📝 Çizgi Listesi</button>
          <button className="sidebar-btn sidebar-btn-danger" onClick={onClearLines}>🗑️ Çizgileri Temizle</button>
        </div>
      )}

      <div className="sidebar-title" onClick={() => setPolygonOpen(v => !v)} style={{ cursor: 'pointer' }}>
        Poligon İşlemleri {polygonOpen ? '▲' : '▼'}
      </div>
      {polygonOpen && (
        <div className="sidebar-section">
          <button className="sidebar-btn" onClick={onAddPolygon} title="Ctrl+P">🟩 Poligon Ekle</button>
          <button className="sidebar-btn" onClick={onShowPolygons} title="Poligonları haritaya yükle">📋 Poligonları Getir</button>
          <button className="sidebar-btn" onClick={onShowPolygonList} title="Ctrl+3">📝 Poligon Listesi</button>
          <button className="sidebar-btn sidebar-btn-danger" onClick={onClearPolygons}>🗑️ Poligonları Temizle</button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
