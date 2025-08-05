import React, { useState, useEffect, useRef } from 'react';
import Swal from 'sweetalert2';
import Navbar from './components/Common/Navbar';
import MapView from './components/Common/MapView';
import type { MapViewHandle } from './components/Common/MapView';
import AddPointModal from './components/Point/AddPointModal';
import EditPointModal from './components/Point/EditPointModal';
import PointList from './components/Point/PointList';
import AddLineModal from './components/Line/AddLineModal';
import LineList from './components/Line/LineList';
import EditLineModal from './components/Line/EditLineModal';
import AddPolygonModal from './components/Polygon/AddPolygonModal';
import EditPolygonModal from './components/Polygon/EditPolygonModal';
import PolygonList from './components/Polygon/PolygonList';
import PointDetailModal from './components/Point/PointDetailModal';
import LineDetailModal from './components/Line/LineDetailModal';
import PolygonDetailModal from './components/Polygon/PolygonDetailModal';
import SearchOverlay from './components/Common/SearchOverlay';
import ToastContainer from './components/Common/ToastContainer';
import { useToast } from './hooks/useToast';
import { getPoints, addPoint, updatePoint, deletePoint, searchPoints, type PagedResponse, deletePointsBulk, getPointById } from './api/pointApi';
import type { CreatePointDto } from './models/point';
import { getLines, addLine, updateLine, deleteLine, searchLines, type PagedResponse as LinePagedResponse, deleteLinesBulk, getLineById } from './api/lineApi';
import { getPolygons, addPolygon, updatePolygon, deletePolygon, searchPolygons, type CreatePolygonDto, getPolygonById, type PagedResponse as PolygonPagedResponse, deletePolygonsBulk } from './api/polygonApi';
import { getPointsSearchAll } from './api/pointApi';
import { getLinesSearchAll } from './api/lineApi';
import { getPolygonsSearchAll } from './api/polygonApi';
import { getPointsAll } from './api/pointApi';
import { getLinesAll } from './api/lineApi';
import { getPolygonsAll } from './api/polygonApi';
import type { PointResponse } from './models/point';
import type { LineResponse, Coordinate, CreateLineDto } from './models/line';
import type { PolygonResponse } from './models/polygon';
import './styles/App.css';
import { FaSearch } from 'react-icons/fa';
import CombinedList from './components/Common/CombinedList';

type PointMode = 'none' | 'add';
type LineMode = 'none' | 'add';
type PolygonMode = 'none' | 'add';

