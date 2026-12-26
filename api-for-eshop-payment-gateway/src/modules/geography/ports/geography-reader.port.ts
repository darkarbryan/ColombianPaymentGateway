export const geographyReaderPort = 'GeographyReaderPort';

export type DepartmentView = {
  id: string;
  daneCode: string;
  name: string;
};

export type CityView = {
  id: string;
  daneCode: string;
  name: string;
};

export interface GeographyReaderPort {
  listActiveDepartments(): Promise<DepartmentView[]>;
  findActiveDepartmentById(departmentId: string): Promise<DepartmentView | null>;
  listActiveCities(departmentId: string): Promise<CityView[]>;
}
