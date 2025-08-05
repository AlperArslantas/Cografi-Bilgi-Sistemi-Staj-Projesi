import axios from 'axios';
import type { PolygonResponse, CreatePolygonDto } from '../models/polygon';

export type { CreatePolygonDto };

const API_URL = 'http://localhost:5214/api/polygon';

interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface PagedResponse<T> {
  data: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const getPolygons = async (page = 1, pageSize = 20): Promise<PagedResponse<PolygonResponse>> => {
  try {
    const response = await axios.get<PagedResponse<PolygonResponse>>(`${API_URL}?page=${page}&pageSize=${pageSize}`);
    return response.data;
  } catch (error) {
    console.error('API Hatası:', error);
    return { data: [], totalCount: 0, page, pageSize, totalPages: 0 };
  }
};

export const addPolygon = async (polygon: CreatePolygonDto): Promise<PolygonResponse | null> => {
  try {
    const response = await axios.post<ApiResponse<PolygonResponse>>(API_URL, polygon);
    if (response.data && response.data.success && response.data.data) {
      return response.data.data;
    }
    return null;
  } catch (error) {
    console.error('Poligon ekleme hatası:', error);
    return null;
  }
};

export const deletePolygon = async (id: number): Promise<boolean> => {
  try {
    const response = await axios.delete<ApiResponse<any>>(`${API_URL}/${id}`);
    return response.data && response.data.success;
  } catch (error) {
    console.error('Poligon silme hatası:', error);
    return false;
  }
};

export const updatePolygon = async (id: number, polygon: CreatePolygonDto): Promise<PolygonResponse | null> => {
  try {
    const response = await axios.put<ApiResponse<PolygonResponse>>(`${API_URL}/${id}`, polygon);
    if (response.data && response.data.success && response.data.data) {
      return response.data.data;
    }
    return null;
  } catch (error) {
    console.error('Poligon güncelleme hatası:', error);
    return null;
  }
};

export const getPolygonById = async (id: number): Promise<PolygonResponse | null> => {
  try {
    const response = await axios.get<ApiResponse<PolygonResponse>>(`${API_URL}/${id}`);
    if (response.data && response.data.data) {
      return response.data.data;
    } else {
      return null;
    }
  } catch (error) {
    console.error('Poligon getirme hatası:', error);
    return null;
  }
};

export const searchPolygons = async (searchTerm: string, page = 1, pageSize = 20): Promise<PagedResponse<PolygonResponse>> => {
  try {
    const response = await axios.get<PagedResponse<PolygonResponse>>(`${API_URL}/search`, {
      params: { name: searchTerm, description: searchTerm, category: searchTerm, page, pageSize }
    });
    return response.data;
  } catch (error) {
    console.error('Poligon arama hatası:', error);
    return { data: [], totalCount: 0, page, pageSize, totalPages: 0 };
  }
};

export const getPolygonsSearchAll = async (searchTerm: string): Promise<PolygonResponse[]> => {
  const response = await axios.get<PolygonResponse[]>(`${API_URL}/search/all`, {
    params: { name: searchTerm, description: searchTerm, category: searchTerm }
  });
  return response.data;
};

export const getPolygonsAll = async (): Promise<PolygonResponse[]> => {
  const response = await axios.get<PolygonResponse[]>(`${API_URL}/all`);
  return response.data;
};

export const deletePolygonsBulk = async (ids: number[]): Promise<boolean> => {
  try {
    const response = await axios.delete(`${API_URL}/bulk`, { data: ids });
    return response.data && response.data.success;
  } catch (error) {
    console.error('Poligon toplu silme hatası:', error);
    return false;
  }
}; 