// Dropdown menü için küçük bir bileşen
const parseWktPoint = (wkt: string) => {
  const match = wkt.match(/POINT\s*\(([^)]+)\)/);
  if (match) {
    const [x, y] = match[1].trim().split(/\s+/).map(Number);
    return [{ x, y }];
  }
  return [];
};
const parseWktLine = (wkt: string) => {
  const match = wkt.match(/LINESTRING\s*\(([^)]+)\)/);
  if (match) {
    return match[1].split(',').map(pair => {
      const [x, y] = pair.trim().split(/\s+/).map(Number);
      return { x, y };
    });
  }
  return [];
};
const parseWktPolygon = (wkt: string) => {
  const match = wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/);
  if (match) {
    return match[1].split(',').map(pair => {
      const [x, y] = pair.trim().split(/\s+/).map(Number);
      return { x, y };
    });
  }
  return [];
};
const SearchResultsDropdown: React.FC<{
  results: { points: PointResponse[]; lines: LineResponse[]; polygons: PolygonResponse[] };
  onGoto: (feature: { type: 'point' | 'line' | 'polygon'; coordinates: { x: number; y: number }[]; id: number }) => void;
  onClose: () => void;
}> = ({ results, onGoto, onClose }) => {
  // Sonuçları tek array'e çevir
  const allResults = [
    ...results.points.map((p) => ({
      id: p.id,
      type: 'point' as const,
      name: p.name,
      coordinates: parseWktPoint(p.wkt)
    })),
    ...results.lines.map((l) => ({
      id: l.id,
      type: 'line' as const,
      name: l.name,
      coordinates: parseWktLine(l.wkt)
    })),
    ...results.polygons.map((poly) => ({
      id: poly.id,
      type: 'polygon' as const,
      name: poly.name,
      coordinates: parseWktPolygon(poly.wkt)
    }))
  ];
  return (
    <div style={{
      position: 'absolute',
      top: 80,
      right: 40,
      width: 320,
      maxHeight: 320,
      background: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: 8,
      boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
      zIndex: 1200,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      padding: 0
    }}>
      <div style={{ padding: '8px 16px', borderBottom: '1px solid #e5e7eb', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        Sonuçlar
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer' }}>×</button>
      </div>
      <div style={{ overflowY: 'auto', maxHeight: 260 }}>
        {allResults.length === 0 ? (
          <div style={{ padding: 16, color: '#888' }}>Sonuç yok</div>
        ) : (
          allResults.map((item) => (
            <div key={item.type + '-' + item.id} style={{ display: 'flex', alignItems: 'center', padding: '10px 16px', borderBottom: '1px solid #f3f4f6' }}>
              <span style={{ flex: 1, fontWeight: 500 }}>{item.name || (item.type + ' ' + item.id)}</span>
              <button
                style={{ background: '#4F46E5', color: '#fff', border: 'none', borderRadius: 4, padding: '4px 10px', marginLeft: 8, cursor: 'pointer', fontSize: 14 }}
                onClick={() => onGoto(item)}
              >
                Haritada Gör
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

function App() {
  const [points, setPoints] = useState<PointResponse[]>([]);
  const [lines, setLines] = useState<LineResponse[]>([]);
  const [polygons, setPolygons] = useState<PolygonResponse[]>([]);
  const { toasts, showSuccess, showError, showInfo, removeToast } = useToast();
  const [pointModalOpen, setPointModalOpen] = useState(false);
  const [lineModalOpen, setLineModalOpen] = useState(false);
  const [polygonModalOpen, setPolygonModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editLineModalOpen, setEditLineModalOpen] = useState(false);
  const [editPolygonModalOpen, setEditPolygonModalOpen] = useState(false);
  const [pointDetailModalOpen, setPointDetailModalOpen] = useState(false);
  const [lineDetailModalOpen, setLineDetailModalOpen] = useState(false);
  const [polygonDetailModalOpen, setPolygonDetailModalOpen] = useState(false);
  const [pendingCoords, setPendingCoords] = useState<{ lon: number, lat: number } | null>(null);
  const [pendingLineCoords, setPendingLineCoords] = useState<Coordinate[]>([]);
  const [pendingPolygonCoords, setPendingPolygonCoords] = useState<Coordinate[]>([]);
  const [pointMode, setPointMode] = useState<PointMode>('none');
  const [lineMode, setLineMode] = useState<LineMode>('none');
  const [polygonMode, setPolygonMode] = useState<PolygonMode>('none');
  const [selectedPoint, setSelectedPoint] = useState<PointResponse | null>(null);
  const [selectedLine, setSelectedLine] = useState<LineResponse | null>(null);
  const [selectedPolygon, setSelectedPolygon] = useState<PolygonResponse | null>(null);
  const [showPointList, setShowPointList] = useState(false);
  const [showLineList, setShowLineList] = useState(false);
  const [showPolygonList, setShowPolygonList] = useState(false);
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    points: PointResponse[];
    lines: LineResponse[];
    polygons: PolygonResponse[];
  }>({ points: [], lines: [], polygons: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [showResultsDropdown, setShowResultsDropdown] = useState(false);
  const mapViewRef = useRef<MapViewHandle>(null);
  const [pointPage, setPointPage] = useState(1);
  const [pointPageSize] = useState(20);
  const [pointTotalPages, setPointTotalPages] = useState(1);
  const [pointTotalCount, setPointTotalCount] = useState(0);
  const [linePage, setLinePage] = useState(1);
  const [linePageSize] = useState(20);
  const [lineTotalPages, setLineTotalPages] = useState(1);
  const [lineTotalCount, setLineTotalCount] = useState(0);
  const [polygonPage, setPolygonPage] = useState(1);
  const [polygonPageSize] = useState(20);
  const [polygonTotalPages, setPolygonTotalPages] = useState(1);
  const [polygonTotalCount, setPolygonTotalCount] = useState(0);
  const [allPoints, setAllPoints] = useState<PointResponse[]>([]);
  const [allLines, setAllLines] = useState<LineResponse[]>([]);
  const [allPolygons, setAllPolygons] = useState<PolygonResponse[]>([]);
  const [showAllLists, setShowAllLists] = useState(false);
  const [pointSearchTerm, setPointSearchTerm] = useState('');
  const [isPointSearching, setIsPointSearching] = useState(false);
  const [lineSearchTerm, setLineSearchTerm] = useState('');
  const [isLineSearching, setIsLineSearching] = useState(false);
  const [polygonSearchTerm, setPolygonSearchTerm] = useState('');
  const [isPolygonSearching, setIsPolygonSearching] = useState(false);
  // Çoklu seçim için state
  const [selectedObjects, setSelectedObjects] = useState<{ type: 'point' | 'line' | 'polygon'; id: number }[]>([]);
  const [pointListRefreshKey, setPointListRefreshKey] = useState(0);
  const [lineListRefreshKey, setLineListRefreshKey] = useState(0);
  const [polygonListRefreshKey, setPolygonListRefreshKey] = useState(0);
  const [combinedListRefreshKey, setCombinedListRefreshKey] = useState(0);

  // Harita için tüm objeleri çek
  const fetchAllForMap = async () => {
    const [points, lines, polygons] = await Promise.all([
      getPointsAll(),
      getLinesAll(),
      getPolygonsAll()
    ]);
    setAllPoints(points);
    setAllLines(lines);
    setAllPolygons(polygons);
  };

  useEffect(() => {
    fetchAllForMap(); // Uygulama başında harita için tüm objeleri çek
  }, []);

  // Nokta işlemleri
  const fetchPoints = async (page = 1, searchTerm = '') => {
    if (searchTerm && searchTerm.length >= 2) {
      setIsPointSearching(true);
      const res = await searchPoints(searchTerm, page, pointPageSize);
      setPoints(res.data);
      setPointTotalPages(res.totalPages);
      setPointTotalCount(res.totalCount);
      setPointPage(res.page);
      setIsPointSearching(false);
    } else {
      const res = await getPoints(page, pointPageSize);
      setPoints(res.data);
      setPointTotalPages(res.totalPages);
      setPointTotalCount(res.totalCount);
      setPointPage(res.page);
    }
  };

  useEffect(() => {
    if (showPointList) {
      fetchPoints(pointPage, pointSearchTerm);
    }
    // eslint-disable-next-line
  }, [showPointList, pointPage, pointSearchTerm]);

  const handleShowPoints = async () => {
    await fetchPoints(1);
    setAllPoints(await getPointsAll());
    setShowAllLists(false);
    showSuccess('Noktalar başarıyla yüklendi.');
    setPointMode('none');
    setLineMode('none');
    setPolygonMode('none');
    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
  };

  const handleAddPointMode = () => {
    setPointMode('add');
    setLineMode('none');
    setPolygonMode('none');

    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
  };

  const handleShowPointList = () => {
    setShowPointList(true);
    setShowAllLists(false);
    setShowLineList(false);
    setShowPolygonList(false);
    setPointMode('none');
    setLineMode('none');
    setPolygonMode('none');
    showInfo('Nokta listesi görüntüleniyor.');
    setPointPage(1);
  };

  const handleClearPoints = () => {
    setPoints([]);
    setAllPoints([]);
    setShowAllLists(false);
    setSearchResults({ points: [], lines: [], polygons: [] });
    setShowPointList(false);
    setSearchOverlayOpen(false); // Arama overlay'ini kapat
    showSuccess('Noktalar haritadan temizlendi.');
  };

  // Çizgi işlemleri
  const fetchLines = async (page = 1, searchTerm = '') => {
    if (searchTerm && searchTerm.length >= 2) {
      setIsLineSearching(true);
      const res = await searchLines(searchTerm, page, linePageSize);
      setLines(res.data);
      setLineTotalPages(res.totalPages);
      setLineTotalCount(res.totalCount);
      setLinePage(res.page);
      setIsLineSearching(false);
    } else {
      const res = await getLines(page, linePageSize);
      setLines(res.data);
      setLineTotalPages(res.totalPages);
      setLineTotalCount(res.totalCount);
      setLinePage(res.page);
    }
  };
  useEffect(() => {
    if (showLineList) {
      fetchLines(linePage, lineSearchTerm);
    }
    // eslint-disable-next-line
  }, [showLineList, linePage, lineSearchTerm]);
  const handleShowLines = async () => {
    await fetchLines(1);
    setAllLines(await getLinesAll());
    setShowAllLists(false);
    showSuccess('Çizgiler başarıyla yüklendi.');
    setPointMode('none');
    setLineMode('none');
    setPolygonMode('none');
    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
  };

  const handleAddLineMode = () => {
    setLineMode('add');
    setPointMode('none');
    setPolygonMode('none');

    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
  };

  const handleCancelLineDraw = () => {
    setLineMode('none');
    setLineModalOpen(false);
    showInfo('Çizgi çizme iptal edildi.');
    mapViewRef.current?.clearTempFeatures();
  };

  const handleShowLineList = () => {
    setShowLineList(true);
    setShowAllLists(false);
    setShowPointList(false);
    setShowPolygonList(false);
    setPointMode('none');
    setLineMode('none');
    setPolygonMode('none');
    showInfo('Çizgi listesi görüntüleniyor.');
    setLinePage(1);
  };

  const handleClearLines = () => {
    setLines([]);
    setAllLines([]);
    setShowAllLists(false);
    setSearchResults({ points: [], lines: [], polygons: [] });
    setShowLineList(false);
    setSearchOverlayOpen(false);
    showSuccess('Çizgiler haritadan temizlendi.');
  };

  // Poligon işlemleri
  const fetchPolygons = async (page = 1, searchTerm = '') => {
    if (searchTerm && searchTerm.length >= 2) {
      setIsPolygonSearching(true);
      const res = await searchPolygons(searchTerm, page, polygonPageSize);
      setPolygons(res.data);
      setPolygonTotalPages(res.totalPages);
      setPolygonTotalCount(res.totalCount);
      setPolygonPage(res.page);
      setIsPolygonSearching(false);
    } else {
      const res = await getPolygons(page, polygonPageSize);
      setPolygons(res.data);
      setPolygonTotalPages(res.totalPages);
      setPolygonTotalCount(res.totalCount);
      setPolygonPage(res.page);
    }
  };
  useEffect(() => {
    if (showPolygonList) {
      fetchPolygons(polygonPage, polygonSearchTerm);
    }
    // eslint-disable-next-line
  }, [showPolygonList, polygonPage, polygonSearchTerm]);
  const handleShowPolygons = async () => {
    await fetchPolygons(1);
    setAllPolygons(await getPolygonsAll());
    setShowAllLists(false);
    showSuccess('Poligonlar başarıyla yüklendi.');
    setPointMode('none');
    setLineMode('none');
    setPolygonMode('none');
    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
  };

  const handleAddPolygonMode = () => {
    setPolygonMode('add');
    setPointMode('none');
    setLineMode('none');

    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
  };

  const handleCancelPointAdd = () => {
    setPointMode('none');
    setPointModalOpen(false);
    showInfo('Nokta ekleme iptal edildi.');
    console.log('clearTempFeatures çağrıldı');
    mapViewRef.current?.clearTempFeatures();
  };

  const handleCancelPolygonDraw = () => {
    setPolygonMode('none');
    setPolygonModalOpen(false);
    showInfo('Poligon çizme iptal edildi.');
    mapViewRef.current?.clearTempFeatures();
  };

  const handleShowPolygonList = () => {
    setShowPolygonList(true);
    setShowAllLists(false);
    setShowPointList(false);
    setShowLineList(false);
    setPointMode('none');
    setLineMode('none');
    setPolygonMode('none');
    showInfo('Poligon listesi görüntüleniyor.');
    setPolygonPage(1);
  };

  const handleClearPolygons = () => {
    setPolygons([]);
    setAllPolygons([]);
    setShowAllLists(false);
    setSearchResults({ points: [], lines: [], polygons: [] });
    setShowPolygonList(false);
    setSearchOverlayOpen(false);
    showSuccess('Poligonlar haritadan temizlendi.');
  };

  // Harita işlemleri
  const handleMapClick = async (lon: number, lat: number) => {
    if (pointMode === 'add') {
      setPendingCoords({ lon, lat });
      setPointModalOpen(true);
    }
  };

  const handleLineDraw = (coordinates: Coordinate[]) => {
    setPendingLineCoords(coordinates);
    setLineModalOpen(true);
  };

  const handlePolygonDraw = (coordinates: Coordinate[]) => {
    setPendingPolygonCoords(coordinates);
    setPolygonModalOpen(true);
  };

  // Nokta seçim işlemleri
  const handlePointSelect = (point: PointResponse) => {
    setSelectedPoint(point);
    showInfo(`${point.name || `Nokta ${point.id}`} seçildi.`);
  };

  const handlePointEdit = (point: PointResponse) => {
    setSelectedPoint(point);
    setEditModalOpen(true);
  };

  const handlePointDelete = async (id: number) => {
    const result = await Swal.fire({
      title: 'Nokta Silme Onayı',
      text: 'Bu noktayı silmek istediğinizden emin misiniz?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Evet, Sil!',
      cancelButtonText: 'İptal'
    });

    if (result.isConfirmed) {
      showInfo('Nokta siliniyor...');
      const deleteResult = await deletePoint(id);
      if (deleteResult) {
        showSuccess('Nokta başarıyla silindi!');
        handleShowPoints();
      } else {
        showError('Nokta silinirken hata oluştu!');
      }
    }
  };

  // Çizgi seçim işlemleri
  const handleLineSelect = (line: LineResponse) => {
    setSelectedLine(line);
    showInfo(`${line.name || `Çizgi ${line.id}`} seçildi.`);
  };

  const handleLineEdit = (line: LineResponse) => {
    setSelectedLine(line);
    setEditLineModalOpen(true);
  };

  const handleLineDelete = async (id: number) => {
    const result = await Swal.fire({
      title: 'Çizgi Silme Onayı',
      text: 'Bu çizgiyi silmek istediğinizden emin misiniz?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Evet, Sil!',
      cancelButtonText: 'İptal'
    });

    if (result.isConfirmed) {

      const deleteResult = await deleteLine(id);
      if (deleteResult) {
        showSuccess('Çizgi başarıyla silindi!');
        handleShowLines();
      } else {
        showError('Çizgi silinirken hata oluştu!');
      }
    }
  };

  // Poligon seçim işlemleri
  const handlePolygonSelect = (polygon: PolygonResponse) => {
    setSelectedPolygon(polygon);
    showInfo(`${polygon.name || `Poligon ${polygon.id}`} seçildi.`);
  };

  const handlePolygonEdit = (polygon: PolygonResponse) => {
    setSelectedPolygon(polygon);
    setEditPolygonModalOpen(true);
  };

  const handlePolygonDelete = async (id: number) => {
    const result = await Swal.fire({
      title: 'Poligon Silme Onayı',
      text: 'Bu poligonu silmek istediğinizden emin misiniz?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Evet, Sil!',
      cancelButtonText: 'İptal'
    });

    if (result.isConfirmed) {

      const deleteResult = await deletePolygon(id);
      if (deleteResult) {
        showSuccess('Poligon başarıyla silindi!');
        handleShowPolygons();
      } else {
        showError('Poligon silinirken hata oluştu!');
      }
    }
  };

  // Modal işlemleri
  const handleAddPoint = async (pointData: CreatePointDto) => {
    if (!pendingCoords) return;

    const newPoint: CreatePointDto = {
      x: pendingCoords.lon,
      y: pendingCoords.lat,
      name: pointData.name,
      description: pointData.description,
      typeId: pointData.typeId
    };

    try {
      const result = await addPoint(newPoint);
      if (result.success) {
        showSuccess('Nokta başarıyla eklendi!');

        // Backend'den güncel verileri çek ve state'i güncelle
        await fetchAllForMap();

        // Nokta listesini de güncelle
        await fetchPoints(1, pointSearchTerm);
      } else {
        const errorMessage = result.error || 'Bilinmeyen hata';

        // Hata durumunda geçici feature'ları temizle
        mapViewRef.current?.clearTempFeatures();
        // Backend'den güncel verileri çek
        await fetchAllForMap();

        // Tip bazlı özel hata mesajları
        if (pointData.typeId === 2) { // B tipi
          if (errorMessage.includes('A tipi objelerin başlangıç/bitiş noktalarıyla kesişmelidir')) {
            showError(' B Tipi Nokta Hatası!\n\nB tipi noktalar A tipi objelerin köşelerine yapışmalıdır.\n\n💡 Öneriler:\n• A tipi noktaların üzerine tıklayın\n• A tipi çizgilerin başlangıç/bitiş noktalarına tıklayın\n• Snap özelliğini kullanarak kolayca yapıştırın');
          } else {
            showError(` B Tipi Nokta Hatası!\n\n${errorMessage}\n\n💡 B tipi noktalar A tipi objelerle bağlantılı olmalıdır.`);
          }
        } else if (pointData.typeId === 3) { // C tipi
          if (errorMessage.includes('A tipi objelerle kesişmemelidir')) {
            showError(' C Tipi Nokta Hatası!\n\nC tipi noktalar A tipi objelerle kesişmemelidir.\n\n💡 Öneriler:\n• A tipi objelerden uzak bir yere yerleştirin\n• B tipi objelerin üzerine yerleştirebilirsiniz\n• Poligon içinde boş bir alan bulun');
          } else if (errorMessage.includes('B tipi objelerle kesişmeli')) {
            showError(' C Tipi Nokta Hatası!\n\nC tipi noktalar B tipi objelerle kesişmelidir.\n\n💡 Öneriler:\n• B tipi noktaların üzerine yerleştirin\n• B tipi çizgilerin üzerine yerleştirin\n• Önce B tipi objeler oluşturun');
          } else {
            showError(` C Tipi Nokta Hatası!\n\n${errorMessage}\n\n💡 C tipi noktalar izole olmalı ama B tipi objelerle bağlantılı olmalıdır.`);
          }
        } else {
          showError(` Nokta Ekleme Hatası!\n\n${errorMessage}`);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.message || 'Bilinmeyen hata';
      showError(` Nokta Ekleme Hatası!\n\n${errorMessage}`);
      // Backend'den güncel verileri çek
      await fetchAllForMap();
    }

    setPointModalOpen(false);
    setPendingCoords(null);
    setPointMode('none');
  };

  const handleAddLine = async (lineData: CreateLineDto) => {
    if (!pendingLineCoords || pendingLineCoords.length < 2) return;

    const newLine: CreateLineDto = {
      coordinates: pendingLineCoords,
      name: lineData.name,
      description: lineData.description,
      typeId: lineData.typeId
    };

    try {
      const result = await addLine(newLine);
      if (result.success) {
        showSuccess('Çizgi başarıyla eklendi!');

        // Backend'den güncel verileri çek ve state'i güncelle
        await fetchAllForMap();

        // Çizgi listesini de güncelle
        await fetchLines(1, lineSearchTerm);
      } else {
        const errorMessage = result.error || 'Bilinmeyen hata';

        // Hata durumunda geçici feature'ları temizle
        mapViewRef.current?.clearTempFeatures();
        // Backend'den güncel verileri çek
        await fetchAllForMap();

        // Tip bazlı özel hata mesajları
        if (lineData.typeId === 2) { // B tipi
          if (errorMessage.includes('A tipi objelerin başlangıç/bitiş noktalarıyla kesişmelidir')) {
            showError(' B Tipi Çizgi Hatası!\n\nB tipi çizgiler A tipi objelerin köşelerine bağlanmalıdır.\n\n💡 Öneriler:\n• Çizginin başlangıcını A tipi noktaya yapıştırın\n• Çizginin bitişini A tipi noktaya yapıştırın\n• A tipi çizgilerin başlangıç/bitiş noktalarını kullanın\n• Snap özelliğini kullanarak kolayca bağlayın');
          } else {
            showError(` B Tipi Çizgi Hatası!\n\n${errorMessage}\n\n💡 B tipi çizgiler A tipi objelerle bağlantılı olmalıdır.`);
          }
        } else if (lineData.typeId === 3) { // C tipi
          if (errorMessage.includes('A tipi objelerle kesişmemelidir')) {
            showError(' C Tipi Çizgi Hatası!\n\nC tipi çizgiler A tipi objelerle kesişmemelidir.\n\n💡 Öneriler:\n• A tipi objelerden uzak bir rota çizin\n• B tipi objelerin üzerinden geçebilirsiniz\n• Poligon içinde boş bir alan kullanın');
          } else if (errorMessage.includes('B tipi objelerle kesişmeli')) {
            showError(' C Tipi Çizgi Hatası!\n\nC tipi çizgiler B tipi objelerle kesişmelidir.\n\n💡 Öneriler:\n• B tipi noktaların üzerinden geçirin\n• B tipi çizgilerin üzerinden geçirin\n• Önce B tipi objeler oluşturun');
          } else {
            showError(`C Tipi Çizgi Hatası!\n\n${errorMessage}\n\n💡 C tipi çizgiler izole olmalı ama B tipi objelerle bağlantılı olmalıdır.`);
          }
        } else {
          showError(` Çizgi Ekleme Hatası!\n\n${errorMessage}`);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.message || 'Bilinmeyen hata';
      showError(`Çizgi Ekleme Hatası!\n\n${errorMessage}`);
    }

    setLineModalOpen(false);
    setPendingLineCoords([]);
    setLineMode('none');
  };

  const handleAddPolygon = async (name: string, description: string, category: string) => {
    if (!pendingPolygonCoords || pendingPolygonCoords.length < 3) return;

    const newPolygon: CreatePolygonDto = {
      coordinates: pendingPolygonCoords,
      name,
      description: description,
      category: category
    };
    const result = await addPolygon(newPolygon);
    if (result) {
      showSuccess('Poligon başarıyla eklendi!');
      setPolygons(prev => [result, ...prev]);
      // Backend'den güncel verileri çek
      await fetchAllForMap();
    } else {
      showError('Poligon eklenirken hata oluştu!');
    }
    setPolygonModalOpen(false);
    setPendingPolygonCoords([]);
    setPolygonMode('none');
    //geçici featureları temizle
    mapViewRef.current?.clearTempFeatures();
  };

  const handleUpdatePoint = async (id: number, name: string, x: number, y: number, description?: string, typeId: number = 1) => {
    showInfo('Nokta güncelleniyor...');
    const updateData: CreatePointDto = { x, y, name, description, typeId };

    try {
      const result = await updatePoint(id, updateData);
      if (result.success) {
        showSuccess('Nokta başarıyla güncellendi!');

        // Backend'den güncel verileri çek ve state'i güncelle
        await fetchAllForMap();

        // Nokta listesini de güncelle
        await fetchPoints(1, pointSearchTerm);
      } else {
        const errorMessage = result.error || 'Bilinmeyen hata';

        // Hata durumunda geçici feature'ları temizle
        mapViewRef.current?.clearTempFeatures();
        // Backend'den güncel verileri çek
        await fetchAllForMap();

        // Tip bazlı özel hata mesajları
        if (typeId === 2) { // B tipi
          if (errorMessage.includes('A tipi objelerin başlangıç/bitiş noktalarıyla kesişmelidir')) {
            showError(' B Tipi Nokta Güncelleme Hatası!\n\nB tipi noktalar A tipi objelerin köşelerine yapışmalıdır.\n\n💡 Öneriler:\n• A tipi noktaların üzerine taşıyın\n• A tipi çizgilerin başlangıç/bitiş noktalarına taşıyın\n• Snap özelliğini kullanarak kolayca yapıştırın');
          } else {
            showError(` B Tipi Nokta Güncelleme Hatası!\n\n${errorMessage}\n\n💡 B tipi noktalar A tipi objelerle bağlantılı olmalıdır.`);
          }
        } else if (typeId === 3) { // C tipi
          if (errorMessage.includes('A tipi objelerle kesişmemelidir')) {
            showError(' C Tipi Nokta Güncelleme Hatası!\n\nC tipi noktalar A tipi objelerle kesişmemelidir.\n\n💡 Öneriler:\n• A tipi objelerden uzak bir yere taşıyın\n• B tipi objelerin üzerine taşıyabilirsiniz\n• Poligon içinde boş bir alan bulun');
          } else if (errorMessage.includes('B tipi objelerle kesişmeli')) {
            showError('C Tipi Nokta Güncelleme Hatası!\n\nC tipi noktalar B tipi objelerle kesişmelidir.\n\n💡 Öneriler:\n• B tipi noktaların üzerine taşıyın\n• B tipi çizgilerin üzerine taşıyın\n• Önce B tipi objeler oluşturun');
          } else {
            showError(`C Tipi Nokta Güncelleme Hatası!\n\n${errorMessage}\n\n💡 C tipi noktalar izole olmalı ama B tipi objelerle bağlantılı olmalıdır.`);
          }
        } else {
          showError(` Nokta Güncelleme Hatası!\n\n${errorMessage}`);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.message || 'Bilinmeyen hata';
      showError(` Nokta Güncelleme Hatası!\n\n${errorMessage}`);
      // Backend'den güncel verileri çek
      await fetchAllForMap();
    }

    setEditModalOpen(false);
    setSelectedPoint(null);
  };

  const handleUpdateLine = async (id: number, name: string, description: string, coordinates: Coordinate[], typeId: number = 1) => {
    showInfo('Çizgi güncelleniyor...');
    const updateData: CreateLineDto = {
      coordinates,
      name,
      description: description,
      typeId
    };

    try {
      const result = await updateLine(id, updateData);
      if (result.success) {
        showSuccess('Çizgi başarıyla güncellendi!');

        // Backend'den güncel verileri çek ve state'i güncelle
        await fetchAllForMap();

        // Çizgi listesini de güncelle
        await fetchLines(1, lineSearchTerm);
      } else {
        const errorMessage = result.error || 'Bilinmeyen hata';
        // Hata durumunda geçici feature'ları temizle
        mapViewRef.current?.clearTempFeatures();
        // Backend'den güncel verileri çek
        await fetchAllForMap();
        // Tip bazlı özel hata mesajları
        if (typeId === 2) { // B tipi
          if (errorMessage.includes('A tipi objelerin başlangıç/bitiş noktalarıyla kesişmelidir')) {
            showError(' B Tipi Çizgi Güncelleme Hatası!\n\nB tipi çizgiler A tipi objelerin köşelerine bağlanmalıdır.\n\n💡 Öneriler:\n• Çizginin başlangıcını A tipi noktaya yapıştırın\n• Çizginin bitişini A tipi noktaya yapıştırın\n• A tipi çizgilerin başlangıç/bitiş noktalarını kullanın\n• Snap özelliğini kullanarak kolayca bağlayın');
          } else {
            showError(` B Tipi Çizgi Güncelleme Hatası!\n\n${errorMessage}\n\n💡 B tipi çizgiler A tipi objelerle bağlantılı olmalıdır.`);
          }
        } else if (typeId === 3) { // C tipi
          if (errorMessage.includes('A tipi objelerle kesişmemelidir')) {
            showError(' C Tipi Çizgi Güncelleme Hatası!\n\nC tipi çizgiler A tipi objelerle kesişmemelidir.\n\n💡 Öneriler:\n• A tipi objelerden uzak bir rota çizin\n• B tipi objelerin üzerinden geçebilirsiniz\n• Poligon içinde boş bir alan kullanın');
          } else if (errorMessage.includes('B tipi objelerle kesişmeli')) {
            showError(' C Tipi Çizgi Güncelleme Hatası!\n\nC tipi çizgiler B tipi objelerle kesişmelidir.\n\n💡 Öneriler:\n• B tipi noktaların üzerinden geçirin\n• B tipi çizgilerin üzerinden geçirin\n• Önce B tipi objeler oluşturun');
          } else {
            showError(`C Tipi Çizgi Güncelleme Hatası!\n\n${errorMessage}\n\n💡 C tipi çizgiler izole olmalı ama B tipi objelerle bağlantılı olmalıdır.`);
          }
        } else {
          showError(` Çizgi Güncelleme Hatası!\n\n${errorMessage}`);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.message || 'Bilinmeyen hata';
      showError(` Çizgi Güncelleme Hatası!\n\n${errorMessage}`);
      // Backend'den güncel verileri çek
      await fetchAllForMap();
    }

    setEditLineModalOpen(false);
    setSelectedLine(null);
  };

  const handleUpdatePolygon = async (id: number, name: string, description: string, category: string, coordinates: Coordinate[]) => {
    showInfo('Poligon güncelleniyor...');
    const updateData: CreatePolygonDto = {
      coordinates,
      name,
      description: description,
      category: category
    };
    const result = await updatePolygon(id, updateData);
    if (result) {
      showSuccess('Poligon başarıyla güncellendi!');
      setPolygons(prev => prev.map(p =>
        p.id === id ? result : p
      ));
      setAllPolygons(prev => prev.map(p => p.id === id ? result : p));
    } else {
      showError('Poligon güncellenirken hata oluştu!');
    }
    setEditPolygonModalOpen(false);
    setSelectedPolygon(null);
  };

  const handleModalClose = () => {
    setPointModalOpen(false);
    setLineModalOpen(false);
    setPolygonModalOpen(false);
    setPendingCoords(null);
    setPendingLineCoords([]);
    setPendingPolygonCoords([]);
    setPointMode('none');
    setLineMode('none');
    setPolygonMode('none');
  };

  const handleEditModalClose = () => {
    setEditModalOpen(false);
    setSelectedPoint(null);
  };

  const handleEditLineModalClose = () => {
    setEditLineModalOpen(false);
    setSelectedLine(null);
  };

  const handleEditPolygonModalClose = () => {
    setEditPolygonModalOpen(false);
    setSelectedPolygon(null);
  };

  // Detay modal handler'ları
  const handlePointDetail = (point: PointResponse) => {
    setSelectedPoint(point);
    setPointDetailModalOpen(true);
  };

  const handleLineDetail = (line: LineResponse) => {
    setSelectedLine(line);
    setLineDetailModalOpen(true);
  };

  const handlePolygonDetail = (polygon: PolygonResponse) => {
    setSelectedPolygon(polygon);
    setPolygonDetailModalOpen(true);
  };

  const handlePointDetailModalClose = () => {
    setPointDetailModalOpen(false);
    setSelectedPoint(null);
  };

  const handleLineDetailModalClose = () => {
    setLineDetailModalOpen(false);
    setSelectedLine(null);
  };

  const handlePolygonDetailModalClose = () => {
    setPolygonDetailModalOpen(false);
    setSelectedPolygon(null);
  };

  // Arama fonksiyonları
  const handleSearch = async (searchTerm: string, searchTypes: string[]) => {
    setIsSearching(true);
    try {
      const results = {
        points: [] as PointResponse[],
        lines: [] as LineResponse[],
        polygons: [] as PolygonResponse[]
      };
      // Harita için tüm sonuçlar
      if (searchTypes.includes('points')) {
        results.points = await getPointsSearchAll(searchTerm);
      }
      if (searchTypes.includes('lines')) {
        results.lines = await getLinesSearchAll(searchTerm);
      }
      if (searchTypes.includes('polygons')) {
        results.polygons = await getPolygonsSearchAll(searchTerm);
      }
      setSearchResults(results);
      // Liste için sadece ilk sayfa (paged) çekilecek, istersen burada ayrı bir state ile yönetebilirsin
      // Eğer liste araması da yapılacaksa burada ayrıca searchPoints, searchLines, searchPolygons ile paged veri çekebilirsin
      const totalResults = results.points.length + results.lines.length + results.polygons.length;
      if (totalResults > 0) {
        showSuccess(`${totalResults} sonuç bulundu.`);
      } else {
        showInfo('Arama sonucu bulunamadı.');
      }
    } catch (error) {
      showError('Arama sırasında bir hata oluştu.');
      console.error('Arama hatası:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleClearSearch = (showInfoParam?: boolean) => {
    setSearchResults({ points: [], lines: [], polygons: [] });
    if (showInfoParam) showInfo('Arama temizlendi.');
  };

  // Tümünü temizle fonksiyonu
  const handleClearAll = () => {
    setPoints([]);
    setLines([]);
    setPolygons([]);
    setAllPoints([]);
    setAllLines([]);
    setAllPolygons([]);
    setShowAllLists(false);
    setSearchResults({ points: [], lines: [], polygons: [] });
    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
    setSearchOverlayOpen(false);
    showSuccess('Tüm noktalar, çizgiler ve poligonlar haritadan temizlendi.');
  };

  // Tümünü Getir butonunda da harita için tüm objeleri güncelle
  const handleGetAll = async () => {
    const [allPointsPaged, allLinesPaged, allPolygonsPaged] = await Promise.all([
      getPoints(),
      getLines(),
      getPolygons()
    ]);
    setPoints(allPointsPaged.data);
    setLines(allLinesPaged.data);
    setPolygons(allPolygonsPaged.data);
    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
    setShowAllLists(false);
    showSuccess('Tüm geometriler başarıyla yüklendi.');
    // Harita için de güncelle
    fetchAllForMap();
  };

  // Sonuç sayısına tıklanınca dropdown aç/kapat
  const handleResultsCountClick = () => {
    setShowResultsDropdown((v) => !v);
  };
  // Dropdown kapat
  const handleDropdownClose = () => setShowResultsDropdown(false);
  // Haritada göster fonksiyonu
  const handleGotoFeature = (feature: { type: 'point' | 'line' | 'polygon'; coordinates: { x: number; y: number }[]; id: number }) => {
    mapViewRef.current?.goToFeature(feature);
    setShowResultsDropdown(false);
  };

  // Çoklu seçim başlatma (ör. shift+click veya checkbox ile)
  const handleSelectObject = (type: 'point' | 'line' | 'polygon', id: number, multi = false) => {
    setSelectedObjects(prev => {
      if (multi) {
        // Zaten seçiliyse çıkar, değilse ekle
        const exists = prev.some(obj => obj.type === type && obj.id === id);
        if (exists) {
          return prev.filter(obj => !(obj.type === type && obj.id === id));
        } else {
          return [...prev, { type, id }];
        }
      } else {
        // Tekli seçim
        return [{ type, id }];
      }
    });
  };

  // Çoklu seçimi temizle
  const clearSelectedObjects = () => setSelectedObjects([]);

  // Toplu silme fonksiyonu
  const onBulkDelete = async () => {
    if (selectedObjects.length === 0) return;
    const Swal = (await import('sweetalert2')).default;
    const result = await Swal.fire({
      title: 'Toplu Silme Onayı',
      text: `${selectedObjects.length} obje silinecek. Emin misiniz?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Evet, Sil!',
      cancelButtonText: 'İptal'
    });
    if (!result.isConfirmed) return;
    showInfo('Seçili objeler siliniyor...');
    // Türlere göre grupla
    const pointIds = selectedObjects.filter(o => o.type === 'point').map(o => o.id);
    const lineIds = selectedObjects.filter(o => o.type === 'line').map(o => o.id);
    const polygonIds = selectedObjects.filter(o => o.type === 'polygon').map(o => o.id);
    let success = true;
    if (pointIds.length > 0) {
      const res = await deletePointsBulk(pointIds);
      if (!res) success = false;
      setPoints(prev => prev.filter(p => !pointIds.includes(p.id)));
      setAllPoints(prev => prev.filter(p => !pointIds.includes(p.id)));
    }
    if (lineIds.length > 0) {
      const res = await deleteLinesBulk(lineIds);
      if (!res) success = false;
      setLines(prev => prev.filter(l => !lineIds.includes(l.id)));
      setAllLines(prev => prev.filter(l => !lineIds.includes(l.id)));
    }
    if (polygonIds.length > 0) {
      const res = await deletePolygonsBulk(polygonIds);
      if (!res) success = false;
      setPolygons(prev => prev.filter(p => !polygonIds.includes(p.id)));
      setAllPolygons(prev => prev.filter(p => !polygonIds.includes(p.id)));
    }
    clearSelectedObjects();
    if (success) {
      showSuccess('Seçili objeler başarıyla silindi!');
      setPointListRefreshKey(prev => prev + 1);
      setLineListRefreshKey(prev => prev + 1);
      setPolygonListRefreshKey(prev => prev + 1);
      setCombinedListRefreshKey(prev => prev + 1);
    } else {
      showError('Bazı objeler silinirken hata oluştu!');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Arama kutusu focus'ta ise kısayolları devre dışı bırak
      if (isSearchFocused) {
        return;
      }

      // Ctrl tuşu ile birlikte basılan tuşlar için
      if (e.ctrlKey && !e.shiftKey && !e.altKey) {
        if (e.key === 's') {
          e.preventDefault();
          // Haritayı kaydet fonksiyonu (ileride eklenebilir)
          // handleSaveMap();
        }
        if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          handleAddPointMode();
        }
        if (e.key === 'l' || e.key === 'L') {
          e.preventDefault();
          handleAddLineMode();
        }
        if (e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handleAddPolygonMode();
        }
        if (e.key === '1') {
          e.preventDefault();
          handleShowPointList();
        }
        if (e.key === '2') {
          e.preventDefault();
          handleShowLineList();
        }
        if (e.key === '3') {
          e.preventDefault();
          handleShowPolygonList();
        }
        if (e.key === '4') {
          e.preventDefault();
          handleShowAllLists();
        }
      }

      // Escape tuşu her zaman çalışsın
      if (e.key === 'Escape') {
        setPointMode('none');
        setLineMode('none');
        setPolygonMode('none');
      }

      // F1 veya ? tuşu her zaman çalışsın
      if ((e.key === '?' || e.key === 'F1') && !shortcutModalOpen) {
        setShortcutModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcutModalOpen, isSearchFocused]);

  // Hepsinin Listesi butonu
  const handleShowAllLists = () => {
    setShowAllLists(true);
    showInfo('Tüm objelerin listesi görüntüleniyor.');
    setShowPointList(false);
    setShowLineList(false);
    setShowPolygonList(false);
    setPointMode('none');
    setLineMode('none');
    setPolygonMode('none');
  };

  return (
    <div className="app" style={{ display: 'flex', minHeight: '100vh' }}>
      <Navbar
        onAddPoint={handleAddPointMode}
        onShowPoints={handleShowPoints}
        onShowPointList={handleShowPointList}
        onClearPoints={handleClearPoints}
        onAddLine={handleAddLineMode}
        onShowLines={handleShowLines}
        onShowLineList={handleShowLineList}
        onClearLines={handleClearLines}
        onAddPolygon={handleAddPolygonMode}
        onShowPolygons={handleShowPolygons}
        onShowPolygonList={handleShowPolygonList}
        onClearPolygons={handleClearPolygons}
        onGetAll={handleGetAll}
        onClearAll={handleClearAll}
        onShowAllLists={handleShowAllLists}
      />
      <main className="app-main">
        <h1 className="app-title" style={{ marginBottom: '1rem' }}>
          <span className="flag-icon" role="img" aria-label="Türkiye Bayrağı">🇹🇷</span> Türkiye Haritası
        </h1>
        <p className="app-subtitle" style={{ marginBottom: '2rem' }}>Coğrafi Veri Yönetimi Sistemi</p>

        {showAllLists ? (
          <CombinedList
            onEditPoint={handlePointEdit}
            onDeletePoint={handlePointDelete}
            onDetailPoint={handlePointDetail}
            onEditLine={handleLineEdit}
            onDeleteLine={handleLineDelete}
            onDetailLine={handleLineDetail}
            onEditPolygon={handlePolygonEdit}
            onDeletePolygon={handlePolygonDelete}
            onDetailPolygon={handlePolygonDetail}
            selectedObjects={selectedObjects}
            handleSelectObject={handleSelectObject}
            onBulkDelete={onBulkDelete}
            clearSelectedObjects={clearSelectedObjects}
            refreshKey={combinedListRefreshKey}
          />
        ) : showPointList ? (
          <PointList
            points={points}
            onEdit={handlePointEdit}
            onDelete={handlePointDelete}
            onDetail={handlePointDetail}
            page={pointPage}
            pageSize={pointPageSize}
            totalPages={pointTotalPages}
            totalCount={pointTotalCount}
            onPageChange={setPointPage}
            onSearch={setPointSearchTerm}
            searchTerm={pointSearchTerm}
            isSearching={isPointSearching}
            selectedObjects={selectedObjects}
            handleSelectObject={handleSelectObject}
            onBulkDelete={onBulkDelete}
            clearSelectedObjects={clearSelectedObjects}
            refreshKey={pointListRefreshKey}
          />
        ) : showLineList ? (
          <LineList
            lines={lines}
            onEdit={handleLineEdit}
            onDelete={handleLineDelete}
            onDetail={handleLineDetail}
            page={linePage}
            pageSize={linePageSize}
            totalPages={lineTotalPages}
            totalCount={lineTotalCount}
            onPageChange={setLinePage}
            onSearch={setLineSearchTerm}
            searchTerm={lineSearchTerm}
            isSearching={isLineSearching}
            selectedObjects={selectedObjects}
            handleSelectObject={handleSelectObject}
            onBulkDelete={onBulkDelete}
            clearSelectedObjects={clearSelectedObjects}
            refreshKey={lineListRefreshKey}
          />
        ) : showPolygonList ? (
          <PolygonList
            polygons={polygons}
            onEdit={handlePolygonEdit}
            onDelete={handlePolygonDelete}
            onDetail={handlePolygonDetail}
            page={polygonPage}
            pageSize={polygonPageSize}
            totalPages={polygonTotalPages}
            totalCount={polygonTotalCount}
            onPageChange={setPolygonPage}
            onSearch={setPolygonSearchTerm}
            searchTerm={polygonSearchTerm}
            isSearching={isPolygonSearching}
            selectedObjects={selectedObjects}
            handleSelectObject={handleSelectObject}
            onBulkDelete={onBulkDelete}
            clearSelectedObjects={clearSelectedObjects}
            refreshKey={polygonListRefreshKey}
          />
        ) : (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {/* Sağ üstte arama butonu */}
            <button
              className="floating-search-btn"
              title="Arama (Ctrl+F)"
              onClick={() => setSearchOverlayOpen(true)}
              style={{
                position: 'fixed',
                top: 24,
                right: 24,
                zIndex: 1100,
                background: '#4F46E5',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: 56,
                height: 56,
                boxShadow: '0 4px 16px rgba(79,70,229,0.15)',
                display: searchOverlayOpen ? 'none' : 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 24,
                cursor: 'pointer',
                transition: 'background 0.2s, transform 0.2s',
              }}
            >
              <FaSearch />
            </button>
            {/* Arama overlay'i ve sonuçlar dropdown'u aynı kapsayıcıda */}
            <div style={{ position: 'relative', width: 400, maxWidth: '90vw', margin: '0 auto', zIndex: 1200 }}>
              <SearchOverlay
                onSearch={handleSearch}
                onClear={handleClearSearch}
                isSearching={isSearching}
                resultCount={searchResults.points.length + searchResults.lines.length + searchResults.polygons.length}
                onFocusChange={setIsSearchFocused}
                visible={searchOverlayOpen}
                onClose={() => setSearchOverlayOpen(false)}
                onResultsCountClick={handleResultsCountClick}
                showResultsDropdown={showResultsDropdown}
                results={searchResults}
                onGotoFeature={handleGotoFeature}
                onDropdownClose={handleDropdownClose}
              />
            </div>
            <MapView
              ref={mapViewRef}
              addMode={pointMode === 'add'}
              lineMode={lineMode === 'add'}
              addPolygonMode={polygonMode === 'add'}
              points={isSearching ? [] : ((searchResults.points.length > 0 || searchResults.lines.length > 0 || searchResults.polygons.length > 0) ? searchResults.points : allPoints)}
              lines={isSearching ? [] : ((searchResults.points.length > 0 || searchResults.lines.length > 0 || searchResults.polygons.length > 0) ? searchResults.lines : allLines)}
              polygons={isSearching ? [] : ((searchResults.points.length > 0 || searchResults.lines.length > 0 || searchResults.polygons.length > 0) ? searchResults.polygons : allPolygons)}
              onMapClick={handleMapClick}
              onLineDraw={handleLineDraw}
              onPolygonDraw={handlePolygonDraw}
              onPointSelect={handlePointSelect}
              onPointEdit={handlePointEdit}
              onPointDelete={handlePointDelete}
              onLineSelect={handleLineSelect}
              onLineEdit={handleLineEdit}
              onLineDelete={handleLineDelete}
              onPolygonSelect={handlePolygonSelect}
              onPolygonEdit={handlePolygonEdit}
              onPolygonDelete={handlePolygonDelete}
              onPointDetail={handlePointDetail}
              onLineDetail={handleLineDetail}
              onPolygonDetail={handlePolygonDetail}
              onCancelPointAdd={handleCancelPointAdd}
              onCancelLineDraw={handleCancelLineDraw}
              onCancelPolygonDraw={handleCancelPolygonDraw}
              onMoveConfirm={async (type, id, coordinates) => {
                if (type === 'point') {
                  const point = allPoints.find(p => p.id === id);
                  if (!point) return;
                  const { name, description, typeId } = point;
                  const { x, y } = coordinates[0];

                  try {
                    const result = await updatePoint(id, { x, y, name, description, typeId });
                    if (result.success) {
                      showSuccess('Nokta başarıyla taşındı!');

                      // Backend'den güncel verileri çek ve state'i güncelle
                      await fetchAllForMap();
                    } else {
                      const errorMessage = result.error || 'Bilinmeyen hata';

                      // Hata durumunda geçici feature'ları temizle
                      mapViewRef.current?.clearTempFeatures();

                      // Backend'den güncel veriyi çek ve state'i güncelle
                      const updatedPoint = await getPointById(id);
                      if (updatedPoint) {
                        setAllPoints(prev => prev.map(p => p.id === id ? updatedPoint : p));
                      }

                      // Tip bazlı özel hata mesajları
                      if (typeId === 2) { // B tipi
                        if (errorMessage.includes('A tipi objelerin başlangıç/bitiş noktalarıyla kesişmelidir')) {
                          showError('❌ B Tipi Nokta Taşıma Hatası!\n\nB tipi noktalar A tipi objelerin köşelerine yapışmalıdır.\n\n💡 Öneriler:\n• A tipi noktaların üzerine taşıyın\n• A tipi çizgilerin başlangıç/bitiş noktalarına taşıyın\n• Snap özelliğini kullanarak kolayca yapıştırın');
                        } else {
                          showError(`❌ B Tipi Nokta Taşıma Hatası!\n\n${errorMessage}\n\n💡 B tipi noktalar A tipi objelerle bağlantılı olmalıdır.`);
                        }
                      } else if (typeId === 3) { // C tipi
                        if (errorMessage.includes('A tipi objelerle kesişmemelidir')) {
                          showError('❌ C Tipi Nokta Taşıma Hatası!\n\nC tipi noktalar A tipi objelerle kesişmemelidir.\n\n💡 Öneriler:\n• A tipi objelerden uzak bir yere taşıyın\n• B tipi objelerin üzerine taşıyabilirsiniz\n• Poligon içinde boş bir alan bulun');
                        } else if (errorMessage.includes('B tipi objelerle kesişmeli')) {
                          showError('❌ C Tipi Nokta Taşıma Hatası!\n\nC tipi noktalar B tipi objelerle kesişmelidir.\n\n💡 Öneriler:\n• B tipi noktaların üzerine taşıyın\n• B tipi çizgilerin üzerine taşıyın\n• Önce B tipi objeler oluşturun');
                        } else {
                          showError(`❌ C Tipi Nokta Taşıma Hatası!\n\n${errorMessage}\n\n💡 C tipi noktalar izole olmalı ama B tipi objelerle bağlantılı olmalıdır.`);
                        }
                      } else {
                        showError(`❌ Nokta Taşıma Hatası!\n\n${errorMessage}`);
                      }
                    }
                  } catch (error: any) {
                    const errorMessage = error?.message || 'Bilinmeyen hata';

                    // Hata durumunda geçici feature'ları temizle
                    mapViewRef.current?.clearTempFeatures();

                    // Backend'den güncel veriyi çek ve state'i güncelle
                    const updatedPoint = await getPointById(id);
                    if (updatedPoint) {
                      setAllPoints(prev => prev.map(p => p.id === id ? updatedPoint : p));
                    }

                    showError(`❌ Nokta Taşıma Hatası!\n\n${errorMessage}`);
                  }
                } else if (type === 'line') {
                  const line = allLines.find(l => l.id === id);
                  if (!line) return;
                  const { name, description, typeId } = line;

                  try {
                    const result = await updateLine(id, { coordinates, name, description, typeId });
                    if (result.success) {
                      showSuccess('Çizgi başarıyla taşındı!');

                      // Backend'den güncel verileri çek ve state'i güncelle
                      await fetchAllForMap();
                    } else {
                      const errorMessage = result.error || 'Bilinmeyen hata';

                      // Hata durumunda geçici feature'ları temizle
                      mapViewRef.current?.clearTempFeatures();

                      // Backend'den güncel veriyi çek ve state'i güncelle
                      const updatedLine = await getLineById(id);
                      if (updatedLine) {
                        setAllLines(prev => prev.map(l => l.id === id ? updatedLine : l));
                      }

                      // Tip bazlı özel hata mesajları
                      if (typeId === 2) { // B tipi
                        if (errorMessage.includes('A tipi objelerin başlangıç/bitiş noktalarıyla kesişmelidir')) {
                          showError('❌ B Tipi Çizgi Taşıma Hatası!\n\nB tipi çizgiler A tipi objelerin köşelerine bağlanmalıdır.\n\n💡 Öneriler:\n• Çizginin başlangıcını A tipi noktaya yapıştırın\n• Çizginin bitişini A tipi noktaya yapıştırın\n• A tipi çizgilerin başlangıç/bitiş noktalarını kullanın\n• Snap özelliğini kullanarak kolayca bağlayın');
                        } else {
                          showError(`❌ B Tipi Çizgi Taşıma Hatası!\n\n${errorMessage}\n\n💡 B tipi çizgiler A tipi objelerle bağlantılı olmalıdır.`);
                        }
                      } else if (typeId === 3) { // C tipi
                        if (errorMessage.includes('A tipi objelerle kesişmemelidir')) {
                          showError('❌ C Tipi Çizgi Taşıma Hatası!\n\nC tipi çizgiler A tipi objelerle kesişmemelidir.\n\n💡 Öneriler:\n• A tipi objelerden uzak bir rota çizin\n• B tipi objelerin üzerinden geçebilirsiniz\n• Poligon içinde boş bir alan kullanın');
                        } else if (errorMessage.includes('B tipi objelerle kesişmeli')) {
                          showError('❌ C Tipi Çizgi Taşıma Hatası!\n\nC tipi çizgiler B tipi objelerle kesişmelidir.\n\n💡 Öneriler:\n• B tipi noktaların üzerinden geçirin\n• B tipi çizgilerin üzerinden geçirin\n• Önce B tipi objeler oluşturun');
                        } else {
                          showError(`❌ C Tipi Çizgi Taşıma Hatası!\n\n${errorMessage}\n\n💡 C tipi çizgiler izole olmalı ama B tipi objelerle bağlantılı olmalıdır.`);
                        }
                      } else {
                        showError(`❌ Çizgi Taşıma Hatası!\n\n${errorMessage}`);
                      }
                    }
                  } catch (error: any) {
                    const errorMessage = error?.message || 'Bilinmeyen hata';

                    // Hata durumunda geçici feature'ları temizle
                    mapViewRef.current?.clearTempFeatures();

                    // Backend'den güncel veriyi çek ve state'i güncelle
                    const updatedLine = await getLineById(id);
                    if (updatedLine) {
                      setAllLines(prev => prev.map(l => l.id === id ? updatedLine : l));
                    }

                    showError(`❌ Çizgi Taşıma Hatası!\n\n${errorMessage}`);
                  }
                } else if (type === 'polygon') {
                  const polygon = allPolygons.find(p => p.id === id);
                  if (!polygon) return;
                  const { name, description, category } = polygon;
                  const result = await updatePolygon(id, { coordinates, name, description, category });
                  if (result) {
                    // Güncel poligon verisini çek
                    const updated = await getPolygonById(id);
                    if (updated) {
                      setAllPolygons(prev => prev.map(p => p.id === id ? updated : p));
                    } else {
                      setAllPolygons(prev => prev.map(p => p.id === id ? { ...p, wkt: `POLYGON((${coordinates.map(c => `${c.x} ${c.y}`).join(', ')}))` } : p));
                    }
                    showSuccess('Poligon başarıyla taşındı!');
                  } else {
                    showError('Poligon taşınırken hata oluştu!');
                  }
                }
              }}
              onMoveCancel={() => showInfo('Taşıma işlemi iptal edildi.')}
              selectedObjects={selectedObjects}
              handleSelectObject={handleSelectObject}
              onBulkDelete={onBulkDelete}
              clearSelectedObjects={clearSelectedObjects}
              showError={showError}
              showInfo={showInfo}
            />
          </div>
        )}

        {/* Nokta ekleme modalı */}
        <AddPointModal
          visible={pointModalOpen}
          onClose={handleModalClose}
          onCancel={handleCancelPointAdd}
          onSubmit={handleAddPoint}
          defaultName={pendingCoords ? `Nokta (${pendingCoords.lon.toFixed(4)}, ${pendingCoords.lat.toFixed(4)})` : ''}
          coordinates={pendingCoords ? { x: pendingCoords.lon, y: pendingCoords.lat } : undefined}
        />

        {/* Çizgi ekleme modalı */}
        <AddLineModal
          visible={lineModalOpen}
          coordinates={pendingLineCoords}
          onClose={handleModalClose}
          onCancel={handleCancelLineDraw}
          onSubmit={handleAddLine}
        />

        {/* Poligon ekleme modalı */}
        <AddPolygonModal
          visible={polygonModalOpen}
          coordinates={pendingPolygonCoords}
          onClose={handleModalClose}
          onCancel={handleCancelPolygonDraw}
          onSubmit={handleAddPolygon}
        />

        {/* Nokta düzenleme modalı */}
        <EditPointModal
          visible={editModalOpen}
          point={selectedPoint}
          onClose={handleEditModalClose}
          onSubmit={handleUpdatePoint}
        />

        {/* Çizgi düzenleme modalı */}
        <EditLineModal
          visible={editLineModalOpen}
          line={selectedLine}
          onClose={handleEditLineModalClose}
          onSubmit={handleUpdateLine}
        />

        {/* Poligon düzenleme modalı */}
        <EditPolygonModal
          visible={editPolygonModalOpen}
          polygon={selectedPolygon}
          onClose={handleEditPolygonModalClose}
          onSubmit={handleUpdatePolygon}
        />

        {/* Detay modalları */}
        <PointDetailModal
          visible={pointDetailModalOpen}
          point={selectedPoint}
          onClose={handlePointDetailModalClose}
        />

        <LineDetailModal
          visible={lineDetailModalOpen}
          line={selectedLine}
          onClose={handleLineDetailModalClose}
        />

        <PolygonDetailModal
          visible={polygonDetailModalOpen}
          polygon={selectedPolygon}
          onClose={handlePolygonDetailModalClose}
        />

        {/* Toast Container */}
        <ToastContainer
          toasts={toasts}
          onRemoveToast={removeToast}
        />
      </main>
      {/* Kısayol Yardım Butonu */}
      <button
        className="shortcut-help-btn"
        title="Klavye Kısayolları (F1 veya ? ile açılır)"
        onClick={() => setShortcutModalOpen(true)}
      >
        ?
      </button>
      {/* Kısayol Modalı */}
      {shortcutModalOpen && (
        <div className="shortcut-modal-backdrop" onClick={() => setShortcutModalOpen(false)}>
          <div className="shortcut-modal" onClick={e => e.stopPropagation()}>
            <h2>Klavye Kısayolları</h2>
            <ul className="shortcut-list">
              <li><b>Ctrl+N</b> : Nokta ekle</li>
              <li><b>Ctrl+L</b> : Çizgi ekle</li>
              <li><b>Ctrl+P</b> : Poligon ekle</li>
              <li><b>Ctrl+1</b> : Nokta listesi</li>
              <li><b>Ctrl+2</b> : Çizgi listesi</li>
              <li><b>Ctrl+3</b> : Poligon listesi</li>
              <li><b>Ctrl+4</b> : Tüm objelerin listesi</li>
              <li><b>Shift+Click</b> : Haritada çoklu seçim</li>
              <li><b>ESC</b> : Mod iptal</li>
              <li><b>Ctrl+S</b> : (Haritayı kaydet - ileride)</li>
              <li><b>?</b> veya <b>F1</b> : Bu pencereyi aç</li>
            </ul>
            <button className="shortcut-modal-close" onClick={() => setShortcutModalOpen(false)}>Kapat</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
