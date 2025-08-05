import axios from 'axios';
import type { LineResponse, CreateLineDto } from '../models/line';

const API_URL = 'http://localhost:5214/api/line';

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

export const getLines = async (page = 1, pageSize = 20): Promise<PagedResponse<LineResponse>> => {
  try {
    const response = await axios.get<PagedResponse<LineResponse>>(`${API_URL}?page=${page}&pageSize=${pageSize}`);
    return response.data;
  } catch (error) {
    console.error('API Hatası:', error);
    return { data: [], totalCount: 0, page, pageSize, totalPages: 0 };
  }
};

export const addLine = async (line: CreateLineDto): Promise<{ success: boolean; error?: string }> => {
  try {
    const response = await axios.post<ApiResponse<LineResponse>>(API_URL, line);
    return { success: response.data && response.data.success };
  } catch (error: any) {
    console.error('Çizgi ekleme hatası:', error);
    const errorMessage = error?.response?.data?.message || error?.message || 'Bilinmeyen hata';
    return { success: false, error: errorMessage };
  }
};

export const deleteLine = async (id: number): Promise<boolean> => {
  try {
    const response = await axios.delete<ApiResponse<any>>(`${API_URL}/${id}`);
    return response.data && response.data.success;
  } catch (error) {
    console.error('Çizgi silme hatası:', error);
    return false;
  }
};

export const updateLine = async (id: number, line: CreateLineDto): Promise<{ success: boolean; error?: string }> => {
  try {
    const response = await axios.put<ApiResponse<LineResponse>>(`${API_URL}/${id}`, line);
    return { success: response.data && response.data.success };
  } catch (error: any) {
    console.error('Çizgi güncelleme hatası:', error);
    const errorMessage = error?.response?.data?.message || error?.message || 'Bilinmeyen hata';
    return { success: false, error: errorMessage };
  }
};

export const getLineById = async (id: number): Promise<LineResponse | null> => {
  try {
    const response = await axios.get<ApiResponse<LineResponse>>(`${API_URL}/${id}`);
    if (response.data && response.data.data) {
      return response.data.data;
    } else {
      return null;
    }
  } catch (error) {
    console.error('Çizgi getirme hatası:', error);
    return null;
  }
};

export const searchLines = async (searchTerm: string, page = 1, pageSize = 20): Promise<PagedResponse<LineResponse>> => {
  try {
    const response = await axios.get<PagedResponse<LineResponse>>(`${API_URL}/search`, {
      params: { name: searchTerm, description: searchTerm, page, pageSize }
    });
    return response.data;
  } catch (error) {
    console.error('Çizgi arama hatası:', error);
    return { data: [], totalCount: 0, page, pageSize, totalPages: 0 };
  }
};

export const getLinesSearchAll = async (searchTerm: string): Promise<LineResponse[]> => {
  try {
    const response = await axios.get<LineResponse[]>(`${API_URL}/search/all`, {
      params: { name: searchTerm, description: searchTerm }
    });
    return response.data;
  } catch (error) {
    console.error('Çizgi arama hatası:', error);
    return [];
  }
};

export const getLinesAll = async (): Promise<LineResponse[]> => {
  const response = await axios.get<LineResponse[]>(`${API_URL}/all`);
  return response.data;
};

export const deleteLinesBulk = async (ids: number[]): Promise<boolean> => {
  try {
    const response = await axios.delete(`${API_URL}/bulk`, { data: ids });
    return response.data && response.data.success;
  } catch (error) {
    console.error('Çizgi toplu silme hatası:', error);
    return false;
  }
}; 