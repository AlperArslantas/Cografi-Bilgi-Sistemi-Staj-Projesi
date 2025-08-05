import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import 'ol/ol.css';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import { fromLonLat, toLonLat } from 'ol/proj';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import LineString from 'ol/geom/LineString';
import Polygon from 'ol/geom/Polygon';
import { Style, Stroke, Fill, Circle } from 'ol/style';
import Draw from 'ol/interaction/Draw';
import Select from 'ol/interaction/Select';
import Translate from 'ol/interaction/Translate';
import Modify from 'ol/interaction/Modify';
import Collection from 'ol/Collection';
import Snap from 'ol/interaction/Snap';
import type { PointResponse } from '../../models/point';
import type { LineResponse, Coordinate } from '../../models/line';
import type { PolygonResponse } from '../../models/polygon';
import '../../styles/MapView.css';

export interface MapViewHandle {
  clearTempFeatures: () => void;
  goToFeature: (feature: { type: 'point' | 'line' | 'polygon'; coordinates: { x: number; y: number }[]; id: number }) => void;
}

export interface MapViewProps {
  addMode: boolean;
  lineMode: boolean;
  addPolygonMode: boolean;
  points: PointResponse[];
  lines: LineResponse[];
  polygons: PolygonResponse[];
  onMapClick: (lon: number, lat: number) => void;
  onPointSelect?: (point: PointResponse) => void;
  onPointEdit?: (point: PointResponse) => void;
  onPointDelete?: (id: number) => void;
  onLineDraw?: (coordinates: Coordinate[]) => void;
  onLineSelect?: (line: LineResponse) => void;
  onLineEdit?: (line: LineResponse) => void;
  onLineDelete?: (id: number) => void;
  onPolygonDraw?: (coordinates: Coordinate[]) => void;
  onPolygonSelect?: (polygon: PolygonResponse) => void;
  onPolygonEdit?: (polygon: PolygonResponse) => void;
  onPolygonDelete?: (id: number) => void;
  onPointDetail?: (point: PointResponse) => void;
  onLineDetail?: (line: LineResponse) => void;
  onPolygonDetail?: (polygon: PolygonResponse) => void;
  onCancelPointAdd?: () => void;
  onCancelLineDraw?: () => void;
  onCancelPolygonDraw?: () => void;
  // Yeni: Taşıma onay callback'i
  onMoveConfirm?: (type: 'point' | 'line' | 'polygon', id: number, coordinates: { x: number; y: number }[]) => void;
  onMoveCancel?: () => void;
  selectedObjects: { type: 'point' | 'line' | 'polygon'; id: number }[];
  handleSelectObject: (type: 'point' | 'line' | 'polygon', id: number, multi?: boolean) => void;
  onBulkDelete: () => void; // Çoklu silme için prop
  clearSelectedObjects: () => void;
  // Toast callback'leri
  showError?: (message: string) => void;
  showInfo?: (message: string) => void;
}

