import axios from 'axios';
import type { PointResponse, CreatePointDto } from '../models/point';

const API_URL = 'http://localhost:5214/api/point';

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

export const getPoints = async (page = 1, pageSize = 20): Promise<PagedResponse<PointResponse>> => {
  try {
    const response = await axios.get<PagedResponse<PointResponse>>(`${API_URL}?page=${page}&pageSize=${pageSize}`);
    return response.data;
  } catch (error) {
    console.error('API Hatası:', error);
    return { data: [], totalCount: 0, page, pageSize, totalPages: 0 };
  }
};

export const addPoint = async (point: CreatePointDto): Promise<{ success: boolean; error?: string }> => {
  try {
    const response = await axios.post<ApiResponse<PointResponse>>(API_URL, point);
    return { success: response.data && response.data.success };
  } catch (error: any) {
    console.error('Nokta ekleme hatası:', error);
    const errorMessage = error?.response?.data?.message || error?.message || 'Bilinmeyen hata';
    return { success: false, error: errorMessage };
  }
};

export const deletePoint = async (id: number): Promise<boolean> => {
  try {
    const response = await axios.delete<ApiResponse<any>>(`${API_URL}/${id}`);
    return response.data && response.data.success;
  } catch (error) {
    console.error('Nokta silme hatası:', error);
    return false;
  }
};

export const updatePoint = async (id: number, point: CreatePointDto): Promise<{ success: boolean; error?: string }> => {
  try {
    const response = await axios.put<ApiResponse<PointResponse>>(`${API_URL}/${id}`, point);
    return { success: response.data && response.data.success };
  } catch (error: any) {
    console.error('Nokta güncelleme hatası:', error);
    const errorMessage = error?.response?.data?.message || error?.message || 'Bilinmeyen hata';
    return { success: false, error: errorMessage };
  }
};

export const getPointById = async (id: number): Promise<PointResponse | null> => {
  try {
    const response = await axios.get<ApiResponse<PointResponse>>(`${API_URL}/${id}`);
    if (response.data && response.data.data) {
      return response.data.data;
    } else {
      return null;
    }
  } catch (error) {
    console.error('Nokta getirme hatası:', error);
    return null;
  }
};

export const searchPoints = async (searchTerm: string, page = 1, pageSize = 20): Promise<PagedResponse<PointResponse>> => {
  try {
    const response = await axios.get<PagedResponse<PointResponse>>(`${API_URL}/search`, {
      params: { name: searchTerm, description: searchTerm, page, pageSize }
    });
    return response.data;
  } catch (error) {
    console.error('Nokta arama hatası:', error);
    return { data: [], totalCount: 0, page, pageSize, totalPages: 0 };
  }
};

export const getPointsSearchAll = async (searchTerm: string): Promise<PointResponse[]> => {
  try {
    const response = await axios.get<PointResponse[]>(`${API_URL}/search/all`, {
      params: { name: searchTerm, description: searchTerm }
    });
    return response.data;
  } catch (error) {
    console.error('Nokta arama hatası:', error);
    return [];
  }
};

export const getPointsAll = async (): Promise<PointResponse[]> => {
  const response = await axios.get<PointResponse[]>(`${API_URL}/all`);
  return response.data;
};

export const deletePointsBulk = async (ids: number[]): Promise<boolean> => {
  try {
    const response = await axios.delete(`${API_URL}/bulk`, { data: ids });
    return response.data && response.data.success;
  } catch (error) {
    console.error('Nokta toplu silme hatası:', error);
    return false;
  }
};