import axios from 'axios';
import type { GeometryType } from '../models/geometryType';

const API_URL = 'http://localhost:5214/api/geometrytype';

export const getGeometryTypes = async (): Promise<GeometryType[]> => {
  try {
    const response = await axios.get<GeometryType[]>(API_URL);
    return response.data;
  } catch (error) {
    console.error('Geometri tipleri getirme hatası:', error);
    return [];
  }
};

export const getGeometryTypeById = async (id: number): Promise<GeometryType | null> => {
  try {
    const response = await axios.get<GeometryType>(`${API_URL}/${id}`);
    return response.data;
  } catch (error) {
    console.error('Geometri tipi getirme hatası:', error);
    return null;
  }
}; 