
export interface PointResponse {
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

export interface CreatePointDto {
    x: number;
    y: number;
    name: string;
    description?: string;
    typeId: number;
}