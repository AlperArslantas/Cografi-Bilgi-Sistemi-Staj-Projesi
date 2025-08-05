export interface Coordinate {
    x: number;
    y: number;
}

export interface LineResponse {
    id: number;
    name: string;
    description?: string;
    wkt: string;
    typeId: number;
    typeCode: string;
    typeName: string;
    typeColor: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateLineDto {
    coordinates: Coordinate[];
    name: string;
    description?: string;
    typeId: number;
} 