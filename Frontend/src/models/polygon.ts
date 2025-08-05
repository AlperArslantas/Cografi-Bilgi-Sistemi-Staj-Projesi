export interface PolygonResponse {
  id: number;
  name: string;
  description?: string;
  category: string;
  wkt: string;
  pointCount: number;
  area: number;
  perimeter: number;
}

export interface CreatePolygonDto {
  coordinates: { x: number; y: number }[];
  name: string;
  description?: string;
  category: string;
} 