const MapView = forwardRef<MapViewHandle, MapViewProps>(({ 
  addMode, 
  lineMode,
  addPolygonMode,
  points, 
  lines,
  polygons,
  onMapClick, 
  onPointSelect,
  onPointEdit,
  onPointDelete,
  onLineDraw,
  onLineSelect,
  onLineEdit,
  onLineDelete,
  onPolygonDraw,
  onPolygonSelect,
  onPolygonEdit,
  onPolygonDelete,
  onPointDetail,
  onLineDetail,
  onPolygonDetail,
  onCancelPointAdd,
  onCancelLineDraw,
  onCancelPolygonDraw,
  onMoveConfirm,
  onMoveCancel,
  selectedObjects,
  handleSelectObject,
  onBulkDelete,
  clearSelectedObjects,
  showError,
  showInfo
}, ref) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapObj = useRef<Map | null>(null);
  const vectorLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const snapLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const drawInteractionRef = useRef<Draw | null>(null);
  const selectInteractionRef = useRef<Select | null>(null);
  const snapInteractionRef = useRef<Snap | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [selectedPoint, setSelectedPoint] = useState<PointResponse | null>(null);
  const [selectedLine, setSelectedLine] = useState<LineResponse | null>(null);
  const [selectedPolygon, setSelectedPolygon] = useState<PolygonResponse | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const [popupType, setPopupType] = useState<'point' | 'line' | 'polygon'>('point');
  // Highlight için state
  const [highlightedFeatureId, setHighlightedFeatureId] = useState<{ id: number; type: 'point' | 'line' | 'polygon' } | null>(null);
  // Yeni: Taşıma state'i
  const [moveMode, setMoveMode] = useState<null | { type: 'point' | 'line' | 'polygon', id: number, mode?: 'translate' | 'modify' }>(null);
  const translateInteractionRef = useRef<Translate | null>(null);
  const [moveFeature, setMoveFeature] = useState<Feature | null>(null);
  const [originalGeometry, setOriginalGeometry] = useState<any>(null);

  // Snap özelliği için state'ler
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [snapRadius, setSnapRadius] = useState(15); // piksel cinsinden snap yarıçapı
  
  // Tip renkleri paneli için state
  const [showTypeColors, setShowTypeColors] = useState(false);

  // Poligon kontrol fonksiyonları
  const isPointInAnyPolygon = (lon: number, lat: number): boolean => {
    if (polygons.length === 0) return false;
    
    const point = new Point(fromLonLat([lon, lat]));
    
    return polygons.some(polygon => {
      const wktMatch = polygon.wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/);
      if (!wktMatch) return false;
      
      const coordsString = wktMatch[1];
      const coordPairs = coordsString.split(',').map(pair => pair.trim());
      const coordinates = coordPairs.map(pair => {
        const [x, y] = pair.split(/\s+/);
        return fromLonLat([parseFloat(x), parseFloat(y)]);
      });
      
      const polygonGeometry = new Polygon([coordinates]);
      return polygonGeometry.intersectsCoordinate(point.getCoordinates());
    });
  };

  const isLineInAnyPolygon = (coordinates: Coordinate[]): boolean => {
    if (polygons.length === 0) return false;
    
    const lineCoords = coordinates.map(coord => fromLonLat([coord.x, coord.y]));
    const lineGeometry = new LineString(lineCoords);
    
    return polygons.some(polygon => {
      const wktMatch = polygon.wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/);
      if (!wktMatch) return false;
      
      const coordsString = wktMatch[1];
      const coordPairs = coordsString.split(',').map(pair => pair.trim());
      const polygonCoords = coordPairs.map(pair => {
        const [x, y] = pair.split(/\s+/);
        return fromLonLat([parseFloat(x), parseFloat(y)]);
      });
      
      const polygonGeometry = new Polygon([polygonCoords]);
      // Çizginin tüm noktalarının poligon içinde olup olmadığını kontrol et
      return lineCoords.every(coord => 
        polygonGeometry.intersectsCoordinate(coord)
      );
    });
  };

  const getContainingPolygon = (lon: number, lat: number): PolygonResponse | null => {
    if (polygons.length === 0) return null;
    
    const point = new Point(fromLonLat([lon, lat]));
    
    for (const polygon of polygons) {
      const wktMatch = polygon.wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/);
      if (!wktMatch) continue;
      
      const coordsString = wktMatch[1];
      const coordPairs = coordsString.split(',').map(pair => pair.trim());
      const coordinates = coordPairs.map(pair => {
        const [x, y] = pair.split(/\s+/);
        return fromLonLat([parseFloat(x), parseFloat(y)]);
      });
      
      const polygonGeometry = new Polygon([coordinates]);
      if (polygonGeometry.intersectsCoordinate(point.getCoordinates())) {
        return polygon;
      }
    }
    
    return null;
  };



  // WKT Point parse et
  const parseWktPoint = (wkt: string): { x: number; y: number } | null => {
    const match = wkt.match(/POINT\s*\(([^)]+)\)/);
    if (match) {
      const coords = match[1].trim().split(/\s+/);
      if (coords.length >= 2) {
        return {
          x: parseFloat(coords[0]),
          y: parseFloat(coords[1])
        };
      }
    }
    return null;
  };

  // WKT LineString parse et
  const parseWktLineString = (wkt: string): { x: number; y: number }[] => {
    const match = wkt.match(/LINESTRING\s*\(([^)]+)\)/);
    if (match) {
      const coordPairs = match[1].split(',').map(pair => pair.trim());
      return coordPairs.map(pair => {
        const [x, y] = pair.split(/\s+/);
        return { x: parseFloat(x), y: parseFloat(y) };
      });
    }
    return [];
  };



  // Snap interaction'ını yönet
  const setupSnapInteraction = () => {
    if (!mapObj.current || !snapLayerRef.current) return;
    
    // Mevcut snap interaction'ını kaldır
    if (snapInteractionRef.current) {
      mapObj.current.removeInteraction(snapInteractionRef.current);
      snapInteractionRef.current = null;
    }
    
    // Sadece çizim modlarında snap'i aktif et
    if (!snapEnabled || (!addMode && !lineMode)) return;
    
    // Snap layer'ında feature var mı kontrol et
    const snapSource = snapLayerRef.current.getSource()!;
    if (snapSource.getFeatures().length === 0) return;
    
    // Snap interaction'ını ekle
    const snapInteraction = new Snap({
      source: snapSource,
      pixelTolerance: snapRadius,
      edge: true,
      vertex: true
    });
    
    mapObj.current.addInteraction(snapInteraction);
    snapInteractionRef.current = snapInteraction;
  };

  // Snap layer'ını güncelle
  const updateSnapLayer = () => {
    if (!snapLayerRef.current) return;
    
    const snapSource = snapLayerRef.current.getSource()!;
    snapSource.clear();
    
    if (!snapEnabled) return;
    
    // A tipi noktaları snap layer'ına ekle
    points.filter(p => p.typeCode === 'A').forEach(point => {
      const coords = parseWktPoint(point.wkt);
      if (coords) {
        const feature = new Feature({
          geometry: new Point(fromLonLat([coords.x, coords.y]))
        });
        snapSource.addFeature(feature);
      }
    });
    
    // A tipi çizgileri snap layer'ına ekle
    lines.filter(l => l.typeCode === 'A').forEach(line => {
      const coords = parseWktLineString(line.wkt);
      if (coords.length >= 2) {
        const lineCoords = coords.map(coord => fromLonLat([coord.x, coord.y]));
        const feature = new Feature({
          geometry: new LineString(lineCoords)
        });
        snapSource.addFeature(feature);
      }
    });
    
    // B tipi noktaları snap layer'ına ekle
    points.filter(p => p.typeCode === 'B').forEach(point => {
      const coords = parseWktPoint(point.wkt);
      if (coords) {
        const feature = new Feature({
          geometry: new Point(fromLonLat([coords.x, coords.y]))
        });
        snapSource.addFeature(feature);
      }
    });
    
    // B tipi çizgileri snap layer'ına ekle
    lines.filter(l => l.typeCode === 'B').forEach(line => {
      const coords = parseWktLineString(line.wkt);
      if (coords.length >= 2) {
        const lineCoords = coords.map(coord => fromLonLat([coord.x, coord.y]));
        const feature = new Feature({
          geometry: new LineString(lineCoords)
        });
        snapSource.addFeature(feature);
      }
    });
  };



  // Highlight'ı kısa süreliğine göster
  useEffect(() => {
    if (!highlightedFeatureId) return;
    const timeout = setTimeout(() => setHighlightedFeatureId(null), 2000);
    return () => clearTimeout(timeout);
  }, [highlightedFeatureId]);

  useEffect(() => {
    if (!mapRef.current) return;
    if (!mapObj.current) {
      const vectorSource = new VectorSource();
      const vectorLayer = new VectorLayer({
        source: vectorSource,
        style: new Style({
          image: new Circle({
            radius: 6,
            fill: new Fill({ color: '#ff0000' }),
            stroke: new Stroke({ color: '#ffffff', width: 2 })
          }),
          stroke: new Stroke({ color: '#4F46E5', width: 3 })
        })
      });
      
      // Snap için ayrı layer (görünmez)
      const snapSource = new VectorSource();
      const snapLayer = new VectorLayer({
        source: snapSource,
        style: new Style({
          image: new Circle({
            radius: 0,
            fill: new Fill({ color: 'transparent' }),
            stroke: new Stroke({ color: 'transparent', width: 0 })
          }),
          stroke: new Stroke({ color: 'transparent', width: 0 })
        })
      });
      
      mapObj.current = new Map({
        target: mapRef.current,
        layers: [
          new TileLayer({ source: new OSM() }),
          vectorLayer,
          snapLayer
        ],
        view: new View({
          center: fromLonLat([35, 39]),
          zoom: 6
        })
      });
      vectorLayerRef.current = vectorLayer;
      snapLayerRef.current = snapLayer;
      
      // Harita tıklama
      mapObj.current.on('singleclick', (evt) => {
        const [lon, lat] = toLonLat(evt.coordinate);
        
        onMapClick(lon, lat);
        // Obje olmayan yere tıklama kontrolü
        const map = mapObj.current;
        if (!map) return;
        const pixel = map.getEventPixel(evt.originalEvent);
        const features = [];
        map.forEachFeatureAtPixel(pixel, (feature) => {
          features.push(feature);
        });
        if (features.length === 0) {
          // Seçimi temizle
          if (typeof clearSelectedObjects === 'function') clearSelectedObjects();
          setShowPopup(false);
          setSelectedPoint(null);
          setSelectedLine(null);
          setSelectedPolygon(null);
        }
      });
    }
  }, [onMapClick, clearSelectedObjects]); 

  // Snap layer'ını güncelle (sadece çizim modlarında)
  useEffect(() => {
    if (addMode || lineMode) {
      updateSnapLayer();
    } else {
      // Çizim modu değilse snap layer'ını temizle
      if (snapLayerRef.current) {
        snapLayerRef.current.getSource()?.clear();
      }
    }
  }, [points, lines, snapEnabled, addMode, lineMode]);



  // ESC tuşu ile nokta ekleme/çizgi/poligon çizme işlemini iptal etme
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (addMode && onCancelPointAdd) onCancelPointAdd();
        if (lineMode && onCancelLineDraw) onCancelLineDraw();
        if (addPolygonMode && onCancelPolygonDraw) onCancelPolygonDraw();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [addMode, lineMode, addPolygonMode, onCancelPointAdd, onCancelLineDraw, onCancelPolygonDraw]);

  // Draw interaction'ı modlara göre güncelle
  useEffect(() => {
    if (!mapObj.current || !vectorLayerRef.current) return;
    if (drawInteractionRef.current) {
      mapObj.current.removeInteraction(drawInteractionRef.current);
      drawInteractionRef.current = null;
    }
    if (selectInteractionRef.current) {
      mapObj.current.removeInteraction(selectInteractionRef.current);
      selectInteractionRef.current = null;
    }
    if (snapInteractionRef.current) {
      mapObj.current.removeInteraction(snapInteractionRef.current);
      snapInteractionRef.current = null;
    }

    if (addMode) {
      // Nokta ekleme
      const drawInteraction = new Draw({
        source: vectorLayerRef.current.getSource()!,
        type: 'Point'
      });
      
      drawInteraction.on('drawend', (event) => {
        const geometry = event.feature.getGeometry() as Point;
        const [lon, lat] = toLonLat(geometry.getCoordinates());
        
        // Poligon kontrolü
        if (polygons.length === 0) {
          showError?.('Hiç poligon bulunmuyor. Önce bir poligon ekleyin!');
          // Tüm geçici feature'ları temizle
          clearTempFeatures();
          // Kısa bir gecikme ile callback'i çağır
          setTimeout(() => {
            if (onCancelPointAdd) onCancelPointAdd();
          }, 100);
          return;
        }
        
        if (!isPointInAnyPolygon(lon, lat)) {
          const containingPolygon = getContainingPolygon(lon, lat);
          if (containingPolygon) {
            showError?.(`Nokta "${containingPolygon.name}" poligonunun içinde olmalıdır!`);
          } else {
            showError?.('Nokta bir poligonun içinde olmalıdır!');
          }
          // Tüm geçici feature'ları temizle
          clearTempFeatures();
          // Kısa bir gecikme ile callback'i çağır
          setTimeout(() => {
            if (onCancelPointAdd) onCancelPointAdd();
          }, 100);
          return;
        }
        
        onMapClick(lon, lat);
        vectorLayerRef.current?.getSource()?.removeFeature(event.feature);
      });
      mapObj.current.addInteraction(drawInteraction);
      drawInteractionRef.current = drawInteraction;
      
      // Snap interaction'ını ekle (sadece çizim modlarında)
      if (addMode || lineMode) {
        setupSnapInteraction();
      }
    } else if (lineMode) {
      // Çizgi çizme
      const drawInteraction = new Draw({
        source: vectorLayerRef.current.getSource()!,
        type: 'LineString',
        maxPoints: 2,
        stopClick: true,
        finishCondition: () => true
      });
      
      drawInteraction.on('drawend', (event) => {
        const geometry = event.feature.getGeometry() as LineString;
        const coordinates = geometry.getCoordinates().map(coord => {
          const [lon, lat] = toLonLat(coord);
          return { x: lon, y: lat };
        });
        
        // Poligon kontrolü
        if (polygons.length === 0) {
          showError?.('Hiç poligon bulunmuyor. Önce bir poligon ekleyin!');
          // Tüm geçici feature'ları temizle
          clearTempFeatures();
          // Kısa bir gecikme ile callback'i çağır
          setTimeout(() => {
            if (onCancelLineDraw) onCancelLineDraw();
          }, 100);
          return;
        }
        
        if (!isLineInAnyPolygon(coordinates)) {
          showError?.('Çizgi bir poligonun içinde olmalıdır!');
          // Tüm geçici feature'ları temizle
          clearTempFeatures();
          // Kısa bir gecikme ile callback'i çağır
          setTimeout(() => {
            if (onCancelLineDraw) onCancelLineDraw();
          }, 100);
          return;
        }
        
        if (coordinates.length >= 2 && onLineDraw) {
          onLineDraw(coordinates);
        }
        vectorLayerRef.current?.getSource()?.removeFeature(event.feature);
      });
      mapObj.current.addInteraction(drawInteraction);
      drawInteractionRef.current = drawInteraction;
      
      // Snap interaction'ını ekle (sadece çizim modlarında)
      if (addMode || lineMode) {
        setupSnapInteraction();
      }
    } else if (addPolygonMode) {
      // Poligon çizme
      const drawInteraction = new Draw({
        source: vectorLayerRef.current.getSource()!,
        type: 'Polygon',
        stopClick: true
      });
      drawInteraction.on('drawend', (event) => {
        const geometry = event.feature.getGeometry() as Polygon;
        const coords = geometry.getCoordinates()[0].map(coord => {
          const [lon, lat] = toLonLat(coord);
          return { x: lon, y: lat };
        });
        if (coords.length >= 3 && onPolygonDraw) {
          onPolygonDraw(coords);
        }
        vectorLayerRef.current?.getSource()?.removeFeature(event.feature);
      });
      mapObj.current.addInteraction(drawInteraction);
      drawInteractionRef.current = drawInteraction;
      
      // Snap interaction'ını ekle (sadece çizim modlarında)
      if (addMode || lineMode) {
        setupSnapInteraction();
      }
    } else {
      // Select interaction
      const selectInteraction = new Select({
        style: (feature) => {
          if (feature.get('pointId')) {
            return new Style({
              image: new Circle({
                radius: 8,
                fill: new Fill({ color: '#4F46E5' }),
                stroke: new Stroke({ color: '#ffffff', width: 3 })
              })
            });
          } else if (feature.get('lineId')) {
            return new Style({
              stroke: new Stroke({ color: '#4F46E5', width: 6 })
            });
          } else if (feature.get('polygonId')) {
            return new Style({
              stroke: new Stroke({ color: '#059669', width: 4 }),
              fill: new Fill({ color: 'rgba(5, 150, 105, 0.25)' })
            });
          }
          return undefined;
        }
      });
      selectInteraction.on('select', (event) => {
        const selectedFeatures = event.selected;
        const originalEvent = event.mapBrowserEvent?.originalEvent;
        const isShift = originalEvent && (originalEvent.shiftKey || originalEvent.metaKey);
        if (selectedFeatures.length > 0) {
          const feature = selectedFeatures[0];
          const pointId = feature.get('pointId');
          const lineId = feature.get('lineId');
          const polygonId = feature.get('polygonId');
          if (pointId) {
            handleSelectObject('point', pointId, !!isShift);
            if (!isShift && onPointSelect) {
              const foundPoint = points.find(p => p.id === pointId);
              if (foundPoint) {
                setSelectedPoint(foundPoint);
                setSelectedLine(null);
                setSelectedPolygon(null);
                setPopupType('point');
                setShowPopup(true);
              }
            } else if (isShift) {
              setShowPopup(false);
            }
          } else if (lineId) {
            handleSelectObject('line', lineId, !!isShift);
            if (!isShift && onLineSelect) {
              const foundLine = lines.find(l => l.id === lineId);
              if (foundLine) {
                setSelectedLine(foundLine);
                setSelectedPoint(null);
                setSelectedPolygon(null);
                setPopupType('line');
                setShowPopup(true);
              }
            } else if (isShift) {
              setShowPopup(false);
            }
          } else if (polygonId) {
            handleSelectObject('polygon', polygonId, !!isShift);
            if (!isShift && onPolygonSelect) {
              const foundPolygon = polygons.find(p => p.id === polygonId);
              if (foundPolygon) {
                setSelectedPolygon(foundPolygon);
                setSelectedPoint(null);
                setSelectedLine(null);
                setPopupType('polygon');
                setShowPopup(true);
              }
            } else if (isShift) {
              setShowPopup(false);
            }
          }
        } else {
          setShowPopup(false);
          setSelectedPoint(null);
          setSelectedLine(null);
          setSelectedPolygon(null);
        }
      });
      mapObj.current.addInteraction(selectInteraction);
      selectInteractionRef.current = selectInteraction;
      
      // Select modunda snap interaction'ını kaldır
      if (snapInteractionRef.current) {
        mapObj.current.removeInteraction(snapInteractionRef.current);
        snapInteractionRef.current = null;
      }
    }
  }, [addMode, lineMode, addPolygonMode, onMapClick, onPointSelect, onLineSelect, onPolygonSelect, onLineDraw, onPolygonDraw, points, lines, polygons, selectedObjects, handleSelectObject]);

  // Objeleri haritada göster
  //Noktaları göster
  useEffect(() => {
    if (!mapObj.current || !vectorLayerRef.current) return;
    const source = vectorLayerRef.current.getSource()!;
    const existingFeatures = source.getFeatures().filter(f => f.get('isExisting'));
    existingFeatures.forEach(f => source.removeFeature(f));
    // Noktalar
    const pointFeatures = points.map((p) => {
      const wktMatch = p.wkt.match(/POINT\s*\(([^)]+)\)/);
      if (wktMatch) {
        const coords = wktMatch[1].trim().split(/\s+/);
        if (coords.length >= 2) {
          const lon = parseFloat(coords[0]);
          const lat = parseFloat(coords[1]);
          const feature = new Feature({
            geometry: new Point(fromLonLat([lon, lat]))
          });
          feature.set('isExisting', true);
          feature.set('pointId', p.id);
          feature.set('pointData', p); // Nokta verilerini sakla
          
          // Highlight style
          const isSelected = selectedObjects.some(obj => obj.type === 'point' && obj.id === p.id);
          if (isSelected) {
            feature.setStyle(new Style({
              image: new Circle({
                radius: 10,
                fill: new Fill({ color: '#2563eb' }),
                stroke: new Stroke({ color: '#fff', width: 4 })
              })
            }));
          } else {
            // Tip rengine göre stil (varsayılan renkler)
            const getDefaultTypeColor = (typeCode: string) => {
              switch (typeCode) {
                case 'A': return '#4CAF50';
                case 'B': return '#2196F3';
                case 'C': return '#FF9800';
                default: return '#4CAF50';
              }
            };
            
            feature.setStyle(new Style({
              image: new Circle({
                radius: 6,
                fill: new Fill({ color: p.typeColor || getDefaultTypeColor(p.typeCode) }),
                stroke: new Stroke({ color: '#fff', width: 2 })
              })
            }));
          }
          return feature;
        }
      }
      return null;
    }).filter(Boolean);
    // Çizgiler
    const lineFeatures = lines.map((l) => {
      const wktMatch = l.wkt.match(/LINESTRING\s*\(([^)]+)\)/);
      if (wktMatch) {
        const coordsString = wktMatch[1];
        const coordPairs = coordsString.split(',').map(pair => pair.trim());
        const coordinates = coordPairs.map(pair => {
          const [x, y] = pair.split(/\s+/);
          return fromLonLat([parseFloat(x), parseFloat(y)]);
        });
        const feature = new Feature({
          geometry: new LineString(coordinates)
        });
        feature.set('isExisting', true);
        feature.set('lineId', l.id);
        feature.set('lineData', l); // Çizgi verilerini sakla
        
        // Highlight style
        const isSelected = selectedObjects.some(obj => obj.type === 'line' && obj.id === l.id);
        if (isSelected) {
          feature.setStyle(new Style({
            stroke: new Stroke({ color: '#22c55e', width: 6 })
          }));
                  } else {
            // Tip rengine göre stil (varsayılan renkler)
            const getDefaultTypeColor = (typeCode: string) => {
              switch (typeCode) {
                case 'A': return '#4CAF50';
                case 'B': return '#2196F3';
                case 'C': return '#FF9800';
                default: return '#4CAF50';
              }
            };
            
            feature.setStyle(new Style({
              stroke: new Stroke({ color: l.typeColor || getDefaultTypeColor(l.typeCode), width: 3 })
            }));
          }
        return feature;
      }
      return null;
    }).filter(Boolean);
    // Poligonlar
    const polygonFeatures = polygons.map((poly) => {
      const wktMatch = poly.wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/);
      if (wktMatch) {
        const coordsString = wktMatch[1];
        const coordPairs = coordsString.split(',').map(pair => pair.trim());
        const coordinates = coordPairs.map(pair => {
          const [x, y] = pair.split(/\s+/);
          return fromLonLat([parseFloat(x), parseFloat(y)]);
        });
        const feature = new Feature({
          geometry: new Polygon([coordinates])
        });
        feature.set('isExisting', true);
        feature.set('polygonId', poly.id);
        // Highlight style
        const isSelected = selectedObjects.some(obj => obj.type === 'polygon' && obj.id === poly.id);
        if (isSelected) {
          feature.setStyle(new Style({
            stroke: new Stroke({ color: '#f59e42', width: 6 }),
            fill: new Fill({ color: 'rgba(245,158,66,0.25)' })
          }));
        } else {
          // Default style
          feature.setStyle(new Style({
            stroke: new Stroke({ color: '#2563eb', width: 4 }),
            fill: new Fill({ color: 'rgba(37,99,235,0.25)' })
          }));
        }
        return feature;
      }
      return null;
    }).filter(Boolean);
    [...pointFeatures, ...lineFeatures, ...polygonFeatures].forEach(f => source.addFeature(f!));
  }, [points, lines, polygons, selectedObjects]);

  // clearTempFeatures fonksiyonunu geri ekle
  const clearTempFeatures = () => {
    if (vectorLayerRef.current) {
      const source = vectorLayerRef.current.getSource();
      if (source) {
        // Tüm geçici feature'ları temizle
        const features = source.getFeatures();
        features.forEach(f => {
          // isExisting olmayan veya çizim sırasında oluşan feature'ları sil
          if (!f.get('isExisting') || f.get('pointId') === undefined && f.get('lineId') === undefined && f.get('polygonId') === undefined) {
            source.removeFeature(f);
          }
        });
      }
    }
  };

  // moveMode artık { type, id, mode } olacak
  // useState'ler sadece bir kez tanımlı kalsın
  const [showMoveMenu, setShowMoveMenu] = useState(false);

  // Taşı butonuna basınca seçenek menüsünü aç
  const handleMove = () => {
    if (popupType === 'point' && selectedPoint) {
      setMoveMode({ type: 'point', id: selectedPoint.id, mode: 'translate' });
      setShowPopup(false);
    } else if ((popupType === 'line' || popupType === 'polygon') && (selectedLine || selectedPolygon)) {
      setShowPopup(false);
      setShowMoveMenu(true);
    }
  };

  // Seçenek menüsünden mod seçilince
  const handleMoveModeSelect = (mode: 'translate' | 'modify') => {
    if (popupType === 'point' && selectedPoint) {
      setMoveMode({ type: 'point', id: selectedPoint.id, mode });
    } else if (popupType === 'line' && selectedLine) {
      setMoveMode({ type: 'line', id: selectedLine.id, mode });
    } else if (popupType === 'polygon' && selectedPolygon) {
      setMoveMode({ type: 'polygon', id: selectedPolygon.id, mode });
    }
    setShowMoveMenu(false);
  };

  // Modify interaction için ref
  const modifyInteractionRef = useRef<any>(null);

  // moveMode aktifken interaction yönetimi
  useEffect(() => {
    if (!mapObj.current || !vectorLayerRef.current) return;
    // Temizle
    if (!moveMode) {
      if (translateInteractionRef.current) {
        mapObj.current.removeInteraction(translateInteractionRef.current);
        translateInteractionRef.current = null;
      }
      if (modifyInteractionRef.current) {
        mapObj.current.removeInteraction(modifyInteractionRef.current);
        modifyInteractionRef.current = null;
      }
      if (moveFeature) {
        moveFeature.setStyle(undefined);
        setMoveFeature(null);
      }
      setOriginalGeometry(null);
      return;
    }
    // Feature bul
    const source = vectorLayerRef.current.getSource();
    if (!source) return;
    let feature: Feature | undefined;
    if (moveMode.type === 'point') {
      feature = source.getFeatures().find(f => f.get('pointId') === moveMode.id);
    } else if (moveMode.type === 'line') {
      feature = source.getFeatures().find(f => f.get('lineId') === moveMode.id);
    } else if (moveMode.type === 'polygon') {
      feature = source.getFeatures().find(f => f.get('polygonId') === moveMode.id);
    }
    if (!feature) return;
    setMoveFeature(feature);
    const geom = feature.getGeometry();
    if (!geom) return;
    setOriginalGeometry(geom.clone());
    // Stil vurgula
    feature.setStyle(new Style({
      stroke: new Stroke({ color: '#f59e42', width: 5 }),
      fill: moveMode.type === 'polygon' ? new Fill({ color: 'rgba(245,158,66,0.3)' }) : undefined,
      image: moveMode.type === 'point' ? new Circle({ radius: 10, fill: new Fill({ color: '#f59e42' }), stroke: new Stroke({ color: '#fff', width: 3 }) }) : undefined
    }));
    // Interaction ekle
    if (moveMode.mode === 'translate') {
      const translate = new Translate({ features: new Collection([feature]) });
      

      
      mapObj.current.addInteraction(translate);
      translateInteractionRef.current = translate;
    } else if (moveMode.mode === 'modify' && (moveMode.type === 'line' || moveMode.type === 'polygon')) {
      const modify = new Modify({ features: new Collection([feature]) });
      

      
      mapObj.current.addInteraction(modify);
      modifyInteractionRef.current = modify;
    }
    // Cleanup
    return () => {
      if (translateInteractionRef.current) {
        mapObj.current?.removeInteraction(translateInteractionRef.current);
        translateInteractionRef.current = null;
      }
      if (modifyInteractionRef.current) {
        mapObj.current?.removeInteraction(modifyInteractionRef.current);
        modifyInteractionRef.current = null;
      }
      feature?.setStyle(undefined);
    };
  }, [moveMode]);

  // Onayla ve iptal butonları
  const handleMoveConfirm = () => {
    if (!moveMode || !moveFeature) return;
    let coordinates: { x: number; y: number }[] = [];
    const geom = moveFeature.getGeometry();
    
    if (moveMode.type === 'point' && geom && geom instanceof Point) {
      const [lon, lat] = toLonLat(geom.getCoordinates());
      coordinates = [{ x: lon, y: lat }];
      
      // Nokta taşıma kontrolü
      if (polygons.length === 0) {
        showError?.('Hiç poligon bulunmuyor. Nokta taşınamaz!');
        handleMoveCancel();
        return;
      }
      
      if (!isPointInAnyPolygon(lon, lat)) {
        showError?.('Nokta bir poligonun içinde olmalıdır!');
        handleMoveCancel();
        return;
      }
    } else if (moveMode.type === 'line' && geom && geom instanceof LineString) {
      coordinates = geom.getCoordinates().map(coord => {
        const [lon, lat] = toLonLat(coord);
        return { x: lon, y: lat };
      });
      
      // Çizgi taşıma kontrolü
      if (polygons.length === 0) {
        showError?.('Hiç poligon bulunmuyor. Çizgi taşınamaz!');
        handleMoveCancel();
        return;
      }
      
      if (!isLineInAnyPolygon(coordinates)) {
        showError?.('Çizgi bir poligonun içinde olmalıdır!');
        handleMoveCancel();
        return;
      }
    } else if (moveMode.type === 'polygon' && geom && geom instanceof Polygon) {
      coordinates = geom.getCoordinates()[0].map(coord => {
        const [lon, lat] = toLonLat(coord);
        return { x: lon, y: lat };
      });
      // Poligon taşıma için kontrol yok (poligonlar serbest)
    }
    
    if (onMoveConfirm) {
      onMoveConfirm(moveMode.type, moveMode.id, coordinates);
    }
    setMoveMode(null);
    setMoveFeature(null);
    setOriginalGeometry(null);
  };
  const handleMoveCancel = () => {
    if (moveFeature && originalGeometry) {
      moveFeature.setGeometry(originalGeometry.clone());
    }
    setMoveMode(null);
    setMoveFeature(null);
    setOriginalGeometry(null);
    if (onMoveCancel) onMoveCancel();
  };

  // goToFeature fonksiyonu
  const goToFeature = (feature: { type: 'point' | 'line' | 'polygon'; coordinates: { x: number; y: number }[]; id: number }) => {
    if (!mapObj.current) return;
    const view = mapObj.current.getView();
    if (feature.type === 'point' && feature.coordinates.length > 0) {
      const coord = fromLonLat([feature.coordinates[0].x, feature.coordinates[0].y]);
      view.animate({ center: coord, zoom: 13, duration: 1200, easing: t => t*t });
    } else if ((feature.type === 'line' || feature.type === 'polygon') && feature.coordinates.length > 1) {
      const coords = feature.coordinates.map(c => fromLonLat([c.x, c.y]));
      const extent = new Polygon([coords]).getExtent();
      view.fit(extent, { maxZoom: 13, duration: 1200, easing: t => t*t });
    }
    setHighlightedFeatureId({ id: feature.id, type: feature.type });
  };

  // points, lines, polygons tamamen boşsa harita üzerindeki tüm feature'ları sil
  useEffect(() => {
    if (!mapObj.current || !vectorLayerRef.current) return;
    const source = vectorLayerRef.current.getSource()!;
    if (points.length === 0 && lines.length === 0 && polygons.length === 0) {
      source.clear();
    }
  }, [points, lines, polygons]);

  const handleDetail = () => {
    if (popupType === 'point' && selectedPoint && onPointDetail) {
      onPointDetail(selectedPoint);
    } else if (popupType === 'line' && selectedLine && onLineDetail) {
      onLineDetail(selectedLine);
    } else if (popupType === 'polygon' && selectedPolygon && onPolygonDetail) {
      onPolygonDetail(selectedPolygon);
    }
    setShowPopup(false);
    setSelectedPoint(null);
    setSelectedLine(null);
    setSelectedPolygon(null);
  };

  const handleEdit = () => {
    if (popupType === 'point' && selectedPoint && onPointEdit) {
      onPointEdit(selectedPoint);
    } else if (popupType === 'line' && selectedLine && onLineEdit) {
      onLineEdit(selectedLine);
    } else if (popupType === 'polygon' && selectedPolygon && onPolygonEdit) {
      onPolygonEdit(selectedPolygon);
    }
    setShowPopup(false);
    setSelectedPoint(null);
    setSelectedLine(null);
    setSelectedPolygon(null);
  };

  const handleDelete = () => {
    if (popupType === 'point' && selectedPoint && onPointDelete) {
      onPointDelete(selectedPoint.id);
    } else if (popupType === 'line' && selectedLine && onLineDelete) {
      onLineDelete(selectedLine.id);
    } else if (popupType === 'polygon' && selectedPolygon && onPolygonDelete) {
      onPolygonDelete(selectedPolygon.id);
    }
    setShowPopup(false);
    setSelectedPoint(null);
    setSelectedLine(null);
    setSelectedPolygon(null);
  };

  useImperativeHandle(ref, () => ({
    clearTempFeatures,
    goToFeature
  }));



  return (
    <div className="map-container" style={{ width: '100%', height: '600px', position: 'relative' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      
      {/* Tip Renkleri Açıklama Paneli */}
      {(showTypeColors || addMode || lineMode) && (
        <div className="type-colors-panel" style={{
          position: 'absolute',
          top: 50,
          right: 10,
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '12px',
          fontSize: '12px',
          zIndex: 1000,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          maxWidth: '200px',
          transition: 'opacity 0.3s ease'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '8px', color: '#333' }}>
            🎨 Tip Renkleri
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: '#4CAF50',
                border: '1px solid #fff',
                boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
              }}></div>
              <span style={{ fontSize: '11px' }}>A Tipi (Serbest)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: '#2196F3',
                border: '1px solid #fff',
                boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
              }}></div>
              <span style={{ fontSize: '11px' }}>B Tipi (Bağlantılı)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: '#FF9800',
                border: '1px solid #fff',
                boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
              }}></div>
              <span style={{ fontSize: '11px' }}>C Tipi (İzole)</span>
            </div>
          </div>
          <div style={{ 
            marginTop: '8px', 
            fontSize: '10px', 
            color: '#666',
            borderTop: '1px solid #eee',
            paddingTop: '6px'
          }}>
            💡 Çizim sırasında renklerden faydalanıp snap yapabilirsiniz.
          </div>
        </div>
      )}
      
      {/* Tip Renkleri Hover Butonu */}
      <div 
        className="type-colors-hover-btn" 
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid #ddd',
          borderRadius: '6px',
          padding: '8px 12px',
          fontSize: '12px',
          zIndex: 1001,
          cursor: 'pointer',
          display: (addMode || lineMode) ? 'none' : 'block',
          transition: 'all 0.2s ease',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          fontWeight: '500',
          userSelect: 'none'
        }}
        onMouseEnter={() => setShowTypeColors(true)}
        onMouseLeave={() => setShowTypeColors(false)}
      >
        🎨 Tip Renkleri
      </div>
      {addMode && (
        <div className="point-add-info">
          <p>📍 Nokta ekleme modundasınız. Haritadan bir yere tıklayarak nokta ekleyin veya ESC tuşuna basarak iptal edin.</p>
        </div>
      )}
      {lineMode && (
        <div className="line-draw-info">
          <p>📏 Çizgi çiziyorsunuz. Çizimi bitirmek için çift tıklayın veya ESC tuşuna basın.</p>
        </div>
      )}
      {addPolygonMode && (
        <div className="line-draw-info">
          <p>🟩 Poligon çiziyorsunuz. Çizimi bitirmek için alanı kapatın ve çift tıklayın veya ESC tuşuna basın.</p>
        </div>
      )}
      {showPopup && (selectedPoint || selectedLine || selectedPolygon) && !showMoveMenu && (
        <div ref={popupRef} className="point-popup">
          <div className="popup-content">
            <div className="popup-header">
              <span>
                {popupType === 'point'
                  ? (selectedPoint?.name || `Nokta ${selectedPoint?.id}`)
                  : popupType === 'line'
                  ? (selectedLine?.name || `Çizgi ${selectedLine?.id}`)
                  : (selectedPolygon?.name || `Poligon ${selectedPolygon?.id}`)
                }
              </span>
              <button className="popup-close" onClick={() => setShowPopup(false)}>×</button>
            </div>
            <div className="popup-actions">
              <button className="popup-btn" onClick={handleDetail}>👁️ Detay</button>
              <button className="popup-btn" onClick={handleEdit}>✏️ Düzenle</button>
              <button className="popup-btn popup-btn-danger" onClick={handleDelete}>🗑️ Sil</button>
              <button className="popup-btn" onClick={handleMove}>↔️ Taşı</button>
            </div>
          </div>
        </div>
      )}
      {showMoveMenu && (
        <div ref={popupRef} className="point-popup">
          <div className="popup-content">
            <div className="popup-header">
              <span>Taşıma Modu Seç</span>
              <button className="popup-close" onClick={() => setShowMoveMenu(false)}>×</button>
            </div>
            <div className="popup-actions">
              <button className="popup-btn" style={{ marginBottom: 8 }} onClick={() => handleMoveModeSelect('translate')}>Sürükle & Bırak</button>
              <button className="popup-btn" onClick={() => handleMoveModeSelect('modify')}>Köşe Noktalarını Düzenle</button>
              <button className="popup-btn popup-btn-danger" style={{ marginTop: 12 }} onClick={() => setShowMoveMenu(false)}>İptal</button>
            </div>
          </div>
        </div>
      )}
      {moveMode && moveFeature && (
        <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 10, display: 'flex', gap: 8 }}>
          <button className="popup-btn" style={{ background: '#22c55e', color: '#fff' }} onClick={handleMoveConfirm}>Onayla</button>
          <button className="popup-btn" style={{ background: '#ef4444', color: '#fff' }} onClick={handleMoveCancel}>İptal</button>
        </div>
      )}

      {selectedObjects.length > 1 && (
        <div className="multi-select-popup" style={{ position: 'absolute', top: 30, right: 30, zIndex: 1000, background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
          <div style={{ marginBottom: 12, fontWeight: 600 }}>
            {selectedObjects.length} obje seçildi
          </div>
          <button className="popup-btn popup-btn-danger" onClick={onBulkDelete}>
            🗑️ Toplu Sil
          </button>
          <button className="popup-btn" style={{ marginLeft: 12 }} onClick={clearSelectedObjects}>
            İptal
          </button>
        </div>
      )}
    </div>
  );
});

export default MapView;
