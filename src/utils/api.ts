import { TokenManager } from './auth';
import type { TaxCondition } from './cuit';
import { ConflictError } from './apiErrors';
import type { AlertType, AlertItemRef } from './alerts';

declare global {
  interface Window {
    __ENV__?: { API_BASE_URL?: string; GOOGLE_PLACES_API_KEY?: string; CLARITY_PROJECT_ID?: string };
  }
}

// Lee de window.__ENV__ en runtime (Docker/Railway) o del build-time embed (dev local)
const API_BASE_URL =
  (typeof window !== 'undefined' && window.__ENV__?.API_BASE_URL) ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4000';

// Tipos para las entidades
export interface User {
  id: number;
  name: string;
  lastname: string;
  email: string;
  role_id: number;
  cuit: string;
  phone?: string;
  celphone?: string;
  createdAt: string;
  updatedAt: string;
  role?: Role;
  permissions?: Permission[];
}

export interface Role {
  id: number;
  name: string;
  has_dashboard_access?: boolean;
  // Identificador interno inmutable (superadmin/admin/operario), nunca editable desde la UI.
  key?: string;
  // Jerarquía numérica (1-100, mayor = más privilegio).
  level?: number;
  // Roles técnicos: protegidos contra edición/borrado/cambio de permisos.
  is_system?: boolean;
  createdAt: string;
  updatedAt: string;
  permissions?: Permission[];
}

export interface Permission {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserData {
  name: string;
  lastname: string;
  email: string;
  password?: string;
  role_id: number;
  cuit: string;
  phone?: string;
  celphone?: string;
  permissions?: number[];
  employee_id?: number;
}

export interface Client {
  id: number;
  razonSocial: string;
  email: string;
  phone?: string;
  // Datos fiscales opcionales (Facturación / ARCA). El CUIT viene sin guiones.
  cuit?: string | null;
  tax_condition?: TaxCondition | null;
  // Domicilio comercial fiscal (el del padrón de ARCA), opcional: sale en el bloque del receptor de la factura.
  fiscal_street?: string | null;
  fiscal_locality?: string | null;
  fiscal_province?: string | null;
  // Opción de transferencia de la FCE propia del cliente (null = usa la de la empresa).
  fce_transfer_option?: 'SCA' | 'ADC' | null;
  is_active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateClientData {
  razonSocial: string;
  email: string;
  phone?: string;
  cuit?: string | null;
  tax_condition?: TaxCondition | null;
  fiscal_street?: string | null;
  fiscal_locality?: string | null;
  fiscal_province?: string | null;
  fce_transfer_option?: 'SCA' | 'ADC' | null;
  is_active?: boolean;
}

export interface Provider {
  id: number;
  razonSocial: string;
  email: string;
  phone?: string;
}

export interface CreateProviderData {
  razonSocial: string;
  email: string;
  phone?: string;
}

export class UserService {
  static async getAll(): Promise<User[]> {
    
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/users`);
      

      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Users error response:', errorText);
        throw new Error(`Error al obtener usuarios: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // El backend devuelve los datos en formato: {count: X, data: [...]}
      const users = Array.isArray(data) ? data : (data.data || data.users || []);
      
      return users;
    } catch (error) {
      console.error('💥 Error in getAll users:', error);
      throw error;
    }
  }

  static async getById(id: number): Promise<User> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/users/${id}`);
    if (!response.ok) {
      throw new Error('Error al obtener usuario');
    }
    return response.json();
  }

  static async create(userData: CreateUserData): Promise<{ data: User; token: string; generatedPassword: string | null }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear usuario');
    }
    return response.json();
  }

  static async update(id: number, userData: Partial<CreateUserData>): Promise<User> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar usuario');
    }
    return response.json();
  }

  static async setPermissions(id: number, permissionIds: number[]): Promise<User> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/users/${id}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissions: permissionIds }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al asignar permisos al usuario');
    }
    return (await response.json()).data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar usuario');
    }
  }

  static async changeMyPassword(currentPassword: string, newPassword: string): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/password`, {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al cambiar la contraseña');
    }
  }
}

// Servicio para roles
export class RoleService {
  static async getAll(): Promise<Role[]> {
    
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/roles`);
      

      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Roles error response:', errorText);
        throw new Error(`Error al obtener roles: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // El backend devuelve los datos en formato: {count: X, data: [...]}
      const roles = Array.isArray(data) ? data : (data.data || data.roles || []);
      
      return roles;
    } catch (error) {
      console.error('💥 Error in getAll roles:', error);
      throw error;
    }
  }

  static async getById(id: number): Promise<Role> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/roles/${id}`);
    if (!response.ok) {
      throw new Error('Error al obtener rol');
    }
    return response.json();
  }

  static async create(name: string, has_dashboard_access: boolean = true, level?: number): Promise<Role> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/roles`, {
      method: 'POST',
      body: JSON.stringify({ name, has_dashboard_access, ...(level !== undefined && { level }) }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear rol');
    }
    const data = await response.json();
    return data.role || data.data || data;
  }

  // Crea un rol nuevo con los permisos de otro (FLOWS.md §84). Devuelve el rol creado con sus permisos.
  static async duplicate(sourceId: number, name: string, has_dashboard_access?: boolean, level?: number): Promise<Role> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/roles/${sourceId}/duplicate`, {
      method: 'POST',
      body: JSON.stringify({
        name,
        ...(has_dashboard_access !== undefined && { has_dashboard_access }),
        ...(level !== undefined && { level }),
      }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al duplicar el rol');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async update(id: number, name: string, has_dashboard_access: boolean = true, level?: number): Promise<Role> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/roles/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, has_dashboard_access, ...(level !== undefined && { level }) }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar rol');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/roles/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar rol');
    }
  }

  static async setPermissions(id: number, permissionIds: number[]): Promise<Role> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/roles/${id}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissions: permissionIds }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al asignar permisos al rol');
    }
    const data = await response.json();
    return data.data || data;
  }
}

// Endpoints "lite" de solo lectura (GET /lookup/*), solo requieren estar logueado — no el
// permiso de gestión completa del recurso (roles_read). Sirven para poblar selects, como el
// de rol en UserForm.tsx, sin dar acceso al menú "Roles y Permisos". /lookup/roles ya viene
// filtrado por jerarquía desde el backend (solo roles de nivel menor al del usuario logueado).
// Tipos mínimos devueltos por /lookup/* — a propósito más chicos que el recurso completo
// (Project, Vehicle, etc.), ver conmomet-app/CLAUDE.md "selects que traen datos de otro módulo".
export interface LookupProject {
  id: number;
  name: string;
  code?: string | null;
  client_id?: number;
  plant_id?: number;
  is_additional?: boolean;
  parent?: { id: number; code: string } | null;
}
export interface LookupProjectSupervisor {
  id: number;
  name: string;
  lastname: string;
}
export interface LookupVehicle {
  id: number;
  brand?: string;
  model?: string;
  plate?: string;
}
export interface LookupHoliday {
  date: string;
  name?: string;
}
export interface LookupBudgetItemType {
  id: number;
  name: string;
  unit_type: 'hours' | 'units' | 'days';
}
export interface LookupPayrollConcept {
  id: number;
  name: string;
  is_crane_hours?: boolean;
}
export interface LookupPayPeriod {
  id: number;
  start_date: string;
  end_date: string;
  status: string;
}
export interface LookupDocumentCategory {
  id: number;
  name: string;
}
// Gerencia: usuarios con budgets_send (o admin_granted). Solo id y nombre.
export interface LookupBudgetManager {
  id: number;
  name: string;
  lastname: string;
}

export interface LookupAdditionalAssignee {
  id: number;
  name: string;
  lastname: string;
}

export interface LookupCategory {
  id: number;
  name: string;
}

export class LookupService {
  static async getRoles(): Promise<Pick<Role, 'id' | 'name' | 'level' | 'has_dashboard_access'>[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/roles`);
    if (!response.ok) {
      throw new Error('Error al obtener los roles disponibles');
    }
    const data = await response.json();
    return data.data || [];
  }

  // Categorías (CCT) para el combo del postulante, sin requerir categories_read. Solo id + nombre.
  static async getCategories(): Promise<LookupCategory[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/categories`);
    if (!response.ok) throw new Error('Error al obtener las categorías');
    const data = await response.json();
    return data.data || [];
  }

  static async getProjects(params?: { client_id?: number; status?: string; plant_id?: number; include_children?: boolean; is_additional?: boolean }): Promise<LookupProject[]> {
    let url = `${API_BASE_URL}/lookup/projects`;
    if (params) {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) qs.append(key, String(value));
      });
      const query = qs.toString();
      if (query) url += `?${query}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener proyectos');
    const data = await response.json();
    return data.data || [];
  }

  static async getProjectSupervisors(projectId: number): Promise<LookupProjectSupervisor[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/projects/${projectId}/supervisors`);
    if (!response.ok) throw new Error('Error al obtener supervisores');
    const data = await response.json();
    return data.data || [];
  }

  static async getVehicles(params?: { is_active?: boolean }): Promise<LookupVehicle[]> {
    let url = `${API_BASE_URL}/lookup/vehicles`;
    if (params?.is_active !== undefined) url += `?is_active=${params.is_active}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener vehículos');
    const data = await response.json();
    return data.data || [];
  }

  static async getHolidays(year?: number): Promise<LookupHoliday[]> {
    const params = year ? `?year=${year}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/holidays${params}`);
    if (!response.ok) throw new Error('Error al obtener feriados');
    const data = await response.json();
    return data.data || [];
  }

  static async getBudgetItemTypes(isActive?: boolean): Promise<LookupBudgetItemType[]> {
    let url = `${API_BASE_URL}/lookup/budget-item-types`;
    if (isActive !== undefined) url += `?is_active=${isActive}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener rubros de presupuesto');
    const data = await response.json();
    return data.data || [];
  }

  static async getPayrollConcepts(activeOnly = false): Promise<LookupPayrollConcept[]> {
    const params = activeOnly ? '?active=true' : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/payroll-concepts${params}`);
    if (!response.ok) throw new Error('Error al obtener conceptos');
    const data = await response.json();
    return data.data || [];
  }

  static async getPayPeriods(): Promise<LookupPayPeriod[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/pay-periods`);
    if (!response.ok) throw new Error('Error al obtener quincenas');
    const data = await response.json();
    return data.data || [];
  }

  static async getEmployeeDocumentCategories(): Promise<LookupDocumentCategory[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/employee-document-categories`);
    if (!response.ok) throw new Error('Error al obtener categorías de documento');
    const data = await response.json();
    return data.data || [];
  }

  // Gerencia (budgets_send): combo de "Notificar finalización" en Adicionales (FLOWS.md §50).
  static async getBudgetManagers(): Promise<LookupBudgetManager[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/budget-managers`);
    if (!response.ok) throw new Error('Error al obtener usuarios de gerencia');
    const data = await response.json();
    return data.data || [];
  }

  // Quien puede ser responsable de un adicional (additionals_update o admin_granted, FLOWS.md §88).
  static async getAdditionalAssignees(): Promise<LookupAdditionalAssignee[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/additional-assignees`);
    if (!response.ok) throw new Error('Error al obtener los posibles responsables');
    const data = await response.json();
    return data.data || [];
  }
}

// Servicio para permisos
export class PermissionService {
  static async getAll(): Promise<Permission[]> {
    
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/permissions`);
      

      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Permissions error response:', errorText);
        throw new Error(`Error al obtener permisos: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // El backend devuelve los datos en formato: {count: X, data: [...]}
      const permissions = Array.isArray(data) ? data : (data.data || data.permissions || []);
      
      return permissions;
    } catch (error) {
      console.error('💥 Error in getAll permissions:', error);
      throw error;
    }
  }

  static async create(names: string[]): Promise<Permission[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/permissions`, {
      method: 'POST',
      body: JSON.stringify({ permissions: names.map(name => ({ name })) }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear permisos');
    }
    const data = await response.json();
    return Array.isArray(data) ? data : (data.data || []);
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/permissions/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar permiso');
    }
  }
}
  // Datos de un contribuyente en el padrón A13 de ARCA, para autocompletar un cliente (FLOWS.md §73).
  export interface PadronPerson {
    cuit: string;
    legal_name: string | null;
    person_type: string | null;
    status: string | null;
    tax_condition: TaxCondition | null;
    fiscal_street: string | null;
    fiscal_locality: string | null;
    fiscal_province: string | null;
    postal_code: string | null;
    // Si ya hay un cliente cargado con ese CUIT.
    existing_client: { id: number; razonSocial: string } | null;
  }

  export class ClientService {
  static async padronLookup(cuit: string): Promise<PadronPerson> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/clients/padron/${cuit.replace(/\D/g, '')}`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'No se pudo consultar el padrón de ARCA');
    }
    return (await response.json()).data;
  }

  static async getAll(params?: { is_active?: boolean }): Promise<Client[]> {
    let url = `${API_BASE_URL}/clients`;
    if (params?.is_active !== undefined) url += `?is_active=${params.is_active}`;

    try {
      const response = await TokenManager.authenticatedFetch(url);



      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Clients error response:', errorText);
        throw new Error(`Error al obtener clientes: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // El backend devuelve los datos en formato: {count: X, data: [...]}
      const clients = Array.isArray(data) ? data : (data.data || data.clients || []);
      
      return clients;
    } catch (error) {
      console.error('💥 Error in getAll clients:', error);
      throw error;
    }
  }

  static async getById(id: number): Promise<Client> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/clients/${id}`);
    if (!response.ok) {
      throw new Error('Error al obtener cliente');
    }
    return response.json();
  }

  static async create(clientData: CreateClientData): Promise<Client> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/clients`, {
      method: 'POST',
      body: JSON.stringify(clientData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear cliente');
    }
    return response.json();
  }

  static async update(id: number, clientData: Partial<CreateClientData>): Promise<Client> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(clientData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar cliente');
    }
    return response.json();
  }
}

  export class ProviderService {
  static async getAll(): Promise<Provider[]> {
    
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/providers`);
      

      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Providers error response:', errorText);
        throw new Error(`Error al obtener proveedores: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // El backend devuelve los datos en formato: {count: X, data: [...]}
      const providers = Array.isArray(data) ? data : (data.data || data.providers || []);
      
      return providers;
    } catch (error) {
      console.error('💥 Error in getAll providers:', error);
      throw error;
    }
  }

  static async getById(id: number): Promise<Provider> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/providers/${id}`);
    if (!response.ok) {
      throw new Error('Error al obtener proveedor');
    }
    return response.json();
  }

  static async create(providerData: CreateProviderData): Promise<Provider> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/providers`, {
      method: 'POST',
      body: JSON.stringify(providerData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear proveedor');
    }
    return response.json();
  }

  static async update(id: number, providerData: Partial<CreateProviderData>): Promise<Provider> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/providers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(providerData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar proveedor');
    }
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/providers/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar proveedor');
    }
  }
}

export type MediaType = 'slider' | 'card' | 'logo' | 'gallery' | 'banner' | 'background';

export interface Media {
  id: number;
  type: MediaType;
  title?: string;
  description?: string;
  // Referencia guardada en la base (el bucket es privado, no abre sola): usar `view_url ?? url` para mostrar.
  url: string;
  // URL firmada (la API la manda en cada lectura, vence a las 6 h). Nunca se guarda ni se reenvía.
  view_url?: string | null;
  order?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateMediaData {
  file: File;
  type: MediaType;
  title?: string;
  description?: string;
  order?: number;
}

export interface UpdateMediaData {
  file?: File;
  title?: string;
  description?: string;
  order?: number;
  is_active?: boolean;
}

// Avisa que cambió el contenido del sitio público para que se regenere al instante (FLOWS.md §90 Etapa 7). Va al
// propio Next (/site-revalidate), que verifica el permiso contra la API. Agrupa guardados seguidos («Cargar para
// editar» da de alta varios) y nunca tira: si falla, el sitio se regenera igual a los 5 minutos.
let siteRevalidateTimer: ReturnType<typeof setTimeout> | null = null;
export function requestSiteRevalidation(): void {
  if (typeof window === 'undefined') return;
  if (siteRevalidateTimer) clearTimeout(siteRevalidateTimer);
  siteRevalidateTimer = setTimeout(() => {
    siteRevalidateTimer = null;
    const token = TokenManager.getToken();
    if (!token) return;
    fetch('/site-revalidate', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
  }, 400);
}

export class MediaService {
  static async getAll(): Promise<Media[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/media`);
    if (!response.ok) throw new Error('Error al obtener archivos multimedia');
    const data = await response.json();
    return Array.isArray(data) ? data : (data.data || []);
  }

  static async getByType(type: MediaType): Promise<Media[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/media/type/${type}`);
    if (!response.ok) throw new Error('Error al obtener archivos multimedia');
    const data = await response.json();
    return Array.isArray(data) ? data : (data.data || []);
  }

  static async getById(id: number): Promise<Media> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/media/${id}`);
    if (!response.ok) throw new Error('Error al obtener el archivo');
    const data = await response.json();
    return data.data || data;
  }

  static async upload(mediaData: CreateMediaData): Promise<Media> {
    const formData = new FormData();
    formData.append('file', mediaData.file);
    formData.append('type', mediaData.type);
    if (mediaData.title) formData.append('title', mediaData.title);
    if (mediaData.description) formData.append('description', mediaData.description);
    if (mediaData.order !== undefined) formData.append('order', String(mediaData.order));

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/media/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al subir el archivo');
    }
    requestSiteRevalidation();
    const data = await response.json();
    return data.data || data;
  }

  static async update(id: number, mediaData: UpdateMediaData): Promise<Media> {
    const formData = new FormData();
    if (mediaData.file) formData.append('file', mediaData.file);
    if (mediaData.title !== undefined) formData.append('title', mediaData.title);
    if (mediaData.description !== undefined) formData.append('description', mediaData.description);
    if (mediaData.order !== undefined) formData.append('order', String(mediaData.order));
    if (mediaData.is_active !== undefined) formData.append('is_active', String(mediaData.is_active));

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/media/${id}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar el archivo');
    }
    requestSiteRevalidation();
    const data = await response.json();
    return data.data || data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/media/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar el archivo');
    }
    requestSiteRevalidation();
  }

  static async reorder(orderedIds: number[]): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/media/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al reordenar');
    }
    requestSiteRevalidation();
  }
}

// ==================== RRHH MODULE ====================

export interface Plant {
  id: number;
  name: string;
  address?: string;
  client_id?: number;
  is_active: boolean;
  notes?: string;
  client?: { id: number; razonSocial: string };
  createdAt: string;
}

// Bolsa de horas presupuestadas por rubro en un proyecto — budget_item_type_id null es la bolsa
// "Generales" (horas cargadas sin rubro). Reemplaza al viejo Project.budgeted_hours (un total
// único, sin desglose).
export interface HourBucket {
  budget_item_type_id: number | null;
  item_type_name: string;
  budgeted_hours: number;
  // Total consumido = horas de empleados + horas manuales (FLOWS.md §56).
  consumed_hours: number;
  // La parte manual de consumed_hours, para mostrar el desglose. Sin budgets_read el backend no manda budgeted_hours.
  consumed_hours_manual?: number;
  // Desglose de las horas de EMPLEADOS en horas reales (FLOWS.md §102): simples, al 50% y al 100% (las manuales no entran). consumed_hours las pondera: simples + 1,5 x 50% + 2 x 100%.
  consumed_hours_simple?: number;
  consumed_hours_ot50?: number;
  consumed_hours_ot100?: number;
  // false = el rubro no suma al total de horas del proyecto (ni lo presupuestado ni lo consumido); sigue teniendo su barra. Ausente = suma.
  counts_in_total?: boolean;
}

// Vehículo utilizado en un proyecto según las horas aprobadas de Carga de Horas (FLOWS.md §118).
export interface VehicleUsage {
  vehicle: { id: number; brand: string | null; model: string | null; plate: string; type: string; deleted: boolean };
  // Horas de USO del vehículo: si dos empleados cargan el mismo a la misma hora, cuentan una sola vez.
  hours: number;
  days: number;
  first_date: string;
  last_date: string;
  projects: { id: number; code: string }[];
}

export interface Project {
  id: number;
  name: string;
  code: string;
  client_id: number;
  plant_id?: number;
  parent_id?: number;
  // Adicional: proyecto urgente con código A-AAAA-NNN, con o sin padre (módulo Adicionales).
  is_additional?: boolean;
  description?: string;
  hour_buckets?: HourBucket[];
  budgeted_hours_own?: number;
  budgeted_hours_total?: number;
  consumed_hours_own?: number;
  consumed_hours_total?: number;
  // Solo en el detalle. `_total` incluye a los adicionales; la ficha de un adicional trae solo `_own`.
  vehicle_usage_own?: VehicleUsage[];
  vehicle_usage_total?: VehicleUsage[];
  consumed_cost_labor?: number;
  status: 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';
  start_date?: string;
  end_date?: string;
  notes?: string;
  client?: { id: number; razonSocial: string };
  plant?: { id: number; name: string };
  parent?: { id: number; name: string; code: string };
  subprojects?: (Project & { consumed_hours_own?: number })[];
  subproject_count?: number;
  budget?: Budget;
  // PC del cliente del presupuesto del proyecto (FLOWS.md §87). No se gatea por budgets_read; un adicional → null.
  // `files`: pliego de la PC (FLOWS.md §91), se abre con el visor desde el listado y el detalle.
  quote_request?: { id: number; number: string; client_quote_number: string | null; files?: ProjectQuoteRequestFile[] } | null;
  supervisors?: { id: number; name: string; lastname: string }[];
  createdAt: string;
}

export interface ProjectQuoteRequestFile {
  id: number;
  file_url: string;
  file_name: string | null;
  mime_type: string | null;
}

export interface CreateProjectData {
  name: string;
  code?: string;
  client_id: number;
  plant_id?: number;
  description?: string;
  status?: 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';
  start_date?: string;
  end_date?: string;
  notes?: string;
}

export interface WorkDayLog {
  id?: number;
  project_id: number;
  date: string;
  day_name: string;
  start_time?: string | null;
  end_time?: string | null;
  computed_start_time?: string | null;
  computed_end_time?: string | null;
  suspension_reason?: string | null;
  suspended_by?: string | null;
  observations?: string | null;
  is_saved: boolean;
  is_holiday?: boolean;
  holiday_name?: string | null;
}

export interface WorkDayLogWeek {
  week_start: string;
  week_end: string;
  days: WorkDayLog[];
}

export interface Category {
  id: number;
  name: string;
  guild_hourly_rate: number;
  guild_id?: number;
  guild?: Guild;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmployeeSize {
  id: number;
  employee_id: number;
  epp_item_id: number;
  size: string;
  eppItem?: EppItem;
}

export interface Employee {
  id: number;
  name: string;
  lastname: string;
  dni: string;
  cuil: string;
  address?: string;
  birth_date?: string;
  phone?: string;
  email?: string;
  position?: string;
  hire_date: string;
  termination_date?: string;
  status: 'active' | 'inactive' | 'vacation' | 'medical_leave';
  // Ausentes cuando el usuario no tiene employee_salaries_read — el backend borra estos campos
  // antes de serializar (ver api_conmomet/controllers/employeeController.js#stripSalaryFields).
  hourly_rate?: number;
  pay_type: 'hourly' | 'monthly' | 'biweekly_fixed';
  monthly_salary?: number;
  user_id?: number;
  category_id?: number | null;
  notes?: string;
  sizes?: EmployeeSize[];
  vacation_days_override?: number | null;
  user?: { id: number; email: string; name: string; lastname: string };
  // Solo para quien tiene candidates_read (FLOWS.md §62).
  origin_candidate?: { id: number; name: string; lastname: string; converted_at?: string | null } | null;
  category?: Omit<Category, 'guild_hourly_rate'> & { guild_hourly_rate?: number };
  invitation_status?: 'pending' | 'expired' | null;
  createdAt: string;
}

export interface CreateEmployeeData {
  name: string;
  lastname: string;
  dni: string;
  cuil: string;
  address?: string;
  birth_date?: string;
  phone?: string;
  email?: string;
  position?: string;
  hire_date: string;
  hourly_rate: number;
  pay_type?: string;
  monthly_salary?: number;
  user_id?: number;
  category_id?: number | null;
  notes?: string;
  vacation_days_override?: number | null;
  // Alta desde un postulante (FLOWS.md §62): el backend lo convierte en una sola transacción.
  candidate_id?: number;
}

export interface LeaveRequest {
  id: number;
  employee_id: number;
  leave_type: 'vacation' | 'medical_leave' | 'justified' | 'other';
  start_date: string;
  end_date: string;
  total_days: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  notes?: string;
  document_url?: string;
  document_key?: string;
  document_name?: string;
  requested_by?: number;
  approved_by?: number;
  approved_at?: string;
  createdAt: string;
  updatedAt: string;
  employee?: Employee;
}

export interface LeaveBalance {
  corresponding_days: number;
  used_days: number;
  balance: number;
  // De dónde salen los días correspondientes (FLOWS.md §55). Opcional: respuestas viejas no lo traen.
  entitlement?: {
    is_override: boolean;     // días cargados a mano en el legajo
    is_proportional: boolean; // ingresó este año y no llega a la mitad de los días hábiles
    full_days: number;        // lo que le correspondería por antigüedad, año completo
    worked_days: number;
    year_workdays: number;
    required_days: number;
  };
}

export interface TimeEntry {
  id: number;
  employee_id: number;
  project_id?: number;
  plant_id?: number;
  date: string;
  check_in: string;
  check_out: string;
  regular_hours: number;
  overtime_50_hours: number;
  overtime_100_hours: number;
  is_late: boolean;
  notes?: string;
  registered_by: number;
  approved_by?: number;
  approved_at?: string;
  status: 'pending' | 'approved' | 'voided';
  voided_by?: number;
  voided_at?: string;
  void_reason?: string;
  employee?: { id: number; name: string; lastname: string; pay_type?: string };
  plant?: { id: number; name: string };
  project?: { id: number; name: string; code: string };
  registeredBy?: { id: number; name: string; lastname: string };
  approvedBy?: { id: number; name: string; lastname: string };
  createdAt: string;
  concept_id?: number;
  concept?: PayrollConcept;
  is_plant_hours?: boolean;
  generates_oca?: boolean;
  supervisor_id?: number;
  vehicle_id?: number;
  oca_id?: number;
  supervisor?: { id: number; name: string; lastname: string };
  vehicle?: { id: number; brand: string; model: string; plate: string; type: string };
  oca?: { id: number; number: string; type: string; status: string };
  // Rubro de PROYECTO (Montaje, Construcción, etc.) para la bolsa de horas del proyecto — NO es
  // el concepto de liquidación (concept_id/PayrollConcept). Opcional: sin rubro, cuenta para la
  // bolsa "Generales" del proyecto.
  budget_item_type_id?: number;
  projectItemType?: BudgetItemType;
}

export interface CreateTimeEntryData {
  employee_ids: number[];
  project_id?: number;
  plant_id?: number;
  date: string;
  check_in: string;
  check_out: string;
  concept_id?: number;
  overtime_50_hours?: number;
  overtime_100_hours?: number;
  is_late?: boolean;
  // Llegada tarde de un mensualizado o quincenal: además crea la falta parcial en Presentismo.
  late_hours?: number;
  late_justified?: boolean;
  notes?: string;
  is_plant_hours?: boolean;
  generates_oca?: boolean;
  supervisor_id?: number;
  vehicle_id?: number;
  budget_item_type_id?: number;
}

// Plant Service
export class PlantService {
  static async getAll(): Promise<Plant[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants`);
    if (!response.ok) throw new Error('Error al obtener plantas');
    const data = await response.json();
    return data.data || [];
  }

  static async create(plantData: Partial<Plant>): Promise<Plant> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants`, {
      method: 'POST',
      body: JSON.stringify(plantData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear planta');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async update(id: number, plantData: Partial<Plant>): Promise<Plant> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants/${id}`, {
      method: 'PUT',
      body: JSON.stringify(plantData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar planta');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar planta');
    }
  }
}

// Employee Service
export class EmployeeService {
  static async getAll(status?: string, include_inactive?: boolean): Promise<Employee[]> {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (include_inactive) params.append('include_inactive', 'true');
    const url = params.toString() ? `${API_BASE_URL}/employees?${params}` : `${API_BASE_URL}/employees`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener empleados');
    const data = await response.json();
    return data.data || [];
  }

  static async getById(id: number): Promise<Employee> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employees/${id}`);
    if (!response.ok) throw new Error('Error al obtener empleado');
    const data = await response.json();
    return data.data || data;
  }

  static async create(employeeData: CreateEmployeeData): Promise<Employee> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employees`, {
      method: 'POST',
      body: JSON.stringify(employeeData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear empleado');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async update(id: number, employeeData: Partial<CreateEmployeeData>): Promise<Employee> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(employeeData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar empleado');
    }
    const data = await response.json();
    return data.data || data;
  }
}

// Employee Invitation Service (admin, autenticado)
export interface EmployeeInvitationStatus {
  id: number;
  status: 'pending' | 'expired';
  channel: 'email' | 'whatsapp';
  expires_at: string;
  createdAt: string;
}

export interface InviteResult {
  invitation: { id: number; expires_at: string; channel: 'email' | 'whatsapp' };
  invite_link: string;
  email_sent: boolean;
  test_mode: boolean;
  contact_used: string;
  whatsapp_contact: string | null;
}

export class EmployeeInvitationService {
  static async getStatus(employeeId: number): Promise<EmployeeInvitationStatus | null> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employees/${employeeId}/invitation`);
    if (!response.ok) throw new Error('Error al consultar la invitación');
    const data = await response.json();
    return data.data;
  }

  static async invite(employeeId: number, payload: { channel: 'email' | 'whatsapp'; contact: string }): Promise<InviteResult> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employees/${employeeId}/invite`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al invitar al empleado');
    }
    const data = await response.json();
    return data.data;
  }
}

// Public Invitation Service (sin sesión — usado por el formulario público de aceptación)
export class PublicInvitationService {
  static async validate(token: string): Promise<{ employeeName: string; employeeLastname: string }> {
    const response = await fetch(`${API_BASE_URL}/public/invitations/${token}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Invitación inválida.');
    }
    const data = await response.json();
    return data.data;
  }

  static async accept(token: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/public/invitations/${token}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'No se pudo crear tu usuario.');
    }
    return response.json();
  }
}

export class ProjectService {
  static async getAll(params?: { client_id?: number; status?: string; plant_id?: number; include_children?: boolean; without_budget?: boolean; is_additional?: boolean; q?: string; include_closed?: boolean }): Promise<Project[]> {
    let url = `${API_BASE_URL}/projects`;
    if (params) {
      const qs = new URLSearchParams();
      if (params.client_id) qs.append('client_id', params.client_id.toString());
      if (params.status) qs.append('status', params.status);
      if (params.plant_id) qs.append('plant_id', params.plant_id.toString());
      if (params.include_children) qs.append('include_children', 'true');
      if (params.without_budget) qs.append('without_budget', 'true');
      if (params.is_additional !== undefined) qs.append('is_additional', String(params.is_additional));
      if (params.q) qs.append('q', params.q);
      if (params.include_closed) qs.append('include_closed', 'true');
      if (qs.toString()) url += `?${qs.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener proyectos');
    const data = await response.json();
    return data.data || data;
  }

  static async getById(id: number): Promise<Project> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects/${id}`);
    if (!response.ok) throw new Error('Error al obtener proyecto');
    const data = await response.json();
    return data.data || data;
  }

  static async create(projectData: CreateProjectData): Promise<Project> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      body: JSON.stringify(projectData),
    });
    if (!response.ok) throw new Error('Error al crear proyecto');
    const data = await response.json();
    return data.data || data;
  }

  static async update(id: number, projectData: Partial<CreateProjectData>): Promise<Project> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(projectData),
    });
    if (!response.ok) throw new Error('Error al actualizar proyecto');
    const data = await response.json();
    return data.data || data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Error al eliminar proyecto');
  }

  static async getSupervisors(id: number): Promise<ClientSupervisor[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects/${id}/supervisors`);
    if (!response.ok) throw new Error('Error al obtener los supervisores del proyecto');
    const data = await response.json();
    return data.data || [];
  }

  static async syncSupervisors(id: number, supervisorIds: number[]): Promise<ClientSupervisor[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects/${id}/supervisors`, {
      method: 'PUT',
      body: JSON.stringify({ supervisor_ids: supervisorIds }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al sincronizar los supervisores del proyecto');
    }
    const data = await response.json();
    return data.data || [];
  }

  static async getWorkDayLogs(id: number, weekStart?: string): Promise<{ week_start: string; week_end: string; days: WorkDayLog[] }> {
    let url = `${API_BASE_URL}/projects/${id}/work-day-logs`;
    if (weekStart) url += `?week_start=${encodeURIComponent(weekStart)}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener la planilla diaria');
    const data = await response.json();
    return data.data;
  }

  static async getWorkDayLogsAll(id: number, from?: string, to?: string): Promise<WorkDayLogWeek[]> {
    const params = new URLSearchParams();
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects/${id}/work-day-logs/all${qs}`);
    if (!response.ok) throw new Error('Error al obtener las planillas del proyecto');
    const data = await response.json();
    return data.data || [];
  }

  static async saveWorkDayLogs(id: number, entries: Partial<WorkDayLog>[]): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects/${id}/work-day-logs`, {
      method: 'PUT',
      body: JSON.stringify({ entries }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al guardar la planilla diaria');
    }
  }
}

// Rubros de Presupuesto (antes "BudgetCategory" — renombrado para no confundir con
// la Categoría gremial/CCT de empleados, que es un concepto distinto)
export interface BudgetItemType {
  id: number;
  name: string;
  // 'days': rubro que se carga y cotiza en días; cada día equivale a 9 hs en la bolsa del proyecto.
  unit_type: 'hours' | 'units' | 'days';
  unit_label: string;
  display_order: number;
  is_active: boolean;
  // false = las horas de este rubro tienen su propia barra pero NO suman al total de horas del proyecto (ej: grúa, FLOWS.md §101). Los rubros de siempre suman.
  counts_in_project_total?: boolean;
}

export interface CreateBudgetItemTypeData {
  name: string;
  // 'days': rubro que se carga y cotiza en días; cada día equivale a 9 hs en la bolsa del proyecto.
  unit_type: 'hours' | 'units' | 'days';
  unit_label?: string;
  display_order?: number;
  is_active?: boolean;
  counts_in_project_total?: boolean;
}

export class BudgetItemTypeService {
  static async getAll(isActive?: boolean): Promise<BudgetItemType[]> {
    let url = `${API_BASE_URL}/budget-item-types`;
    if (isActive !== undefined) url += `?is_active=${isActive}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener rubros de presupuesto');
    const data = await response.json();
    return data.data || [];
  }

  static async create(body: CreateBudgetItemTypeData): Promise<BudgetItemType> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budget-item-types`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear rubro de presupuesto');
    }
    const data = await response.json();
    return data.data;
  }

  static async update(id: number, body: Partial<CreateBudgetItemTypeData>): Promise<BudgetItemType> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budget-item-types/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar rubro de presupuesto');
    }
    const data = await response.json();
    return data.data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budget-item-types/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar rubro de presupuesto');
    }
  }
}

// Unidades de Medida (para las líneas de materiales de un Presupuesto)
export interface MaterialUnit {
  id: number;
  label: string;
  display_order: number;
  is_active: boolean;
}

export interface CreateMaterialUnitData {
  label: string;
  display_order?: number;
  is_active?: boolean;
}

export class MaterialUnitService {
  static async getAll(isActive?: boolean): Promise<MaterialUnit[]> {
    let url = `${API_BASE_URL}/material-units`;
    if (isActive !== undefined) url += `?is_active=${isActive}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener unidades de medida');
    const data = await response.json();
    return data.data || [];
  }

  static async create(body: CreateMaterialUnitData): Promise<MaterialUnit> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/material-units`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear unidad de medida');
    }
    const data = await response.json();
    return data.data;
  }

  static async update(id: number, body: Partial<CreateMaterialUnitData>): Promise<MaterialUnit> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/material-units/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar unidad de medida');
    }
    const data = await response.json();
    return data.data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/material-units/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar unidad de medida');
    }
  }
}

// Pañol — Tipos de Herramienta (catálogo chico, alta rápida inline) y Herramientas
export interface ToolType {
  id: number;
  name: string;
  is_active: boolean;
}

export interface CreateToolTypeData {
  name: string;
  is_active?: boolean;
}

export class ToolTypeService {
  static async getAll(isActive?: boolean): Promise<ToolType[]> {
    let url = `${API_BASE_URL}/tool-types`;
    if (isActive !== undefined) url += `?is_active=${isActive}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener tipos de herramienta');
    const data = await response.json();
    return data.data || [];
  }

  static async create(body: CreateToolTypeData): Promise<ToolType> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tool-types`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear tipo de herramienta');
    }
    const data = await response.json();
    return data.data;
  }

  static async update(id: number, body: Partial<CreateToolTypeData>): Promise<ToolType> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tool-types/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar tipo de herramienta');
    }
    const data = await response.json();
    return data.data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tool-types/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar tipo de herramienta');
    }
  }
}

export type ToolStatus = 'available' | 'reserved' | 'delivered' | 'in_repair' | 'retired' | 'lost';

export interface Tool {
  id: number;
  tool_type_id: number;
  toolType?: ToolType;
  name: string;
  reference_code: string;
  brand?: string | null;
  model?: string | null;
  serial_number?: string | null;
  status: ToolStatus;
  notes?: string | null;
  repair_responsible_id?: number | null;
  repairResponsible?: { id: number; name: string; lastname: string } | null;
}

export interface CreateToolData {
  tool_type_id: number;
  name: string;
  reference_code: string;
  brand?: string | null;
  model?: string | null;
  serial_number?: string | null;
  notes?: string | null;
}

// reference_code queda afuera a propósito: el backend nunca la acepta en el update (ver
// toolController.js#update) — no editable una vez creada la herramienta.
export type UpdateToolData = Partial<Omit<CreateToolData, 'reference_code'>>;

export interface ToolStatusLogEntry {
  id: number;
  tool_id: number;
  from_status?: string;
  to_status: string;
  changed_by: number;
  changed_at: string;
  notes?: string;
  changedByUser?: { id: number; name: string; lastname: string };
  responsible_employee_id?: number | null;
  responsibleEmployee?: { id: number; name: string; lastname: string } | null;
}

export class ToolService {
  static async getAll(params?: { tool_type_id?: number; status?: ToolStatus; q?: string; include_closed?: boolean }): Promise<Tool[]> {
    let url = `${API_BASE_URL}/tools`;
    if (params) {
      const qs = new URLSearchParams();
      if (params.tool_type_id) qs.append('tool_type_id', params.tool_type_id.toString());
      if (params.status) qs.append('status', params.status);
      if (params.q) qs.append('q', params.q);
      if (params.include_closed) qs.append('include_closed', 'true');
      if (qs.toString()) url += `?${qs.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener herramientas');
    const data = await response.json();
    return data.data || [];
  }

  static async getById(id: number): Promise<Tool> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tools/${id}`);
    if (!response.ok) throw new Error('Error al obtener la herramienta');
    const data = await response.json();
    return data.data;
  }

  static async create(body: CreateToolData): Promise<Tool> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tools`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear la herramienta');
    }
    const data = await response.json();
    return data.data;
  }

  static async update(id: number, body: UpdateToolData): Promise<Tool> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tools/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar la herramienta');
    }
    const data = await response.json();
    return data.data;
  }

  static async changeStatus(id: number, status: ToolStatus, notes?: string, responsibleEmployeeId?: number): Promise<Tool> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tools/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes, responsible_employee_id: responsibleEmployeeId }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al cambiar el estado');
    }
    const data = await response.json();
    return data.data;
  }

  static async getStatusHistory(id: number): Promise<ToolStatusLogEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tools/${id}/status-history`);
    if (!response.ok) throw new Error('Error al obtener el historial de estados');
    const data = await response.json();
    return data.data || [];
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/tools/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar la herramienta');
    }
  }
}

// Presupuestos / Cotizaciones
export type BudgetCurrency = 'ARS' | 'USD';

// Proveedor mínimo para el catálogo de materiales (ABM rápido, solo nombre). "Sin especificar"
// (is_system) aloja los costos sin proveedor y no se puede renombrar ni borrar.
export interface MaterialProvider {
  id: number;
  razonSocial: string;
  is_system: boolean;
}

// Precio de un Material con un Proveedor. cost null = el proveedor lo tiene pero sin precio
// cargado (o el usuario no tiene material_costs_read: el backend vacía cost/currency pero deja
// el proveedor, para que el nombre se siga viendo).
export interface MaterialProviderPrice {
  id?: number;
  material_id?: number;
  provider_id: number;
  provider?: MaterialProvider;
  cost: number | null;
  currency: BudgetCurrency | null;
  // Último cambio REAL del precio (el backend no toca la fila si cost/currency no cambiaron).
  // Base del label "Actualizado hace X" en la carga de materiales de un presupuesto (FLOWS.md §19c).
  updatedAt?: string;
}

// Catálogo de Materiales. Todo costo es por proveedor (providerPrices).
export interface Material {
  id: number;
  description: string;
  material_unit_id: number;
  materialUnit?: MaterialUnit;
  kg_per_meter?: number | null;
  providerPrices?: MaterialProviderPrice[];
  is_active: boolean;
}

export interface MaterialProviderPriceInput {
  provider_id: number;
  cost: number | null;
  currency: BudgetCurrency | null;
}

export interface CreateMaterialData {
  description: string;
  material_unit_id: number;
  kg_per_meter?: number | null;
  // Semántica de reemplazo: los proveedores ausentes se borran. Ignorado sin material_costs_read.
  provider_prices?: MaterialProviderPriceInput[];
  is_active?: boolean;
}

export interface MaterialImportRow {
  description: string;
  unit: string;
  provider: string;
  cost: number | null;
  currency: BudgetCurrency | null;
  kg_per_meter: number | null;
}

// Resultado por fila de POST /materials/import, con el costo efectivo guardado.
export interface MaterialImportCommitRow {
  material_id: number;
  material_unit_id: number;
  unit: string;
  provider_id: number;
  provider_name: string;
  cost: number | null;
  currency: BudgetCurrency | null;
}

export interface MaterialImportSummary {
  materials_created: number;
  units_created: number;
  providers_created: number;
  prices_updated: number;
}

// Registro de auditoría append-only del costo de un Material — nunca se edita ni se borra.
export interface MaterialCostHistoryEntry {
  id: number;
  material_id: number;
  provider_id?: number | null;
  provider?: MaterialProvider | null;
  cost: number;
  currency: BudgetCurrency;
  changed_by: number;
  changedBy?: { id: number; name: string; lastname: string };
  createdAt: string;
}

export class MaterialProviderService {
  static async getAll(): Promise<MaterialProvider[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/providers`);
    if (!response.ok) throw new Error('Error al obtener proveedores');
    const data = await response.json();
    return data.data || [];
  }

  // Find-or-create por nombre (case-insensitive): crear uno existente devuelve el existente.
  static async create(razonSocial: string): Promise<MaterialProvider> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/providers`, {
      method: 'POST',
      body: JSON.stringify({ razonSocial }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear proveedor');
    }
    const data = await response.json();
    return data.data;
  }

  static async update(id: number, razonSocial: string): Promise<MaterialProvider> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/providers/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ razonSocial }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar proveedor');
    }
    const data = await response.json();
    return data.data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/providers/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar proveedor');
    }
  }
}

export class MaterialService {
  static async getAll(params?: { q?: string; is_active?: boolean }): Promise<Material[]> {
    let url = `${API_BASE_URL}/materials`;
    if (params) {
      const qs = new URLSearchParams();
      if (params.q) qs.append('q', params.q);
      if (params.is_active !== undefined) qs.append('is_active', String(params.is_active));
      if (qs.toString()) url += `?${qs.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener materiales');
    const data = await response.json();
    return data.data || [];
  }

  static async create(body: CreateMaterialData): Promise<Material> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear material');
    }
    const data = await response.json();
    return data.data;
  }

  static async update(id: number, body: Partial<CreateMaterialData>): Promise<Material> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar material');
    }
    const data = await response.json();
    return data.data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar material');
    }
  }

  static async importPreview(file: File): Promise<MaterialImportRow[]> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/import-preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al importar el Excel de materiales');
    }
    const data = await response.json();
    return data.data || [];
  }

  // Confirma el import (catálogo y presupuesto) en una sola transacción: crea unidades,
  // proveedores, materiales y precios que falten.
  static async importCommit(rows: MaterialImportRow[]): Promise<{ data: MaterialImportCommitRow[]; summary: MaterialImportSummary }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/import`, {
      method: 'POST',
      body: JSON.stringify({ rows }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al importar materiales');
    }
    return response.json();
  }

  static async getCostHistory(materialId: number): Promise<MaterialCostHistoryEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/materials/${materialId}/cost-history`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al obtener el historial de costos');
    }
    const data = await response.json();
    return data.data || [];
  }
}

export interface BudgetLaborLine {
  id?: number;
  budget_id?: number;
  budget_item_type_id: number;
  itemType?: BudgetItemType;
  quantity: number;
  unit_price: number;
  currency?: BudgetCurrency | null;
  estimated_total?: number;
  // Horas por unidad cuando el rubro es por días (9) — null en rubros por horas/unidades y en
  // líneas viejas. Lo fija el backend; se guarda en la línea.
  hours_per_day?: number | null;
  // Descripción de la línea, para el Detalle de mano de obra.
  description?: string | null;
  // Horas cotizadas de la línea (en un rubro por días: días × 9). Lo calcula el backend.
  hours?: number;
  notes?: string;
  // Horas ya cargadas de este rubro en el proyecto vinculado — informativo, solo presente
  // cuando el presupuesto ya generó/está vinculado a un proyecto con horas reales.
  consumed_hours?: number;
}

export interface BudgetMaterialItem {
  id?: number;
  budget_id?: number;
  material_id?: number | null;
  material?: Material;
  // Proveedor del que se tomó el costo (visible aunque no se tenga material_costs_read).
  provider_id?: number | null;
  provider?: MaterialProvider | null;
  description: string;
  quantity: number;
  material_unit_id: number;
  materialUnit?: MaterialUnit;
  unit_price: number;
  currency?: BudgetCurrency | null;
  total_price?: number;
  // % de margen sobre material_cost_snapshot — unit_price se calcula desde acá en el backend,
  // no se carga directo. Presente solo si el usuario tiene budget_prices_read.
  margin_percent?: number;
  // Presentes solo si el usuario tiene material_costs_read (igual que los precios por proveedor del Material)
  material_cost_snapshot?: number | null;
  material_cost_currency?: BudgetCurrency | null;
  notes?: string;
  // SOLO frontend, no es columna ni viaja con efecto al backend: marca que el usuario tocó el
  // costo en esta sesión de edición, para distinguir "lo acabo de editar" de "quedó desactualizado
  // porque el pañol cambió" (FLOWS.md §19c). Se resetea solo al recargar el form desde el servidor.
  cost_edited?: boolean;
}

// Archivo externo de un presupuesto (FLOWS.md §97).
export interface BudgetAttachment {
  id: number;
  file_url: string;
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  createdAt: string;
  uploader?: { id: number; name: string; lastname: string } | null;
}

// Documento firmado por el cliente al aprobar un presupuesto (FLOWS.md §114). Puede haber varios y se suman con el presupuesto aprobado.
export interface BudgetApprovalFile {
  id: number;
  file_url: string;
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  createdAt: string;
  uploader?: { id: number; name: string; lastname: string } | null;
}

export interface Budget {
  id: number;
  // Solo con budget_prices_read.
  attachments?: BudgetAttachment[];
  // Mano de obra y materiales en un ítem cada uno al imprimir/exportar (FLOWS.md §97).
  unify_print_items?: boolean;
  number: string;
  title: string;
  client_id: number;
  plant_id?: number;
  currency: BudgetCurrency;
  status: 'draft' | 'sent' | 'approved' | 'rejected';
  parent_project_id?: number;
  existing_project_id?: number;
  project_id?: number;
  // HTML saneado con el formato del editor (FLOWS.md §110). Un texto que no empieza con una etiqueta es texto plano de antes del editor.
  description?: string;
  // Condiciones comerciales PROPUESTAS (FLOWS.md §110); la palabra final la tiene la OC del cliente. null = no definido.
  // advance_percent: 0 = sin anticipo. allows_adjustment: false = sin actualización, true = con actualización (adjustment_type obligatorio).
  advance_percent?: number | null;
  allows_adjustment?: boolean | null;
  adjustment_type?: AdjustmentType | null;
  adjustment_type_name?: string | null;
  adjustment_notes?: string | null;
  start_date?: string;
  end_date?: string;
  validity_days?: number;
  notes?: string;
  // N° de OT libre que asigna el cliente — solo para rastreo, sin gating de permisos.
  work_order_number?: string | null;
  // N° con el que el CLIENTE identifica este presupuesto (el que referencian sus OC) — texto libre.
  // Distinto de quoteRequest.client_quote_number, que identifica el pedido. FLOWS.md §79.
  client_budget_number?: string | null;
  // Bonificación % post-presentación, discriminada mano de obra / material — presentes solo
  // si el usuario tiene budget_prices_read (ver FLOWS.md).
  labor_discount_percent?: number;
  material_discount_percent?: number;
  sent_at?: string;
  approved_at?: string;
  rejected_at?: string;
  rejection_reason?: string;
  approved_by?: number;
  // LEGADO (el documento firmado de antes de §114): usar `approval_files`.
  approved_document_url?: string;
  // Documentos firmados por el cliente (FLOWS.md §114).
  approval_files?: BudgetApprovalFile[];
  approved_by_supervisor_id?: number;
  created_by: number;
  // Pedido de Cotización que originó este presupuesto (opcional — ver utils/api.ts#QuoteRequest)
  quote_request_id?: number | null;
  // Control de concurrencia optimista (ver FLOWS.md §35): se manda tal cual se recibió en el
  // próximo PUT. last_edited_by/last_edited_at son para el aviso de "Juan Pérez guardó cambios".
  revision: number;
  last_edited_by?: { id: number; name: string; lastname: string } | null;
  last_edited_at?: string | null;
  client?: { id: number; razonSocial: string };
  plant?: { id: number; name: string };
  parentProject?: { id: number; name: string; code: string };
  existingProject?: { id: number; name: string; code: string };
  project?: { id: number; name: string; code: string; is_additional?: boolean; parent?: { id: number; name: string; code: string } };
  createdBy?: { id: number; name: string; lastname: string };
  approvedBy?: { id: number; name: string; lastname: string };
  // Quien envió el presupuesto: responsable de conseguir la respuesta del cliente (FLOWS.md §51).
  // No es approvedBy (quién cargó la aprobación) ni approvedBySupervisor (el contacto del cliente).
  followup_user_id?: number | null;
  followupUser?: { id: number; name: string; lastname: string } | null;
  // Contacto externo del cliente que aprobó — distinto de approvedBy (usuario interno)
  approvedBySupervisor?: { id: number; name: string; lastname: string; email?: string; phone?: string };
  // El N° de cotización del cliente vive en la PC, no acá — el presupuesto lo lee a través de
  // esta relación (ver FLOWS.md flujo 27).
  // `assigned_to_me` lo calcula el backend desde los responsables del PC (withTotals) — llega
  // como booleano, no viene la lista de responsables.
  // Solo en presupuestos aprobados y para quien tiene invoices_read (chip en el listado).
  billing_status?: { status: BillingStatus; has_pending_payment: boolean; has_balance: boolean };
  quoteRequest?: {
    id: number;
    number: string;
    client_quote_number?: string | null;
    due_date: string;
    status: string;
    assigned_to_me?: boolean;
    // Pliego adjunto del PC — solo viene si el usuario tiene acceso al PC (asignado o con
    // quote_requests_read).
    files?: { id: number; file_url: string; file_name?: string; size_bytes?: number }[];
  };
  laborLines?: BudgetLaborLine[];
  materialItems?: BudgetMaterialItem[];
  totals_by_currency?: Record<BudgetCurrency, number>;
  // Subtotal bruto de materiales (sin bonificación). Siempre viene; es lo que ve quien no tiene
  // budget_prices_read, que no recibe totals_by_currency (incluye mano de obra).
  materials_totals_by_currency?: Record<BudgetCurrency, number>;
  createdAt: string;
}

export interface CreateBudgetData {
  title: string;
  client_id?: number;
  plant_id?: number;
  currency?: BudgetCurrency;
  parent_project_id?: number;
  existing_project_id?: number;
  description?: string;
  // Condiciones comerciales propuestas; null = no definido. Ver Budget.
  advance_percent?: number | null;
  allows_adjustment?: boolean | null;
  adjustment_type?: AdjustmentType | null;
  adjustment_notes?: string | null;
  start_date?: string;
  end_date?: string;
  validity_days?: number;
  notes?: string;
  work_order_number?: string | null;
  quote_request_id?: number;
  // Obligatorio en PUT /budgets/:id (ver BudgetService.update) — opcional acá porque create no
  // lo usa (un presupuesto nuevo nace en revision 0 sin necesidad de mandarla).
  revision?: number;
  laborLines?: BudgetLaborLine[];
  materialItems?: BudgetMaterialItem[];
}

// Línea afectada en un cambio de mano de obra/materiales dentro del historial — ver
// api_conmomet/helpers/budgetAuditDescribe.js (es el mismo objeto que escribe el backend).
// unit_price/currency/estimated_total (mano de obra) y material_cost_snapshot/
// material_cost_currency (materiales) pueden faltar: el backend los pela sin el permiso
// correspondiente (ver BudgetHistoryEntry).
export interface BudgetHistoryLine {
  description?: string | null;
  item_type?: string | null;
  quantity: number;
  material_unit?: string | null;
  provider?: string | null;
  unit_price?: number | null;
  currency?: BudgetCurrency | null;
  estimated_total?: number | null;
  total_price?: number | null;
  margin_percent?: number | null;
  material_cost_snapshot?: number | null;
  material_cost_currency?: BudgetCurrency | null;
}

export interface BudgetHistoryLinesContext {
  revision: number;
  added: BudgetHistoryLine[];
  removed: BudgetHistoryLine[];
  changed: { before: BudgetHistoryLine; after: BudgetHistoryLine }[];
}

export interface BudgetHistoryFieldsContext {
  revision: number;
  changes: { field: string; before: unknown; after: unknown }[];
}

// Una fila de AuditLogs ya pelada por permiso (ver GET /budgets/:id/history y
// helpers/budgetTotals.js#peelAuditContext) — `context` es null cuando el campo entero está
// gateado (totals_by_currency/discount_percent sin budget_prices_read) y el actor no lo puede
// ver, no cuando el backend no guardó nada.
export interface BudgetHistoryEntry {
  id: number;
  action: 'create' | 'update' | 'delete';
  field_changed: 'fields' | 'labor_lines' | 'material_items' | 'status' | 'totals_by_currency' | 'discount_percent' | string | null;
  previous_value: string | null;
  new_value: string | null;
  notes: string | null;
  context: BudgetHistoryLinesContext | BudgetHistoryFieldsContext | Record<string, unknown> | null;
  actor: { id: number; name: string; lastname: string } | null;
  at: string;
}

export interface BudgetMaterialImportRow {
  description: string;
  quantity: number;
  unit: string;
  provider: string;
  // Costo real del material (lo que sale comprarlo) — nunca el precio al cliente. null si el
  // archivo no lo trae.
  cost: number | null;
  currency: BudgetCurrency | null;
  kg_per_meter: number | null;
  total_price: number;
}

export class BudgetService {
  static async getAll(params?: { status?: string; client_id?: number; q?: string; awaiting_response_for_me?: boolean; include_closed?: boolean }): Promise<Budget[]> {
    let url = `${API_BASE_URL}/budgets`;
    if (params) {
      const qs = new URLSearchParams();
      if (params.status) qs.append('status', params.status);
      if (params.client_id) qs.append('client_id', params.client_id.toString());
      if (params.q) qs.append('q', params.q);
      if (params.awaiting_response_for_me) qs.append('awaiting_response_for_me', 'true');
      if (params.include_closed) qs.append('include_closed', 'true');
      if (qs.toString()) url += `?${qs.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener presupuestos');
    const data = await response.json();
    return data.data || [];
  }

  static async getById(id: number): Promise<Budget> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}`);
    if (!response.ok) throw new Error('Error al obtener presupuesto');
    const data = await response.json();
    return data.data;
  }

  static async create(body: CreateBudgetData): Promise<Budget> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear presupuesto');
    }
    const data = await response.json();
    return data.data;
  }

  static async update(id: number, body: Partial<CreateBudgetData>): Promise<Budget> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      if (response.status === 409 && error.error === 'budget_stale') {
        throw new ConflictError(error.message || 'Otro usuario guardó cambios en este presupuesto.', {
          reason: 'budget_stale',
          current_revision: error.current_revision,
          last_edited_by: error.last_edited_by || null,
          last_edited_at: error.last_edited_at || null,
        });
      }
      if (response.status === 409 && error.error === 'budget_locked') {
        throw new ConflictError(error.message || 'Otro usuario tiene este presupuesto en edición.', {
          reason: 'budget_locked',
          locked_by: error.locked_by || null,
        });
      }
      throw new Error(error.error || 'Error al actualizar presupuesto');
    }
    const data = await response.json();
    return data.data;
  }

  // Candado de edición (ver FLOWS.md §35) — llamado al abrir "Editar", cada 30s mientras sigue
  // abierto, y con { release: true } al cerrarlo/desmontar. Sin TTL a propósito (por ahora):
  // `locked_by` viene no-null hasta que quien lo tiene libera (guarda o cierra), no por
  // inactividad.
  static async editSession(id: number, options?: { release?: boolean }): Promise<{
    revision: number;
    last_edited_by: { id: number; name: string; lastname: string } | null;
    last_edited_at: string | null;
    locked_by: { user_id: number; name: string; lastname: string; since: string } | null;
  }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/edit-session`, {
      method: 'PUT',
      body: JSON.stringify(options || {}),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al registrar la sesión de edición');
    }
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar presupuesto');
    }
  }

  // Con `files` (documentos firmados, varios) al aprobar, o al volver a aprobar uno ya aprobado para sumar más. Devuelve los avisos de lo que no se pudo subir.
  static async changeStatus(id: number, status: string, options?: { rejection_reason?: string; files?: File[]; approved_by_supervisor_id?: number; client_budget_number?: string }): Promise<Budget & { warnings: string[] }> {
    const formData = new FormData();
    formData.append('status', status);
    if (options?.rejection_reason) formData.append('rejection_reason', options.rejection_reason);
    (options?.files || []).forEach((file) => formData.append('files', file));
    if (options?.approved_by_supervisor_id) formData.append('approved_by_supervisor_id', String(options.approved_by_supervisor_id));
    if (options?.client_budget_number?.trim()) formData.append('client_budget_number', options.client_budget_number.trim());

    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/status`, {
      method: 'PUT',
      headers: {
        // Dejar que fetch ponga el header Content-Type correcto para FormData
        'Content-Type': 'SKIP_MULTIPART_HEADER',
      },
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al cambiar el estado del presupuesto');
    }
    const data = await response.json();
    return { ...data.data, warnings: data.warnings || [] };
  }

  // Documentos firmados por el cliente (FLOWS.md §114): se suman (varios a la vez) y se borran con el presupuesto aprobado.
  static async addApprovalFiles(id: number, files: File[]): Promise<{ data: BudgetApprovalFile[]; warnings: string[] }> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/approval-files`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al subir los documentos');
    }
    const body = await response.json();
    return { data: body.data || [], warnings: body.warnings || [] };
  }

  static async removeApprovalFile(id: number, fileId: number): Promise<BudgetApprovalFile[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/approval-files/${fileId}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al borrar el documento');
    }
    return (await response.json()).data || [];
  }

  static async generateProject(id: number): Promise<Budget> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/generate-project`, {
      method: 'POST',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al generar el proyecto');
    }
    const data = await response.json();
    return data.data;
  }

  // quote_request_id no se copia solo del original: queda a criterio del usuario si el duplicado
  // sigue atado al mismo Pedido de Cotización (y por lo tanto hereda su N° de cotización del
  // cliente) o nace libre (ver FLOWS.md).
  static async duplicate(id: number, options?: { quote_request_id?: number }): Promise<Budget> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/duplicate`, {
      method: 'POST',
      body: JSON.stringify(options || {}),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al duplicar el presupuesto');
    }
    const data = await response.json();
    return data.data;
  }

  // N° de presupuesto del cliente cargado después de enviar (los anteriores y los enviados sin número).
  // Solo se carga si está vacío; en borrador se pide al enviar — ver FLOWS.md §79.
  static async setClientBudgetNumber(id: number, client_budget_number: string): Promise<Budget> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/client-budget-number`, {
      method: 'PUT',
      body: JSON.stringify({ client_budget_number }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al cargar el N° de presupuesto del cliente');
    }
    const data = await response.json();
    return data.data;
  }

  static async setPrintOptions(id: number, unify_print_items: boolean): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/print-options`, {
      method: 'PUT',
      body: JSON.stringify({ unify_print_items }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al guardar la opción de impresión');
    }
  }

  static async addAttachments(id: number, files: File[]): Promise<{ data: BudgetAttachment[]; warnings: string[] }> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/attachments`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al subir el archivo');
    }
    return response.json();
  }

  static async removeAttachment(id: number, attachmentId: number): Promise<BudgetAttachment[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/attachments/${attachmentId}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al borrar el archivo');
    }
    return (await response.json()).data;
  }

  // Bonificación post-presentación: separada de update porque solo se puede aplicar desde
  // "sent" en adelante (update general solo permite editar en "draft") — ver FLOWS.md.
  static async applyDiscount(id: number, labor_discount_percent: number, material_discount_percent: number): Promise<Budget> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/discount`, {
      method: 'PUT',
      body: JSON.stringify({ labor_discount_percent, material_discount_percent }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al aplicar la bonificación');
    }
    const data = await response.json();
    return data.data;
  }

  // Historial de cambios (ver FLOWS.md §35, Etapa 3). Deriva budgets_read, sin permiso nuevo
  // — visible aunque el presupuesto ya no esté en draft. beforeId pagina hacia atrás (cursor
  // por id), igual que ProjectLogService.
  static async getHistory(id: number, beforeId?: number): Promise<{ data: BudgetHistoryEntry[]; has_more: boolean }> {
    const qs = beforeId ? `?before_id=${beforeId}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/budgets/${id}/history${qs}`);
    if (!response.ok) throw new Error('Error al obtener el historial del presupuesto');
    return response.json();
  }

  static async importMaterials(file: File): Promise<BudgetMaterialImportRow[]> {
    const formData = new FormData();
    formData.append('file', file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/budgets/materials/import`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al importar el Excel de materiales');
    }
    const data = await response.json();
    return data.data || [];
  }
}

// Pedido de Cotización (PC) — paso previo opcional a un Presupuesto: documento que manda el
// cliente, vencimiento de presentación y responsables asignados. quote_request_id en Budget es
// nullable, así que un Presupuesto se sigue pudiendo crear sin pasar por acá (ver FLOWS.md).
export interface QuoteRequestFile {
  id: number;
  quote_request_id: number;
  file_url: string;
  file_name?: string;
  mime_type?: string;
  size_bytes?: number;
  uploaded_by: number;
  uploader?: { id: number; name: string; lastname: string };
  createdAt: string;
}

export interface QuoteRequest {
  id: number;
  // Código interno nuestro (PC-YYYY-NNN)
  number: string;
  // Número con el que el CLIENTE identifica su pedido. Texto libre (cada cliente usa su propia
  // nomenclatura) y obligatorio al cargar la PC. Los Presupuestos de esta PC lo leen de acá.
  client_quote_number?: string | null;
  title: string;
  client_id: number;
  plant_id?: number | null;
  description?: string;
  received_at?: string | null;
  due_date: string;
  status: 'pending' | 'in_progress' | 'pending_review' | 'quoted' | 'cancelled';
  notes?: string;
  created_by: number;
  client?: { id: number; razonSocial: string };
  plant?: { id: number; name: string };
  createdBy?: { id: number; name: string; lastname: string };
  assignees?: { id: number; name: string; lastname: string }[];
  files?: QuoteRequestFile[];
  budgets?: { id: number; number: string; status: string; title: string; created_by?: number; sent_at?: string | null; client_budget_number?: string | null }[];
  createdAt: string;
  // Cuándo salió la cotización al cliente (último presupuesto enviado y no rechazado) — reemplaza
  // al vencimiento en el chip una vez que el PC está cotizado.
  last_sent_at?: string | null;
  // Último comentario del ida y vuelta dirigido a MÍ (resuelto por el backend según el usuario
  // de la request) — liviano a propósito, para el aviso del tablero. El hilo completo se pide
  // aparte con getHistory().
  last_comment?: { comment: string; at: string; from: { name: string; lastname: string } } | null;
}

export interface CreateQuoteRequestData {
  title: string;
  client_quote_number: string;
  client_id: number;
  plant_id?: number | null;
  description?: string;
  received_at?: string | null;
  due_date: string;
  notes?: string;
  assignee_ids?: number[];
  files?: File[];
  // Mensaje dirigido a los destinatarios de ESTA operación puntual (alta o reasignación) — no
  // es lo mismo que `notes`, que son notas generales del pedido. Queda en la línea de tiempo
  // (ver FLOWS.md flujo 27g) y viaja en el push.
  comment?: string;
}

export interface QuoteRequestHistoryEntry {
  id: string;
  source: 'quote_request' | 'budget';
  event: 'assigned' | 'delivered' | 'returned' | 'reassigned' | 'cancelled' | 'reopened' | 'quoted'
    | 'budget_sent' | 'budget_approved' | 'budget_rejected';
  at: string;
  actor: { id: number; name: string; lastname: string } | null;
  recipients: { id: number; name: string; lastname: string }[];
  comment?: string | null;
  from_status?: string | null;
  to_status: string;
  budget: { id: number; number: string } | null;
}

export class QuoteRequestService {
  static async getAll(params?: { status?: string; client_id?: number; assigned_to_me?: boolean; q?: string; assignee_id?: number; due?: 'overdue' | 'due_soon'; include_closed?: boolean }): Promise<QuoteRequest[]> {
    let url = `${API_BASE_URL}/quote-requests`;
    if (params) {
      const qs = new URLSearchParams();
      if (params.status) qs.append('status', params.status);
      if (params.client_id) qs.append('client_id', params.client_id.toString());
      if (params.assigned_to_me) qs.append('assigned_to_me', 'true');
      if (params.q) qs.append('q', params.q);
      if (params.assignee_id) qs.append('assignee_id', params.assignee_id.toString());
      if (params.due) qs.append('due', params.due);
      if (params.include_closed) qs.append('include_closed', 'true');
      if (qs.toString()) url += `?${qs.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener pedidos de cotización');
    const data = await response.json();
    return data.data || [];
  }

  static async getById(id: number): Promise<QuoteRequest> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/quote-requests/${id}`);
    if (!response.ok) throw new Error('Error al obtener el pedido de cotización');
    const data = await response.json();
    return data.data;
  }

  private static buildFormData(body: Partial<CreateQuoteRequestData>): FormData {
    const formData = new FormData();
    if (body.title !== undefined) formData.append('title', body.title);
    if (body.client_quote_number !== undefined) formData.append('client_quote_number', body.client_quote_number);
    if (body.client_id !== undefined) formData.append('client_id', String(body.client_id));
    if (body.plant_id !== undefined) formData.append('plant_id', body.plant_id ? String(body.plant_id) : '');
    if (body.description !== undefined) formData.append('description', body.description || '');
    if (body.received_at !== undefined) formData.append('received_at', body.received_at || '');
    if (body.due_date !== undefined) formData.append('due_date', body.due_date);
    if (body.notes !== undefined) formData.append('notes', body.notes || '');
    if (body.assignee_ids !== undefined) formData.append('assignee_ids', JSON.stringify(body.assignee_ids));
    if (body.comment !== undefined) formData.append('comment', body.comment || '');
    (body.files || []).forEach((file) => formData.append('files', file));
    return formData;
  }

  static async create(body: CreateQuoteRequestData): Promise<QuoteRequest> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/quote-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: this.buildFormData(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear el pedido de cotización');
    }
    const data = await response.json();
    return data.data;
  }

  // Reemplazo total de responsables (no merge) — refleja el handoff explícito entre el
  // responsable y gerencia en cada paso. No acepta archivos: se suman aparte con addFiles.
  static async update(id: number, body: Omit<Partial<CreateQuoteRequestData>, 'files'>): Promise<QuoteRequest> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/quote-requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar el pedido de cotización');
    }
    const data = await response.json();
    return data.data;
  }

  static async changeStatus(id: number, status: QuoteRequest['status'], assigneeIds?: number[], comment?: string): Promise<QuoteRequest> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/quote-requests/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, assignee_ids: assigneeIds, comment }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al cambiar el estado del pedido de cotización');
    }
    const data = await response.json();
    return data.data;
  }

  // Línea de tiempo unificada PC + Presupuesto (ver FLOWS.md flujo 27g).
  static async getHistory(id: number): Promise<QuoteRequestHistoryEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/quote-requests/${id}/history`);
    if (!response.ok) throw new Error('Error al obtener el historial del pedido de cotización');
    const data = await response.json();
    return data.data || [];
  }

  static async addFiles(id: number, files: File[]): Promise<QuoteRequest> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/quote-requests/${id}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al subir archivos');
    }
    const data = await response.json();
    return data.data;
  }

  static async removeFile(id: number, fileId: number): Promise<QuoteRequest> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/quote-requests/${id}/files/${fileId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar el archivo');
    }
    const data = await response.json();
    return data.data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/quote-requests/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar el pedido de cotización');
    }
  }
}

// Tarifa por cliente y rubro de mano de obra (ej. "Hs Grúa" varía según el cliente) — valor
// actual + historial append-only, mismo patrón que Material/MaterialCostHistory. Montado bajo
// /clients: hereda el permiso de ruta clients_read/clients_write, y cada endpoint chequea
// budget_prices_read a mano (ver FLOWS.md).
export interface ClientItemRate {
  id: number;
  client_id: number;
  budget_item_type_id: number;
  itemType?: BudgetItemType;
  current_rate: number;
  currency: BudgetCurrency;
  updated_by: number;
  updatedAt: string;
}

export interface ClientItemRateHistoryEntry {
  id: number;
  client_id: number;
  budget_item_type_id: number;
  rate: number;
  currency: BudgetCurrency;
  changed_by: number;
  changedBy?: { id: number; name: string; lastname: string };
  createdAt: string;
}

export class ClientItemRateService {
  static async getAll(clientId: number): Promise<ClientItemRate[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/clients/${clientId}/item-rates`);
    if (!response.ok) throw new Error('Error al obtener tarifas del cliente');
    const data = await response.json();
    return data.data || [];
  }

  static async upsert(clientId: number, itemTypeId: number, current_rate: number, currency: BudgetCurrency): Promise<ClientItemRate> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/clients/${clientId}/item-rates/${itemTypeId}`, {
      method: 'PUT',
      body: JSON.stringify({ current_rate, currency }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al guardar la tarifa del cliente');
    }
    const data = await response.json();
    return data.data;
  }

  static async getHistory(clientId: number, itemTypeId: number): Promise<ClientItemRateHistoryEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/clients/${clientId}/item-rates/${itemTypeId}/history`);
    if (!response.ok) throw new Error('Error al obtener el historial de tarifas');
    const data = await response.json();
    return data.data || [];
  }
}

// Document Categories (for compliance system)
export interface DocumentCategory {
  id: number;
  name: string;
  description?: string;
  applies_to: 'employee' | 'vehicle' | 'project' | 'company';
  is_plant_specific: boolean;
  createdAt: string;
}

export interface CreateDocumentCategoryData {
  name: string;
  description?: string;
  applies_to: 'employee' | 'vehicle' | 'project' | 'company';
  is_plant_specific?: boolean;
}

export class DocumentCategoryService {
  static async getAll(appliesTo?: string): Promise<DocumentCategory[]> {
    let url = `${API_BASE_URL}/document-categories`;
    if (appliesTo) url += `?applies_to=${appliesTo}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener categorías de documentos');
    const data = await response.json();
    return data.data || data;
  }

  static async create(body: CreateDocumentCategoryData): Promise<DocumentCategory> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/document-categories`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear categoría de documento');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async update(id: number, body: Partial<CreateDocumentCategoryData>): Promise<DocumentCategory> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/document-categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar categoría de documento');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/document-categories/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar categoría de documento');
    }
  }
}

// Plant Requirements (for compliance system)
export interface PlantRequirement {
  id: number;
  plant_id: number;
  document_category_id: number;
  is_mandatory: boolean;
  notes?: string;
  documentCategory?: { id: number; name: string; applies_to: string; is_plant_specific: boolean };
  createdAt: string;
}

export class PlantRequirementService {
  static async getAll(plantId: number): Promise<PlantRequirement[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants/${plantId}/requirements`);
    if (!response.ok) throw new Error('Error al obtener requisitos');
    const data = await response.json();
    return data.data || data;
  }

  static async create(plantId: number, body: { document_category_id: number; is_mandatory?: boolean; notes?: string }): Promise<PlantRequirement> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants/${plantId}/requirements`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al agregar requisito');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async update(plantId: number, reqId: number, body: { is_mandatory?: boolean; notes?: string }): Promise<PlantRequirement> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants/${plantId}/requirements/${reqId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar requisito');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async delete(plantId: number, reqId: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants/${plantId}/requirements/${reqId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar requisito');
    }
  }
}

// Compliance types
export interface ComplianceDetail {
  requirement: {
    id: number;
    category_name: string;
    is_mandatory: boolean;
    is_plant_specific: boolean;
  };
  status: 'valid' | 'expiring_soon' | 'expired' | 'missing';
  document: { id: number; title: string; expiration_date?: string } | null;
}

export interface EmployeeCompliance {
  employee: { id: number; name: string; lastname: string };
  status: 'compliant' | 'partial' | 'non_compliant';
  summary: { total: number; met: number; expiring: number; missing: number; expired: number };
  details: ComplianceDetail[];
}

export interface PlantComplianceResult {
  requirements: { id: number; category_name: string; is_mandatory: boolean; is_plant_specific: boolean }[];
  employees: EmployeeCompliance[];
}

export interface ProjectTeamMember {
  employee: { id: number; name: string; lastname: string };
  hours: { regular: number; overtime_50: number; overtime_100: number; weighted_total: number };
  entries: number;
  first_date: string;
  last_date: string;
  compliance: { status: string; summary: { total: number; met: number; expiring: number; missing: number; expired: number } } | null;
}

export interface ProjectTeamResult {
  project: Project;
  team: ProjectTeamMember[];
}

export class ComplianceService {
  static async getPlantCompliance(plantId: number): Promise<PlantComplianceResult> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/plants/${plantId}/compliance`);
    if (!response.ok) throw new Error('Error al obtener habilitaciones');
    const data = await response.json();
    return data.data;
  }

  static async getProjectTeam(projectId: number): Promise<ProjectTeamResult> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/projects/${projectId}/team`);
    if (!response.ok) throw new Error('Error al obtener equipo del proyecto');
    const data = await response.json();
    return data.data;
  }
}

export class CategoryService {
  static async getAll(filters?: { guild_id?: number }): Promise<Category[]> {
    const params = new URLSearchParams();
    if (filters?.guild_id) {
      params.append('guild_id', filters.guild_id.toString());
    }
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/categories${queryString}`);
    if (!response.ok) throw new Error('Error al obtener categorías');
    const data = await response.json();
    return data.data || [];
  }

  static async create(body: { name: string; guild_hourly_rate: number; guild_id: number }): Promise<Category> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/categories`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear categoría');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async update(id: number, body: { name?: string; guild_hourly_rate?: number; guild_id?: number }): Promise<Category> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar categoría');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/categories/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar categoría');
    }
  }

  static async applyBonus(id: number, body: ApplyCategoryBonusData): Promise<ApplyCategoryBonusResponse> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/categories/${id}/apply-bonus`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al aplicar la suma no remunerativa');
    }
    return response.json();
  }
}

export interface ApplyCategoryBonusData {
  pay_period_id: number;
  amount: number;
  label: string;
}

export interface ApplyCategoryBonusResultItem {
  employee_id: number;
  name: string;
}

export interface ApplyCategoryBonusSkippedItem extends ApplyCategoryBonusResultItem {
  reason: string;
}

export interface ApplyCategoryBonusResponse {
  message: string;
  created: ApplyCategoryBonusResultItem[];
  skipped: ApplyCategoryBonusSkippedItem[];
}

// TimeEntry Service
export class TimeEntryService {
  static async getAll(filters?: { employee_id?: number; project_id?: number; plant_id?: number; date_from?: string; date_to?: string; status?: string; include_voided?: boolean }): Promise<TimeEntry[]> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') params.append(key, String(value));
      });
    }
    const url = `${API_BASE_URL}/time-entries${params.toString() ? `?${params}` : ''}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener registros de horas');
    const data = await response.json();
    return data.data || [];
  }

  static async create(entryData: CreateTimeEntryData): Promise<{ data: TimeEntry[]; errors: Array<{ employee_id: number; error: string }> }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/time-entries`, {
      method: 'POST',
      body: JSON.stringify(entryData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear registro de horas');
    }
    return response.json();
  }

  static async update(id: number, entryData: Partial<CreateTimeEntryData>): Promise<TimeEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/time-entries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(entryData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar registro');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async void(id: number, reason?: string): Promise<TimeEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/time-entries/${id}/void`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al anular registro');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async approve(id: number): Promise<TimeEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/time-entries/${id}/approve`, {
      method: 'PUT',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al aprobar registro');
    }
    const data = await response.json();
    return data.data || data;
  }
}

// Attendance Service
export interface Attendance {
  id: number;
  employee_id: number;
  date: string;
  status: 'absent' | 'justified' | 'vacation' | 'medical_leave';
  hours?: number | null;
  notes?: string;
  document_url?: string;
  document_name?: string;
  from_leave_request?: boolean;
  employee?: { id: number; name: string; lastname: string };
}

// Muestra el motivo que manda la API (quincena cerrada, registro duplicado, etc.).
const apiError = async (response: Response, fallback: string): Promise<Error> => {
  const body = await response.json().catch(() => null);
  return new Error(body?.error || fallback);
};

export class AttendanceService {
  static async getAll(filters?: { employee_id?: number; date_from?: string; date_to?: string; status?: string }): Promise<Attendance[]> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, String(v)); });
    }
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/attendance?${params.toString()}`);
    if (!response.ok) throw new Error('Error al obtener presentismo');
    const data = await response.json();
    return data.data || [];
  }

  static async create(payload: { employee_id: number; date: string; status: string; hours?: number | null; notes?: string; file?: File }): Promise<Attendance> {
    const formData = new FormData();
    formData.append('employee_id', String(payload.employee_id));
    formData.append('date', payload.date);
    formData.append('status', payload.status);
    if (payload.hours != null) formData.append('hours', String(payload.hours));
    if (payload.notes) formData.append('notes', payload.notes);
    if (payload.file) formData.append('file', payload.file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/attendance`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw await apiError(response, 'Error al registrar presentismo');
    const data = await response.json();
    return data.data;
  }

  static async update(id: number, payload: { status: string; hours?: number | null; notes?: string; file?: File }): Promise<Attendance> {
    const formData = new FormData();
    formData.append('status', payload.status);
    if (payload.hours != null) formData.append('hours', String(payload.hours));
    if (payload.notes) formData.append('notes', payload.notes);
    if (payload.file) formData.append('file', payload.file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/attendance/${id}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw await apiError(response, 'Error al actualizar presentismo');
    const data = await response.json();
    return data.data;
  }

  static async remove(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/attendance/${id}`, { method: 'DELETE' });
    if (!response.ok) throw await apiError(response, 'Error al eliminar el registro');
  }
}

// LeaveRequest Service
export class LeaveRequestService {
  static async getAll(filters?: { employee_id?: number; leave_type?: string; status?: string; year?: number; include_closed?: boolean }): Promise<LeaveRequest[]> {
    const params = new URLSearchParams();
    if (filters?.employee_id) params.append('employee_id', filters.employee_id.toString());
    if (filters?.leave_type) params.append('leave_type', filters.leave_type);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.year) params.append('year', filters.year.toString());
    if (filters?.include_closed) params.append('include_closed', 'true');
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/leave-requests?${params.toString()}`);
    if (!response.ok) throw new Error('Error al obtener solicitudes de licencia');
    return (await response.json()).data || [];
  }

  static async getBalance(employeeId: number): Promise<LeaveBalance> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/leave-requests/balance/${employeeId}`);
    if (!response.ok) throw new Error('Error al obtener balance de licencia');
    return (await response.json()).data;
  }

  static async create(data: FormData): Promise<LeaveRequest> {
    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/leave-requests`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: data,
    });
    if (!response.ok) throw await apiError(response, 'Error al crear solicitud');
    return (await response.json()).data;
  }

  static async approve(id: number): Promise<LeaveRequest> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/leave-requests/${id}/approve`, {
      method: 'PUT',
    });
    if (!response.ok) throw await apiError(response, 'Error al aprobar solicitud');
    return (await response.json()).data;
  }

  static async reject(id: number, notes?: string): Promise<LeaveRequest> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/leave-requests/${id}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ notes }),
    });
    if (!response.ok) throw new Error('Error al rechazar solicitud');
    return (await response.json()).data;
  }

  static async cancel(id: number): Promise<LeaveRequest> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/leave-requests/${id}/cancel`, {
      method: 'PUT',
    });
    if (!response.ok) throw await apiError(response, 'Error al cancelar solicitud');
    return (await response.json()).data;
  }
}

// PayPeriod Service
export interface PayPeriod {
  id: number;
  start_date: string;
  end_date: string;
  // 'sac' = aguinaldo: un período por semestre (month = 6 | 12), ver utils/payPeriods.ts.
  type: 'first_half' | 'second_half' | 'sac' | 'final';
  month: number;
  year: number;
  status: 'open' | 'closed' | 'paid';
  // Cotización del dólar para las cuotas de préstamo en USD descontadas en esta quincena.
  // `usd_exchange_rate_locked_at` null = provisoria (quincena abierta); se setea al cerrar.
  usd_exchange_rate?: number | null;
  usd_exchange_rate_date?: string | null;
  usd_exchange_rate_source?: 'api' | 'manual' | null;
  usd_exchange_rate_locked_at?: string | null;
  // Solo en los períodos `final`. `to_review` = draft + confirmed + pending_generation (egresos
  // confirmados cuya liquidación final todavía no se generó).
  final_summary?: {
    draft: number;
    confirmed: number;
    paid: number;
    pending_generation: number;
    to_review: number;
  };
}

// Preview de la cotización que se va a congelar al cerrar la quincena — lo consume el diálogo de
// cierre antes de confirmar.
export interface UsdRatePreview {
  rate_date: string;
  suggested_rate: number | null;
  source: 'api' | 'manual' | null;
  rate_date_published: boolean;
  provisional_rate: number | null;
  casa: string;
  side: string;
  affected_entries: number;
  affected_total_usd: number;
  estimated_delta_ars: number;
}

export class PayPeriodService {
  static async getAll(): Promise<PayPeriod[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/pay-periods`);
    if (!response.ok) throw new Error('Error al obtener quincenas');
    const data = await response.json();
    return data.data || [];
  }

  static async create(payload: { month: number; year: number; type: string }): Promise<PayPeriod> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/pay-periods`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Error al crear quincena');
    const data = await response.json();
    return data.data;
  }

  // Apertura manual del aguinaldo de un semestre ya empezado (también se crea solo al abrir una
  // quincena de junio/diciembre).
  static async createSac(year: number, semester: 1 | 2): Promise<PayPeriod> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/pay-periods/sac`, {
      method: 'POST',
      body: JSON.stringify({ year, semester }),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al crear el aguinaldo');
    return (await response.json()).data;
  }

  static async close(id: number, data?: { usd_exchange_rate?: number }): Promise<PayPeriod> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/pay-periods/${id}/close`, {
      method: 'PUT',
      body: JSON.stringify(data || {}),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al cerrar quincena');
    return (await response.json()).data;
  }

  static async pay(id: number): Promise<PayPeriod> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/pay-periods/${id}/pay`, { method: 'PUT' });
    if (!response.ok) throw new Error('Error al marcar quincena como pagada');
    return (await response.json()).data;
  }

  // Cotización sugerida para congelar al cerrar — la consume el diálogo de cierre antes de
  // confirmar, para mostrar el valor y a cuántos empleados afecta.
  static async getUsdRatePreview(id: number): Promise<UsdRatePreview> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/pay-periods/${id}/usd-rate-preview`);
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al obtener la cotización del dólar');
    return (await response.json()).data;
  }

  // Carga manual de la cotización en una quincena abierta — el escape cuando la API falla al
  // generar o la fecha de la regla todavía no se publicó.
  static async setUsdRate(id: number, usd_exchange_rate: number): Promise<PayPeriod> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/pay-periods/${id}/usd-rate`, {
      method: 'PUT',
      body: JSON.stringify({ usd_exchange_rate }),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al cargar la cotización');
    return (await response.json()).data;
  }
}

export interface CurrentUsdRate {
  rate: number;
  fetched_at: string;
  casa: string;
  side: string;
}

export class ExchangeRateService {
  // Precarga la cotización de entrega al otorgar/aprobar un préstamo en USD. Devuelve null sin
  // romper si la API externa no responde — el campo queda editable igual.
  static async getCurrent(): Promise<CurrentUsdRate | null> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/exchange-rates/current`);
    if (!response.ok) throw new Error('Error al obtener la cotización del dólar');
    return (await response.json()).data;
  }
}

// Payroll Service
export interface PepSummaryDetail {
  regular_hours: number;
  overtime_50_hours: number;
  overtime_100_hours: number;
  total: number;
}

export interface PepSummary {
  pep_oca?: PepSummaryDetail;
  pep_regular?: PepSummaryDetail;
  total_pep_hours?: number;
}

export interface PayrollEntry {
  id: number;
  pay_period_id: number;
  employee_id: number;
  employee?: Employee;
  total_regular_hours: number;
  total_overtime_50_hours: number;
  total_overtime_100_hours: number;
  regular_amount: number;
  overtime_50_amount: number;
  overtime_100_amount: number;
  gross_amount: number;
  advances_deducted: number;
  advances?: Pick<SalaryAdvance, 'id' | 'employee_id' | 'amount' | 'payment_method' | 'date'>[];
  loan_installments_deducted: number;
  loanInstallments?: PayrollLoanInstallment[];
  deductions?: number;
  extra_payments_notes?: string;
  deductions_notes?: string;
  adjustments?: PayrollAdjustment[];
  net_amount: number;
  late_count: number;
  absent_count: number;
  status: 'draft' | 'confirmed' | 'paid';
  paid_at?: string | null;
  signature_url?: string | null;
  signature_key?: string | null;
  signature_name?: string | null;
  signed_at?: string | null;
  payPeriod?: {
    id: number;
    name?: string;
    type?: PayPeriod['type'];
    month?: number;
    year?: number;
    start_date: string;
    end_date: string;
    status: string;
  };
  lines?: PayrollLine[];
  attendance?: { date: string; status: string }[]; // faltas, licencias y vacaciones del período
  pep_summary?: PepSummary;
  rate_fallback_warnings?: { concept_id: number; label: string }[];
}

// Empleado con egreso vigente que `generate` no liquidó en este período (PLAN_BAJA_QUINCENA_V2.md §1.3).
export interface PayrollGenerateSkipped {
  employee_id: number;
  employee_name: string;
  termination_date: string;
  termination_status: 'draft' | 'confirmed' | 'settled';
  removed_draft: boolean;
  reason: string;
}

// Resumen de lo revertido al eliminar un borrador de liquidación (confirm de egreso o DELETE /payroll/:id).
export interface PayrollEntryDiscardSummary {
  period_label: string;
  period_status: 'open' | 'closed' | 'paid';
  gross_amount: number | string;
  net_amount: number | string;
  reverted_installments: number;
  unlinked_advances: number;
  had_adjustments: boolean;
}

export class PayrollService {
  // El status de PayPeriod es global — puede seguir "open" aunque la liquidación puntual de un
  // empleado ya esté confirmada/pagada. Esto devuelve, liviano, el status real por período de
  // UN empleado, para no ofrecer quincenas ya cerradas para él en combos de reasignación.
  static async getPeriodStatusesByEmployee(employeeId: number): Promise<{ id: number; pay_period_id: number; status: 'draft' | 'confirmed' | 'paid' }[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll/employee/${employeeId}/period-statuses`);
    if (!response.ok) throw new Error('Error al obtener el estado de liquidaciones del empleado');
    const data = await response.json();
    return data.data || [];
  }

  static async getByPeriod(periodId: number): Promise<PayrollEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll/${periodId}`);
    if (!response.ok) throw new Error('Error al obtener liquidaciones');
    const data = await response.json();
    return data.data || [];
  }

  static async getLines(entryId: number): Promise<{ data: PayrollLine[]; entry: PayrollEntry }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll/entry/${entryId}/lines`);
    if (!response.ok) throw new Error('Error al obtener líneas de liquidación');
    return await response.json();
  }

  static async generate(periodId: number): Promise<{ entries: PayrollEntry[]; skipped: PayrollGenerateSkipped[] }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll/${periodId}/generate`, { method: 'POST' });
    if (!response.ok) throw new Error('Error al generar liquidación');
    const data = await response.json();
    return { entries: data.data || [], skipped: data.skipped || [] };
  }

  // Elimina un borrador de liquidación, revirtiendo cuotas de préstamo y adelantos ya imputados.
  // Funciona con la quincena cerrada; solo se rechaza con la pagada (PLAN_BAJA_QUINCENA_V2.md §1.4).
  static async delete(entryId: number): Promise<PayrollEntryDiscardSummary> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll/${entryId}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al eliminar la liquidación');
    }
    return (await response.json()).data;
  }

  static async update(id: number, payload: { extra_payments?: number; extra_payments_notes?: string; deductions?: number; deductions_notes?: string }): Promise<PayrollEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Error al actualizar liquidación');
    return (await response.json()).data;
  }

  static async confirm(id: number): Promise<PayrollEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll/${id}/confirm`, { method: 'PUT' });
    if (!response.ok) {
      // La liquidación final bloquea con un motivo concreto (pedidos sin resolver, cotización del dólar).
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al confirmar liquidación');
    }
    return (await response.json()).data;
  }



  static async pay(id: number): Promise<PayrollEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll/${id}/pay`, { method: 'PUT' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al marcar liquidación como pagada');
    }
    return (await response.json()).data;
  }

  static async attachSignature(id: number, signature: File): Promise<PayrollEntry> {
    const formData = new FormData();
    formData.append('signature', signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/payroll/${id}/signature`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al guardar la firma');
    return (await response.json()).data;
  }
}

// Salary Advance Service
export interface SalaryAdvance {
  id: number;
  employee_id: number;
  amount: number;
  requested_amount?: number | null;
  date: string;
  payment_method?: 'efectivo' | 'transferencia' | null;
  pay_period_id?: number;
  notes?: string;
  rejection_reason?: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  requested_by?: number;
  approved_by?: number;
  approved_at?: string | null;
  paid_by?: number;
  paid_at?: string | null;
  cancelled_at?: string | null;
  cancelled_by?: number;
  cancellation_reason?: string | null;
  payment_proof_url?: string | null;
  payment_proof_key?: string | null;
  payment_proof_name?: string | null;
  signature_url?: string | null;
  signature_key?: string | null;
  signature_name?: string | null;
  conflict_warning?: string | null;
  source?: 'manual' | 'biweekly_auto';
  employee?: Employee;
  payPeriod?: PayPeriod;
}

export interface DuplicateAdvanceConflict {
  employee_id: number;
  existing: { id: number; amount: number; status: string; paid_at: string | null };
}

export class DuplicateAdvanceError extends Error {
  conflicts: DuplicateAdvanceConflict[];
  constructor(message: string, conflicts: DuplicateAdvanceConflict[]) {
    super(message);
    this.name = 'DuplicateAdvanceError';
    this.conflicts = conflicts;
  }
}

async function throwSalaryAdvanceError(response: Response, fallback: string): Promise<never> {
  const err = await response.json().catch(() => ({}));
  if (response.status === 409 && err.error === 'duplicate_advance') {
    throw new DuplicateAdvanceError(err.message || fallback, err.conflicts || []);
  }
  throw new Error(err.error || fallback);
}

export class SalaryAdvanceService {
  static async getAll(params?: { employee_id?: number; status?: string; paid?: boolean; include_closed?: boolean }): Promise<SalaryAdvance[]> {
    const query = new URLSearchParams();
    if (params?.employee_id) query.append('employee_id', params.employee_id.toString());
    if (params?.status) query.append('status', params.status);
    if (params?.paid !== undefined) query.append('paid', params.paid.toString());
    if (params?.include_closed) query.append('include_closed', 'true');
    const qs = query.toString();
    const url = qs ? `${API_BASE_URL}/salary-advances?${qs}` : `${API_BASE_URL}/salary-advances`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener adelantos');
    return (await response.json()).data || [];
  }

  static async approve(id: number, data?: { amount?: number; payment_method?: 'efectivo' | 'transferencia'; pay_period_id?: number; mark_as_paid?: boolean; confirmDuplicate?: boolean }, file?: File | null, signature?: File | null): Promise<SalaryAdvance> {
    const formData = new FormData();
    if (data?.amount !== undefined) formData.append('amount', data.amount.toString());
    if (data?.payment_method) formData.append('payment_method', data.payment_method);
    if (data?.pay_period_id !== undefined) formData.append('pay_period_id', data.pay_period_id.toString());
    if (data?.mark_as_paid !== undefined) formData.append('mark_as_paid', data.mark_as_paid.toString());
    if (data?.confirmDuplicate) formData.append('confirm_duplicate', 'true');
    if (file) formData.append('file', file);
    if (signature) formData.append('signature', signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/salary-advances/${id}/approve`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) return throwSalaryAdvanceError(response, 'Error al aprobar adelanto');
    return (await response.json()).data;
  }

  static async reject(id: number, notes?: string): Promise<SalaryAdvance> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/salary-advances/${id}/reject`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    });
    if (!response.ok) throw new Error('Error al rechazar adelanto');
    return (await response.json()).data;
  }

  static async markAsPaid(id: number, data: { payment_method: 'efectivo' | 'transferencia' }, file?: File | null, signature?: File | null): Promise<SalaryAdvance> {
    const formData = new FormData();
    formData.append('payment_method', data.payment_method);
    if (file) formData.append('file', file);
    if (signature) formData.append('signature', signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/salary-advances/${id}/mark-paid`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al marcar el adelanto como pagado');
    return (await response.json()).data;
  }

  static async uploadPaymentProof(id: number, file: File): Promise<SalaryAdvance> {
    const formData = new FormData();
    formData.append('file', file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/salary-advances/${id}/payment-proof`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al cargar el comprobante');
    return (await response.json()).data;
  }

  static async create(payload: {
    employee_id?: number;
    employee_ids?: number[];
    amount: number;
    date: string;
    payment_method: 'efectivo' | 'transferencia';
    notes?: string;
    mark_as_paid?: boolean;
    pay_period_id?: number;
    confirmDuplicate?: boolean;
  }, file?: File | null, signature?: File | null): Promise<SalaryAdvance | SalaryAdvance[]> {
    const formData = new FormData();
    if (payload.employee_id !== undefined) formData.append('employee_id', payload.employee_id.toString());
    if (payload.employee_ids) formData.append('employee_ids', JSON.stringify(payload.employee_ids));
    formData.append('amount', payload.amount.toString());
    formData.append('date', payload.date);
    formData.append('payment_method', payload.payment_method);
    if (payload.notes) formData.append('notes', payload.notes);
    if (payload.mark_as_paid !== undefined) formData.append('mark_as_paid', payload.mark_as_paid.toString());
    if (payload.pay_period_id !== undefined) formData.append('pay_period_id', payload.pay_period_id.toString());
    if (payload.confirmDuplicate) formData.append('confirm_duplicate', 'true');
    if (file) formData.append('file', file);
    if (signature) formData.append('signature', signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/salary-advances`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) return throwSalaryAdvanceError(response, 'Error al crear adelanto(s)');
    return (await response.json()).data;
  }

  static async reassignPeriod(id: number, pay_period_id: number | null): Promise<SalaryAdvance> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/salary-advances/${id}/reassign-period`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pay_period_id }),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al reasignar la quincena');
    return (await response.json()).data;
  }

  static async delete(id: number, justification?: string): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/salary-advances/${id}`, {
      method: 'DELETE',
      ...(justification ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ justification }) } : {}),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Error al anular adelanto');
    }
  }
}

export interface SalaryAdvanceDeletionAlert {
  id: number;
  employee_id: number;
  pay_period_id: number | null;
  amount: number;
  payment_method: 'efectivo' | 'transferencia' | null;
  justification: string;
  deleted_by: number | null;
  created_at: string;
  employee?: Pick<Employee, 'id' | 'name' | 'lastname'>;
  payPeriod?: Pick<PayPeriod, 'id' | 'month' | 'year' | 'type'>;
  deletedBy?: { id: number; name: string; lastname: string };
}

// Campanita de notificaciones (ver FLOWS.md §37). Historial de los eventos que ya se mandaban
// por push: a diferencia del push, acá queda registro consultable con leído/no leído.
export type NotificationType =
  // Eventos de acción: los dispara alguien haciendo click (FLOWS.md §28/§37).
  | 'quote_request_assigned'
  | 'quote_request_delivered'
  | 'quote_request_returned'
  | 'budget_sent'
  | 'tool_in_repair_assigned'
  | 'oca_budget_pending'
  // Un adicional se finalizó y gerencia tiene que cerrar su presupuesto (FLOWS.md §50).
  | 'additional_finished'
  // Te asignaron (o reasignaron) un adicional, con comentario opcional (FLOWS.md §88).
  | 'additional_assigned'
  // Eventos de reloj: los genera el barrido de vencimientos (FLOWS.md §38).
  | 'document_expiring'
  | 'document_expired'
  | 'epp_expiring'
  | 'epp_expired'
  // Una nota rápida propia que venció o vence hoy (FLOWS.md §48, etapa 3).
  | 'quick_note_due'
  // Llegó una consulta por el formulario de contacto de la web (FLOWS.md §58). Se avisa por permiso.
  | 'contact_inquiry_received'
  // Llegó una postulación por "Trabajá con nosotros", o alguien volvió a mandar su CV (FLOWS.md §60).
  | 'job_application_received'
  // Te asignaron o reprogramaron una entrevista a un postulante (FLOWS.md §61).
  | 'candidate_interview_assigned'
  // Una caución del presupuesto está por vencer o venció (FLOWS.md §69). Se avisa por permiso (invoices_read).
  | 'surety_bond_expiring'
  | 'surety_bond_expired'
  // Una FCE pasó a Aceptada o Rechazada según ARCA (FLOWS.md §78). Se avisa por permiso (invoices_read).
  | 'fce_accepted'
  | 'fce_rejected';

export interface AppNotification {
  id: number;
  type: NotificationType;
  title: string;
  body?: string | null;
  url?: string | null;
  entity_type?: string | null;
  entity_id?: number | null;
  read_at?: string | null;
  created_by?: number | null;
  created_at: string;
}

export interface NotificationFeed {
  data: AppNotification[];
  unread_count: number;
  has_more: boolean;
  next_cursor: number | null;
}

export class NotificationService {
  static async getAll(params: { limit?: number; before?: number; unread_only?: boolean } = {}): Promise<NotificationFeed> {
    const qs = new URLSearchParams();
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.before) qs.set('before', String(params.before));
    if (params.unread_only) qs.set('unread_only', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/notifications${suffix}`);
    if (!response.ok) throw new Error('Error al obtener las notificaciones');
    return response.json();
  }

  // Endpoint barato, solo para el badge: no trae ninguna fila.
  static async getUnreadCount(): Promise<number> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/notifications/unread-count`);
    if (!response.ok) throw new Error('Error al obtener el contador de notificaciones');
    return (await response.json()).data?.unread_count ?? 0;
  }

  static async markRead(id: number): Promise<number> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/notifications/${id}/read`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Error al marcar la notificación como leída');
    return (await response.json()).data?.unread_count ?? 0;
  }

  static async markAllRead(): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/notifications/read-all`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Error al marcar todas como leídas');
  }
}

// Acuse de vista de los avisos del tablero (ver FLOWS.md §36). Vive en /me/*, así que no
// requiere ningún permiso: cada usuario solo ve y toca sus propias vistas.
export interface AlertView {
  alert_type: AlertType;
  entity_id: number;
  revision: string;
  seen_at: string;
}

export class AlertViewService {
  static async getAll(): Promise<AlertView[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/alert-views`);
    if (!response.ok) throw new Error('Error al obtener los avisos vistos');
    return (await response.json()).data || [];
  }

  // Mismo endpoint para un item suelto y para "marcar todos como vistos".
  static async markSeen(alertType: AlertType, items: AlertItemRef[]): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/alert-views`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alert_type: alertType, items }),
    });
    if (!response.ok) throw new Error('Error al marcar como visto');
  }

  // "Volver a mostrar todo" de un aviso.
  static async reset(alertType: AlertType): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/alert-views`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alert_type: alertType }),
    });
    if (!response.ok) throw new Error('Error al volver a mostrar los avisos');
  }
}

// Notas rápidas personales (ver FLOWS.md, flujo de Notas rápidas). Vive en /me/*, así que no
// requiere ningún permiso: cada usuario solo ve y toca sus propias notas.
//
// `entity` es el vínculo a futuro con un registro del sistema (presupuesto, OCA, empleado...). Hoy
// la API siempre lo devuelve en null y rechaza cualquier intento de setearlo; el tipo ya está
// declarado para que ningún componente cambie de forma el día que se habilite.
export interface QuickNoteEntity {
  type: string;
  id: number;
  label: string;
  url: string | null;
}

export interface QuickNote {
  id: number;
  content: string;
  due_date: string | null; // YYYY-MM-DD
  completed_at: string | null;
  entity: QuickNoteEntity | null;
  created_at: string;
  updated_at: string;
}

export interface QuickNotesList {
  pending: QuickNote[];
  completed: QuickNote[];
}

export interface QuickNoteInput {
  content: string;
  due_date?: string | null;
  // Vínculo a futuro: hoy la API lo rechaza con 400 (lista blanca vacía), así que ninguna pantalla
  // lo manda todavía. Está acá para que habilitarlo no requiera tocar la firma del servicio.
  entity?: Pick<QuickNoteEntity, 'type' | 'id'> | null;
}

export interface QuickNoteChanges {
  content?: string;
  due_date?: string | null;
  completed?: boolean;
}

async function quickNoteError(response: Response, fallback: string): Promise<Error> {
  try {
    const body = await response.json();
    if (typeof body?.error === 'string' && body.error) return new Error(body.error);
  } catch {
    // Sin JSON en la respuesta: se usa el mensaje genérico.
  }
  return new Error(fallback);
}

export class QuickNoteService {
  static async getAll(): Promise<QuickNotesList> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/quick-notes`);
    if (!response.ok) throw await quickNoteError(response, 'Error al obtener las notas');
    const body = await response.json();
    return { pending: body.pending || [], completed: body.completed || [] };
  }

  static async create({ entity, ...input }: QuickNoteInput): Promise<QuickNote> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/quick-notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entity ? { ...input, entity_type: entity.type, entity_id: entity.id } : input),
    });
    if (!response.ok) throw await quickNoteError(response, 'Error al guardar la nota');
    return (await response.json()).data;
  }

  // Un solo endpoint para editar el texto, cambiar el vencimiento, completar y reabrir.
  static async update(id: number, changes: QuickNoteChanges): Promise<QuickNote> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/quick-notes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
    if (!response.ok) throw await quickNoteError(response, 'Error al actualizar la nota');
    return (await response.json()).data;
  }

  static async remove(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/quick-notes/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw await quickNoteError(response, 'Error al eliminar la nota');
  }

  // El "Deshacer" de eliminar.
  static async restore(id: number): Promise<QuickNote> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/quick-notes/${id}/restore`, {
      method: 'POST',
    });
    if (!response.ok) throw await quickNoteError(response, 'Error al restaurar la nota');
    return (await response.json()).data;
  }
}

export class SalaryAdvanceDeletionAlertService {
  static async getAll(): Promise<SalaryAdvanceDeletionAlert[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/salary-advance-deletion-alerts`);
    if (!response.ok) throw new Error('Error al obtener avisos');
    return (await response.json()).data || [];
  }

  static async dismiss(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/salary-advance-deletion-alerts/${id}/dismiss`, {
      method: 'PUT',
    });
    if (!response.ok) throw new Error('Error al descartar el aviso');
  }
}

// EPP Catalog Service
export type EppCategory = 'footwear' | 'clothing' | 'head_protection' | 'hand_protection' | 'eye_protection' | 'other';
export type EppSizeType = 'none' | 'numeric' | 'alpha';

export interface EppItem {
  id: number;
  name: string;
  category: EppCategory;
  size_type: EppSizeType;
  is_active: boolean;
  lifespan_months?: number | null;
  notify_days_before?: number | null;
}

export class EppItemService {
  static async getAll(includeInactive = false): Promise<EppItem[]> {
    const url = includeInactive ? `${API_BASE_URL}/epp-items?include_inactive=true` : `${API_BASE_URL}/epp-items`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener catálogo EPP');
    return (await response.json()).data || [];
  }

  static async create(payload: { name: string; category: EppCategory; size_type: EppSizeType; lifespan_months?: number | null; notify_days_before?: number | null }): Promise<EppItem> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/epp-items`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear artículo');
    }
    return (await response.json()).data;
  }

  static async update(id: number, payload: { name?: string; category?: EppCategory; size_type?: EppSizeType; lifespan_months?: number | null; notify_days_before?: number | null }): Promise<EppItem> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/epp-items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar artículo');
    }
    return (await response.json()).data;
  }

  static async toggleActive(id: number): Promise<EppItem> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/epp-items/${id}/toggle`, {
      method: 'PUT',
    });
    if (!response.ok) throw new Error('Error al cambiar estado del artículo');
    return (await response.json()).data;
  }
}

// Safety Equipment Service
export type SafetyEquipmentAlertStatus = 'pending' | 'warned' | 'expired_warned' | 'renewed';
export type SafetyEquipmentComputedStatus = 'permanent' | 'valid' | 'expiring_soon' | 'expired' | 'renewed';

export interface SafetyEquipment {
  id: number;
  employee_id: number;
  epp_item_id: number;
  size_delivered?: string;
  quantity: number;
  delivered_date: string;
  return_date?: string;
  expiration_date?: string | null;
  notify_days_before?: number;
  alert_status?: SafetyEquipmentAlertStatus;
  computed_status?: SafetyEquipmentComputedStatus;
  previous_record_id?: number | null;
  renewed_at?: string | null;
  condition?: 'new' | 'good' | 'worn' | 'damaged';
  notes?: string;
  signature_url?: string | null;
  signature_key?: string | null;
  signature_name?: string | null;
  employee?: Employee;
  eppItem?: EppItem;
  renewedBy?: { id: number; name: string; lastname: string };
}

export type SafetyEquipmentStatusFilter = 'current' | 'renewed' | 'permanent' | 'expired' | 'expiring_soon' | 'alert';

export class SafetyEquipmentService {
  static async getAll(filters?: { employee_id?: number; epp_item_id?: number; category?: EppCategory; date_from?: string; date_to?: string; status?: SafetyEquipmentStatusFilter }): Promise<SafetyEquipment[]> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, String(v)); });
    }
    const query = params.toString();
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/safety-equipment${query ? `?${query}` : ''}`);
    if (!response.ok) throw new Error('Error al obtener EPP');
    return (await response.json()).data || [];
  }

  static async create(payload: { employee_id: number; epp_item_id: number; size_delivered?: string; quantity?: number; delivered_date: string; expiration_date?: string | null; condition?: string; notes?: string }, signature?: File | null): Promise<SafetyEquipment> {
    const formData = new FormData();
    formData.append('employee_id', String(payload.employee_id));
    formData.append('epp_item_id', String(payload.epp_item_id));
    if (payload.size_delivered) formData.append('size_delivered', payload.size_delivered);
    formData.append('quantity', String(payload.quantity ?? 1));
    formData.append('delivered_date', payload.delivered_date);
    // Siempre se manda la clave, aunque sea '' (equivalente a null): el backend decide si
    // calcula el vencimiento automáticamente mirando si la clave está presente en el body, no
    // si vale null — con FormData no se puede mandar `null` literal (se tipearía "null").
    formData.append('expiration_date', payload.expiration_date ?? '');
    if (payload.condition) formData.append('condition', payload.condition);
    if (payload.notes) formData.append('notes', payload.notes);
    if (signature) formData.append('signature', signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/safety-equipment`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al registrar EPP');
    }
    return (await response.json()).data;
  }

  static async update(id: number, payload: Partial<{ epp_item_id: number; size_delivered: string; quantity: number; delivered_date: string; return_date: string | null; expiration_date: string | null; condition: string; notes: string }>): Promise<SafetyEquipment> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/safety-equipment/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar EPP');
    }
    return (await response.json()).data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/safety-equipment/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al eliminar la entrega');
    }
  }
}

// Talles adicionales de EPP por empleado (además de los 3 básicos — shoe_size/shirt_size/pant_size
// — que siguen siendo columnas de Employee).
export class EmployeeSizeService {
  static async list(employeeId: number): Promise<EmployeeSize[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employees/${employeeId}/sizes`);
    if (!response.ok) throw new Error('Error al obtener talles');
    return (await response.json()).data || [];
  }

  static async upsert(employeeId: number, payload: { epp_item_id: number; size: string }): Promise<EmployeeSize | null> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employees/${employeeId}/sizes`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al guardar el talle');
    }
    return (await response.json()).data;
  }
}

// Entity Document Service (Unified Expirations and Documents)
export interface EntityDocument {
  id: number;
  title: string;
  notes?: string;
  entity_type: 'employee' | 'vehicle' | 'project' | 'company';
  entity_id?: number;
  entity_name?: string;
  file_url?: string;
  file_name?: string;
  document_category_id?: number;
  target_plant_id?: number;
  documentCategory?: { id: number; name: string; applies_to: string; is_plant_specific: boolean };
  targetPlant?: { id: number; name: string };
  expiration_date?: string;
  notify_days_before: number;
  alert_status: 'pending' | 'warned' | 'expired_warned' | 'resolved';
  computed_status: 'permanent' | 'valid' | 'expiring_soon' | 'expired' | 'resolved';
  status?: string;
  is_renewable: boolean;
  previous_record_id?: number | null;
  resolved_at?: string;
  created_at: string;
}

export class EntityDocumentService {
  static async getAll(entityType?: string, entityId?: number, alertStatus?: string): Promise<EntityDocument[]> {
    let url = `${API_BASE_URL}/documents`;
    const params = new URLSearchParams();
    if (entityType) params.append('entity_type', entityType);
    if (entityId) params.append('entity_id', entityId.toString());
    if (alertStatus) params.append('alert_status', alertStatus);
    if (params.toString()) url += `?${params.toString()}`;

    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener documentos');
    return (await response.json()).data || [];
  }

  static async create(data: { title: string; entity_type: string; entity_id?: number; notes?: string; expiration_date?: string; notify_days_before?: number; is_renewable?: boolean; document_category_id?: number; target_plant_id?: number }, file?: File | null): Promise<EntityDocument> {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('entity_type', data.entity_type);
    if (data.entity_id) formData.append('entity_id', data.entity_id.toString());
    if (data.notes) formData.append('notes', data.notes);
    if (data.expiration_date) formData.append('expiration_date', data.expiration_date);
    if (data.notify_days_before) formData.append('notify_days_before', data.notify_days_before.toString());
    if (data.is_renewable !== undefined) formData.append('is_renewable', data.is_renewable.toString());
    if (data.document_category_id) formData.append('document_category_id', data.document_category_id.toString());
    if (data.target_plant_id) formData.append('target_plant_id', data.target_plant_id.toString());
    if (file) formData.append('file', file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/documents`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error('Error al guardar documento');
    return (await response.json()).data;
  }

  static async update(id: number, data: { title?: string; notes?: string; expiration_date?: string; notify_days_before?: number }, file?: File | null): Promise<EntityDocument> {
    const formData = new FormData();
    if (data.title) formData.append('title', data.title);
    if (data.notes !== undefined) formData.append('notes', data.notes);
    if (data.expiration_date !== undefined) formData.append('expiration_date', data.expiration_date);
    if (data.notify_days_before !== undefined) formData.append('notify_days_before', data.notify_days_before.toString());
    if (file) formData.append('file', file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error('Error al actualizar documento');
    return (await response.json()).data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Error al eliminar documento');
  }

  static async renew(id: number, data: { expiration_date: string; notify_days_before?: number; file_name?: string }, file: File): Promise<EntityDocument> {
    const formData = new FormData();
    formData.append('expiration_date', data.expiration_date);
    if (data.notify_days_before !== undefined) formData.append('notify_days_before', data.notify_days_before.toString());
    if (data.file_name) formData.append('file_name', data.file_name);
    formData.append('file', file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/documents/${id}/renew`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error('Error al renovar documento');
    return (await response.json()).data;
  }

  static async resolve(id: number, file: File): Promise<EntityDocument> {
    const formData = new FormData();
    formData.append('file', file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/documents/${id}/resolve`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error('Error al resolver documento');
    return (await response.json()).data;
  }

  static async getHistory(id: number): Promise<EntityDocument[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/documents/${id}/history`);
    if (!response.ok) throw new Error('Error al obtener historial del documento');
    return (await response.json()).data || [];
  }
}

// --- EGRESOS DE EMPLEADOS (ver PLAN_EGRESOS.md) ---
export type TerminationType = 'resignation' | 'dismissal_with_cause' | 'dismissal_without_cause' | 'mutual_agreement';
export type TerminationStatus = 'draft' | 'confirmed' | 'settled' | 'cancelled';
export type TerminationNoticeGiven = 'none' | 'full' | 'partial';

export interface TerminationWarning {
  code: string;
  message: string;
}

export interface TerminationDocument {
  id: number;
  title: string;
  notes?: string | null;
  file_url?: string | null;
  file_name?: string | null;
  document_category_id?: number | null;
  category_name?: string | null;
  uploader?: { id: number; name: string; lastname: string };
  created_at: string;
}

export interface EmployeeTermination {
  id: number;
  employee_id: number;
  type: TerminationType;
  status: TerminationStatus;
  notice_date?: string | null;
  termination_date: string;
  notice_given: TerminationNoticeGiven;
  notice_start_date?: string | null;
  notice_end_date?: string | null;
  cause_description?: string | null;
  employee_notice_omitted: boolean;
  // Ausente sin employee_salaries_read (el backend lo borra antes de serializar).
  cct_cap_amount?: number | string | null;
  art80_delivered_at?: string | null;
  notes?: string | null;
  confirmed_at?: string | null;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  createdAt: string;
  employee?: Pick<Employee, 'id' | 'name' | 'lastname' | 'dni' | 'hire_date' | 'status' | 'termination_date' | 'pay_type'>;
  createdBy?: { id: number; name: string; lastname: string } | null;
  confirmedBy?: { id: number; name: string; lastname: string } | null;
  cancelledBy?: { id: number; name: string; lastname: string } | null;
  // Solo en el detalle (GET /employee-terminations/:id y las acciones):
  documents?: TerminationDocument[];
  payment_deadline?: string;
  art80_deadline?: string;
  warnings?: TerminationWarning[];
  confirm_blockers?: string[];
  draft_entries_to_discard?: TerminationDraftEntryToDiscard[];
  final_payroll?: TerminationFinalPayroll | null;
  agreement?: TerminationAgreement | null;
  pending_debt?: TerminationPendingDebt | null;
  debt_resolution?: TerminationDebtResolution | null;
}

// Borradores de liquidación que confirmar el egreso elimina (revirtiendo cuotas y adelantos) —
// nombre a propósito distinto de `confirm_blockers`: ya no bloquean, se absorben.
export interface TerminationDraftEntryToDiscard {
  entry_id: number;
  pay_period_id: number;
  // 'sac' = aguinaldo en borrador; period_label ya viene como "SAC 2do semestre 2026".
  period_type: PayPeriod['type'];
  period_label: string;
  start_date: string;
  end_date: string;
  period_status: 'open' | 'closed' | 'paid';
  // null sin employee_salaries_read.
  gross_amount: number | string | null;
  net_amount: number | string | null;
  has_adjustments: boolean;
  loan_installments: number;
  advances_linked: number;
}

export interface TerminationFormData {
  employee_id?: number;
  type: TerminationType;
  termination_date: string;
  notice_date?: string | null;
  notice_given?: TerminationNoticeGiven;
  notice_start_date?: string | null;
  notice_end_date?: string | null;
  cause_description?: string | null;
  employee_notice_omitted?: boolean;
  cct_cap_amount?: number | null;
  notes?: string | null;
  art80_delivered_at?: string | null;
}

export interface TerminationCalculationItem {
  key: string;
  label: string;
  group: 'remunerative' | 'indemnity';
  amount: number;
  // false: el concepto existe para este egreso pero no corresponde (con el motivo en `breakdown.reason`).
  applies: boolean;
  // true: se calcula solo para negociar el monto (mutuo acuerdo), no suma al total.
  reference_only: boolean;
  breakdown: Record<string, unknown>;
}

export interface TerminationCalculation {
  termination_id: number;
  type: TerminationType;
  termination_date: string;
  employee: { id: number; name: string; lastname: string; pay_type: Employee['pay_type']; hire_date: string };
  seniority: {
    years: number; months: number; days: number; total_months: number;
    fraction_over_three_months: boolean; years_for_severance: number; in_probation: boolean;
  };
  severance_base: {
    base: number; year: number | null; month: number | null;
    series: Array<{ year: number; month: number; amount: number; gross: number; non_remunerative: number; sac_adjustments: number; vacation: number }>;
  };
  cct_cap_amount: number | null;
  // Acuerdo de pago activo: la indemnización queda como referencia (se paga en cuotas).
  agreement?: { id: number; total_amount: number; agreement_date: string } | null;
  items: TerminationCalculationItem[];
  remunerative_total: number;
  indemnity_total: number;
  gross_total: number;
  deductions: {
    advances: { items: Array<{ id: number; date: string; amount: number }>; total: number };
    loans: {
      items: Array<{ loan_id: number; kind: 'fixed_installments' | 'discretionary'; currency: string; amount: number; installments: number; interest_waived: number }>;
      total_ars: number; has_usd: boolean; total_usd: number;
    };
    total: number;
  };
  net_estimate: number;
  uncovered_debt: number;
  warnings: string[];
}

export interface TerminationFinalLine {
  id: number;
  item_key: string | null;
  label: string;
  line_type: string;
  group: 'remunerative' | 'indemnity';
  amount: number;
  suggested_amount: number | null;
  edit_reason: string | null;
}

// Liquidación final del egreso. Sin employee_salaries_read solo llegan id y estado.
export interface TerminationFinalPayroll {
  id: number;
  status: 'draft' | 'confirmed' | 'paid';
  pay_period_id: number;
  paid_at?: string | null;
  signed_at?: string | null;
  gross_amount?: number;
  advances_deducted?: number;
  loan_installments_deducted?: number;
  net_amount?: number;
  remunerative_total?: number;
  indemnity_total?: number;
  lines?: TerminationFinalLine[];
}

export interface TerminationPendingDebt {
  total_ars: number;
  resolved: boolean;
  advances: { items: Array<{ id: number; date: string; amount: number }>; total: number };
  loans: {
    items: Array<{ loan_id: number; kind: string; currency: string; amount: number }>;
    total_ars: number; has_usd: boolean; total_usd: number;
  };
}

export interface TerminationDebtResolution {
  resolution: 'paid' | 'condoned';
  amount: number | null;
  resolved_at: string;
  payment_method?: 'efectivo' | 'transferencia' | null;
  notes?: string | null;
}

export interface TerminationAgreementInstallment {
  id: number;
  installment_number: number;
  due_date: string;
  amount: number;
  paid_at: string | null;
  payment_method: 'efectivo' | 'transferencia' | null;
  payment_proof_url?: string | null;
  payment_proof_name?: string | null;
  signature_url?: string | null;
  overdue: boolean;
}

// Acuerdo de pago de la indemnización en cuotas fijas. Sin employee_salaries_read solo llegan los datos básicos.
export interface TerminationAgreement {
  id: number;
  status: 'active' | 'cancelled';
  agreement_date: string;
  homologated: boolean;
  total_amount?: number;
  notes?: string | null;
  paid_total?: number;
  pending_total?: number;
  overdue_count?: number;
  installments?: TerminationAgreementInstallment[];
}

export interface TerminationAgreementFormData {
  total_amount: number;
  agreement_date: string;
  homologated: boolean;
  notes?: string;
  installments: Array<{ due_date: string; amount: number }>;
}

// Cuota vencida sin pagar (aviso del tablero).
export interface TerminationAgreementAlertItem {
  id: number;
  agreement_id: number;
  termination_id: number;
  employee: { id: number; name: string; lastname: string };
  installment_number: number;
  installments_total: number;
  due_date: string;
  amount: number;
  days_overdue: number;
}

// Egreso en borrador cuya fecha de egreso ya pasó, sin confirmar (aviso del tablero).
export interface TerminationPendingConfirmAlertItem {
  id: number;
  type: TerminationType;
  termination_date: string;
  days_overdue: number;
  employee: { id: number; name: string; lastname: string };
}

export const TERMINATION_TYPE_LABELS: Record<TerminationType, string> = {
  resignation: 'Renuncia',
  dismissal_with_cause: 'Despido con causa',
  dismissal_without_cause: 'Despido sin causa',
  mutual_agreement: 'Mutuo acuerdo',
};

export const TERMINATION_STATUS_LABELS: Record<TerminationStatus, string> = {
  draft: 'Borrador',
  confirmed: 'Confirmado',
  settled: 'Liquidado',
  cancelled: 'Anulado',
};

async function terminationRequest(url: string, options: RequestInit, fallbackError: string): Promise<EmployeeTermination> {
  const response = await TokenManager.authenticatedFetch(url, options);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || fallbackError);
  }
  return (await response.json()).data;
}

export class EmployeeTerminationService {
  static async getAll(filters: { employee_id?: number; status?: TerminationStatus } = {}): Promise<EmployeeTermination[]> {
    const params = new URLSearchParams();
    if (filters.employee_id) params.append('employee_id', String(filters.employee_id));
    if (filters.status) params.append('status', filters.status);
    const url = params.toString() ? `${API_BASE_URL}/employee-terminations?${params}` : `${API_BASE_URL}/employee-terminations`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener egresos');
    return (await response.json()).data || [];
  }

  static getById(id: number): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}`, {}, 'Error al obtener el egreso');
  }

  // Desglose de la liquidación del egreso (solo lectura). Requiere employee_salaries_read.
  static async getCalculation(id: number): Promise<TerminationCalculation> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employee-terminations/${id}/calculation`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al calcular la liquidación');
    }
    return (await response.json()).data;
  }

  // Genera o regenera (en borrador) la liquidación final. Requiere payroll_write y employee_salaries_read.
  static generateFinalPayroll(id: number): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}/final-payroll`, { method: 'POST' }, 'Error al generar la liquidación final');
  }

  // Corrige el monto de una línea de la liquidación final (en borrador), con motivo obligatorio.
  static editFinalLine(id: number, lineId: number, data: { amount: number; reason: string }): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}/final-payroll/lines/${lineId}`, { method: 'PUT', body: JSON.stringify(data) }, 'Error al corregir el monto');
  }

  // Resuelve la deuda pendiente de una sola vez: "paid" (devolvió la plata) o "condoned" (se perdona).
  static resolveDebt(id: number, data: { resolution: 'paid' | 'condoned'; payment_method?: 'efectivo' | 'transferencia'; notes?: string }): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}/debt`, { method: 'POST', body: JSON.stringify(data) }, 'Error al resolver la deuda');
  }

  // Acuerdo de pago de la indemnización. Requiere termination_agreements_write y employee_salaries_read.
  static createAgreement(id: number, data: TerminationAgreementFormData): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}/agreement`, { method: 'POST', body: JSON.stringify(data) }, 'Error al crear el acuerdo');
  }

  static updateAgreement(id: number, data: TerminationAgreementFormData): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}/agreement`, { method: 'PUT', body: JSON.stringify(data) }, 'Error al actualizar el acuerdo');
  }

  static cancelAgreement(id: number, reason: string): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}/agreement/cancel`, { method: 'PUT', body: JSON.stringify({ reason }) }, 'Error al anular el acuerdo');
  }

  static async payInstallment(
    id: number,
    installmentNumber: number,
    data: { payment_method: 'efectivo' | 'transferencia'; paid_at?: string },
    files: { proof?: File | null; signature?: File | null } = {}
  ): Promise<void> {
    const formData = new FormData();
    formData.append('payment_method', data.payment_method);
    if (data.paid_at) formData.append('paid_at', data.paid_at);
    if (files.proof) formData.append('file', files.proof);
    if (files.signature) formData.append('signature', files.signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/employee-terminations/${id}/agreement/installments/${installmentNumber}/pay`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al registrar el pago de la cuota');
    }
  }

  static async getAgreementAlerts(): Promise<TerminationAgreementAlertItem[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employee-terminations/agreement-alerts`);
    if (!response.ok) throw new Error('Error al obtener avisos de cuotas');
    return (await response.json()).data || [];
  }

  static create(data: TerminationFormData): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations`, { method: 'POST', body: JSON.stringify(data) }, 'Error al cargar el egreso');
  }

  static update(id: number, data: Partial<TerminationFormData>): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}`, { method: 'PUT', body: JSON.stringify(data) }, 'Error al actualizar el egreso');
  }

  static confirm(id: number, data?: { discard_draft_entries?: boolean }): Promise<EmployeeTermination> {
    return terminationRequest(
      `${API_BASE_URL}/employee-terminations/${id}/confirm`,
      { method: 'PUT', body: data ? JSON.stringify(data) : undefined },
      'Error al confirmar el egreso'
    );
  }

  static async getPendingConfirmAlerts(): Promise<TerminationPendingConfirmAlertItem[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employee-terminations/pending-confirm-alerts`);
    if (!response.ok) throw new Error('Error al obtener avisos de egresos pendientes de confirmar');
    return (await response.json()).data || [];
  }

  static cancel(id: number, reason: string): Promise<EmployeeTermination> {
    return terminationRequest(`${API_BASE_URL}/employee-terminations/${id}/cancel`, { method: 'PUT', body: JSON.stringify({ reason }) }, 'Error al anular el egreso');
  }

  static async uploadDocument(
    id: number,
    data: { title: string; notes?: string; document_category_id?: number | null },
    file: File
  ): Promise<void> {
    const formData = new FormData();
    formData.append('title', data.title);
    if (data.notes) formData.append('notes', data.notes);
    if (data.document_category_id) formData.append('document_category_id', String(data.document_category_id));
    formData.append('file', file);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/employee-terminations/${id}/documents`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al cargar el documento');
    }
  }

  static async deleteDocument(id: number, docId: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employee-terminations/${id}/documents/${docId}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Error al eliminar el documento');
  }
}

// --- SELF-SERVICE (Portal del Empleado) ---
export class SelfService {
  static async getMyProfile(): Promise<Employee> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/profile`);
    if (!response.ok) throw new Error('Error al obtener mi perfil');
    return (await response.json()).data;
  }

  static async getMyDocuments(): Promise<EntityDocument[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/documents`);
    if (!response.ok) throw new Error('Error al obtener mis documentos');
    return (await response.json()).data || [];
  }

  static async getMyTimeEntries(from?: string, to?: string): Promise<TimeEntry[]> {
    const params = new URLSearchParams();
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    
    const url = `${API_BASE_URL}/me/time-entries${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener mis horas');
    return (await response.json()).data || [];
  }

  static async getMyAttendance(): Promise<Attendance[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/attendance`);
    if (!response.ok) throw new Error('Error al obtener mis ausencias');
    return (await response.json()).data || [];
  }

  static async getMySafetyEquipment(): Promise<SafetyEquipment[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/safety-equipment`);
    if (!response.ok) throw new Error('Error al obtener mi EPP');
    return (await response.json()).data || [];
  }

  static async getMyToolsInRepair(): Promise<Tool[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/tools-in-repair`);
    if (!response.ok) throw new Error('Error al obtener mis herramientas en reparación');
    return (await response.json()).data || [];
  }

  static async getMyAdvances(): Promise<SalaryAdvance[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/salary-advances`);
    if (!response.ok) throw new Error('Error al obtener mis adelantos');
    return (await response.json()).data || [];
  }

  static async requestAdvance(data: { amount: number; notes?: string }): Promise<SalaryAdvance> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/salary-advances`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error((await response.json()).error || 'Error al solicitar el adelanto');
    return (await response.json()).data;
  }

  static async cancelMyAdvance(id: number): Promise<SalaryAdvance> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/salary-advances/${id}/cancel`, {
      method: 'PUT',
    });
    if (!response.ok) throw new Error((await response.json()).error || 'Error al cancelar el adelanto');
    return (await response.json()).data;
  }

  static async getMyLoans(): Promise<Loan[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/loans`);
    if (!response.ok) throw new Error('Error al obtener mis préstamos');
    return (await response.json()).data || [];
  }

  static async requestLoan(data: { amount: number; notes?: string; requested_num_installments?: number }): Promise<Loan> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/loans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error((await response.json()).error || 'Error al solicitar el préstamo');
    return (await response.json()).data;
  }

  static async cancelMyLoan(id: number): Promise<Loan> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/loans/${id}/cancel`, {
      method: 'PUT',
    });
    if (!response.ok) throw new Error((await response.json()).error || 'Error al cancelar el préstamo');
    return (await response.json()).data;
  }

  static async getMyPayroll(): Promise<PayrollEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/payroll`);
    if (!response.ok) throw new Error('Error al obtener mis liquidaciones');
    return (await response.json()).data || [];
  }

  static async getMyLeaveRequests(): Promise<LeaveRequest[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/leave-requests`);
    if (!response.ok) throw new Error('Error al obtener mis solicitudes');
    return (await response.json()).data || [];
  }

  static async getMyVacationBalance(): Promise<LeaveBalance> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/vacation-balance`);
    if (!response.ok) throw new Error('Error al obtener mi saldo de vacaciones');
    return (await response.json()).data;
  }
}

// ==================== PAYROLL FLEXIBLE SYSTEM ====================

export interface Holiday {
  id: number;
  date: string;
  name: string;
}

export interface PayrollConcept {
  id: number;
  name: string;
  code: string;
  calc_type: 'hourly' | 'fixed';
  sort_order: number;
  is_active: boolean;
  is_crane_hours?: boolean;
}

export interface EmployeeRate {
  id: number;
  employee_id: number;
  concept_id: number | null;
  rate: number;
  guild_rate: number | null;
  extras_rate: number | null;
  concept?: PayrollConcept;
}

export interface PayrollLine {
  id: number;
  payroll_entry_id: number;
  concept_id: number | null;
  label: string;
  quantity: number;
  rate: number;
  subtotal: number;
  line_type: 'regular' | 'extras_50' | 'extras_100' | 'holiday' | 'fixed' | 'retroactive' | 'vacation' | 'medical_leave' | 'justified' | 'medical_leave_deduction' | 'vacation_deduction' | 'absence_deduction' | 'sac' | 'sac_adjustment'
    | 'final_days' | 'sac_proportional' | 'vacation_unused' | 'vacation_unused_sac' | 'notice_pay' | 'notice_pay_sac' | 'month_integration' | 'month_integration_sac' | 'severance' | 'severance_agreed' | 'overpaid_deduction' | 'employee_notice_deduction';
  source_period_id: number | null;
  // Solo liquidación final: lo que propuso el cálculo y el motivo con el que se corrigió el monto.
  suggested_amount?: number | null;
  edit_reason?: string | null;
  item_key?: string | null;
  concept?: PayrollConcept;
}

export class HolidayService {
  static async getAll(year?: number): Promise<Holiday[]> {
    const params = year ? `?year=${year}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/holidays${params}`);
    if (!response.ok) throw new Error('Error al obtener feriados');
    return (await response.json()).data || [];
  }

  static async create(data: { date: string; name: string }): Promise<Holiday> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/holidays`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || 'Error al crear feriado');
    }
    return (await response.json()).data;
  }

  static async bulkCreate(holidays: { date: string; name: string }[]): Promise<Holiday[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/holidays/bulk`, {
      method: 'POST',
      body: JSON.stringify({ holidays }),
    });
    if (!response.ok) throw new Error('Error al crear feriados');
    return (await response.json()).data || [];
  }

  static async update(id: number, data: { date?: string; name?: string }): Promise<Holiday> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/holidays/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al actualizar feriado');
    return (await response.json()).data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/holidays/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Error al eliminar feriado');
  }
}

export class PayrollConceptService {
  static async getAll(activeOnly = false): Promise<PayrollConcept[]> {
    const params = activeOnly ? '?active=true' : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-concepts${params}`);
    if (!response.ok) throw new Error('Error al obtener conceptos');
    return (await response.json()).data || [];
  }

  static async create(data: { name: string; code: string; calc_type?: string; sort_order?: number }): Promise<PayrollConcept> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-concepts`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || 'Error al crear concepto');
    }
    return (await response.json()).data;
  }

  static async update(id: number, data: Partial<PayrollConcept>): Promise<PayrollConcept> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-concepts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al actualizar concepto');
    return (await response.json()).data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-concepts/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Error al eliminar concepto');
  }
}

export class EmployeeRateService {
  static async getByEmployee(employeeId: number): Promise<EmployeeRate[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employee-rates/${employeeId}`);
    if (!response.ok) throw new Error('Error al obtener tarifas');
    return (await response.json()).data || [];
  }

  static async upsert(data: {
    employee_id: number;
    concept_id?: number | null;
    rate: number;
    guild_rate?: number | null;
    extras_rate?: number | null;
  }): Promise<EmployeeRate> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employee-rates`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || 'Error al guardar tarifa');
    }
    return (await response.json()).data;
  }

  static async bulkSave(employeeId: number, rates: Array<{
    concept_id?: number | null;
    rate: number;
    guild_rate?: number | null;
    extras_rate?: number | null;
  }>): Promise<EmployeeRate[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employee-rates/bulk`, {
      method: 'POST',
      body: JSON.stringify({ employee_id: employeeId, rates }),
    });
    if (!response.ok) throw new Error('Error al guardar tarifas');
    return (await response.json()).data || [];
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employee-rates/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Error al eliminar tarifa');
  }
}
// --- GUILDS ---
export interface Guild {
  id: number;
  name: string;
  code: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGuildData {
  name: string;
  code: string;
  is_active?: boolean;
}

export class GuildService {
  static async getAll(): Promise<Guild[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/guilds`);
    if (!response.ok) throw new Error('Error al obtener gremios');
    return response.json();
  }

  static async getById(id: number): Promise<Guild> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/guilds/${id}`);
    if (!response.ok) throw new Error('Error al obtener gremio');
    return response.json();
  }

  static async create(data: CreateGuildData): Promise<Guild> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/guilds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al crear gremio');
    return response.json();
  }

  static async update(id: number, data: Partial<CreateGuildData>): Promise<Guild> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/guilds/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al actualizar gremio');
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/guilds/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Error al eliminar gremio');
  }

  static async applyIncrease(id: number, body: { percentage: number; categoryIds: number[]; notes?: string }): Promise<{ message: string; summary: unknown }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/guilds/${id}/apply-increase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Error al aplicar aumento');
    }
    return response.json();
  }
}

// --- EMPLOYER COSTS ---
export interface EmployerCostCategory {
  id: number;
  name: string;
  code: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployerCostCategoryData {
  name: string;
  code: string;
  is_active?: boolean;
}

export interface EmployerCost {
  id: number;
  category_id: number;
  month: number;
  year: number;
  amount: number;
  file_url?: string;
  notes?: string;
  created_by?: number;
  updated_by?: number;
  createdAt: string;
  updatedAt: string;
  category?: EmployerCostCategory;
}

export interface CreateEmployerCostData {
  category_id: number;
  month: number;
  year: number;
  amount: number;
  notes?: string;
}

export class EmployerCostCategoryService {
  static async getAll(): Promise<EmployerCostCategory[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employer-cost-categories`);
    if (!response.ok) throw new Error('Error al obtener categorías de costos');
    return response.json();
  }

  static async create(data: CreateEmployerCostCategoryData): Promise<EmployerCostCategory> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employer-cost-categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al crear categoría de costo');
    return response.json();
  }

  static async update(id: number, data: Partial<CreateEmployerCostCategoryData>): Promise<EmployerCostCategory> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employer-cost-categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al actualizar categoría de costo');
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employer-cost-categories/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Error al eliminar categoría de costo');
  }
}

export class EmployerCostService {
  static async getAll(params?: { category_id?: number; start_date?: string; end_date?: string }): Promise<EmployerCost[]> {
    let url = `${API_BASE_URL}/employer-costs`;
    if (params) {
      const query = new URLSearchParams();
      if (params.category_id) query.append('category_id', params.category_id.toString());
      if (params.start_date) query.append('start_date', params.start_date);
      if (params.end_date) query.append('end_date', params.end_date);
      url += `?${query.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener costos');
    return response.json();
  }

  static async create(data: CreateEmployerCostData, file?: File | null): Promise<EmployerCost> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });
    if (file) {
      formData.append('file', file);
    }

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/employer-costs`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error('Error al registrar costo');
    return response.json();
  }

  static async update(id: number, data: Partial<CreateEmployerCostData>, file?: File | null): Promise<EmployerCost> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });
    if (file) {
      formData.append('file', file);
    }

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/employer-costs/${id}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error('Error al actualizar costo');
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/employer-costs/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Error al eliminar costo');
  }
}

// --- LOANS ---
export interface Loan {
  id: number;
  employee_id: number;
  currency: 'USD' | 'ARS';
  start_date: string;
  amount: number;
  requested_amount?: number | null;
  interest_rate_percent?: number | null;
  exchange_rate_at_origin?: number | null;
  amount_ars_at_origin?: number | null;
  remaining_balance: number;
  payment_method?: 'efectivo' | 'transferencia' | null;
  notes?: string;
  rejection_reason?: string | null;
  status: 'pending' | 'approved' | 'active' | 'rejected' | 'completed' | 'cancelled';
  // Rediseño de cuota fija — los préstamos viejos quedan plan_type:'discretionary' (formato
  // congelado, sin tocar) y siguen usando interest_rate_percent + "Aplicar interés" manual.
  // Todo préstamo nuevo se crea siempre 'fixed_installments'.
  plan_type: 'discretionary' | 'fixed_installments';
  num_installments?: number | null;
  requested_num_installments?: number | null;
  monthly_interest_percent?: number | null;
  installment_amount?: number | null;
  due_period_type?: 'first_half' | 'second_half' | null;
  // null en préstamos `discretionary`. En quincenal cada cuota cobra la mitad del interés mensual.
  installment_frequency?: 'monthly' | 'biweekly' | null;
  requested_by?: number;
  approved_by?: number;
  approved_at?: string | null;
  paid_by?: number;
  paid_at?: string | null;
  payment_proof_url?: string | null;
  payment_proof_key?: string | null;
  payment_proof_name?: string | null;
  signature_url?: string | null;
  signature_key?: string | null;
  signature_name?: string | null;
  conflict_warning?: string | null;
  created_by?: number;
  updated_by?: number;
  createdAt: string;
  updatedAt: string;
  employee?: Employee;
  payments?: LoanPayment[];
  interestApplications?: LoanInterestApplication[];
  installments?: LoanInstallment[];
  // true si se puede reprogramar/cancelar: cuota fija, active/approved, sin ninguna cuota
  // descontada ni vinculada, sin pagos registrados. Solo viene en getAll (api_conmomet#getAll).
  can_change?: boolean;
  cancelled_at?: string | null;
  cancelled_by?: number | null;
  cancellation_reason?: string | null;
  cancelledBy?: { id: number; name: string; lastname: string };
}

export interface LoanInstallment {
  id: number;
  loan_id: number;
  installment_number: number;
  due_month: number;
  due_year: number;
  due_period_type: 'first_half' | 'second_half';
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
  remaining_principal_after: number;
  // `partial`/`deferred`: se descontó menos que la cuota, o nada, y la diferencia pasó a los saldos
  // postergados (las cuotas `carryover`, al final del plan).
  status: 'scheduled' | 'deducted' | 'prepaid' | 'cancelled' | 'partial' | 'deferred';
  kind?: 'planned' | 'carryover';
  paid_amount?: number | null;
  carried_amount?: number | null;
  adjustment_reason?: string | null;
  adjusted_at?: string | null;
  payroll_entry_id?: number | null;
  // La liquidación donde está la cuota (detalle del préstamo y portal).
  payrollEntry?: {
    id: number;
    status: 'draft' | 'confirmed' | 'paid';
    payPeriod?: { id: number; type: string; month: number; year: number } | null;
  } | null;
  loan_payment_id?: number | null;
  deducted_at?: string | null;
  // Solo vienen en el detalle de liquidación (PayrollEntry.loanInstallments) — moneda del
  // préstamo y, si es USD, la cotización/fecha con la que se convirtió esta cuota a pesos.
  loan?: {
    id: number;
    currency: 'ARS' | 'USD';
    amount?: number;
    num_installments?: number | null;
    installment_amount?: number | null;
    deferred_balance?: number;
  };
  payment?: { id: number; exchange_rate: number | null; amount_ars: number | null; date: string };
}

// Cuota tal como viene en una liquidación (PayrollEntry.loanInstallments).
export type PayrollLoanInstallment = Pick<
  LoanInstallment,
  'id' | 'loan_id' | 'installment_number' | 'principal_amount' | 'interest_amount' | 'total_amount' | 'loan' | 'payment'
  | 'kind' | 'status' | 'paid_amount' | 'carried_amount' | 'adjustment_reason'
>;

export interface LoanDue {
  due_year: number;
  due_month: number;
  due_period_type: 'first_half' | 'second_half';
}

// Cómo queda el calendario pendiente de un préstamo después de un cambio (real o de vista previa).
export interface LoanSchedulePreview {
  queue: (LoanDue & { installment_number: number; total_amount: number })[];
  deferred_balance: number;
  last_due: LoanDue | null;
  pending_count: number;
}

export interface LoanDeductionResult extends LoanSchedulePreview {
  preview: boolean;
  amount_due: number;
  amount_paid: number;
  carried: number;
  entry: { id: number; loan_installments_deducted: number; net_amount: number };
}

export interface CarryoverInterestData {
  base_type: 'deferred_balance' | 'fixed_amount';
  rate_percent?: number;
  amount?: number;
  notes?: string;
  preview?: boolean;
}

export interface CarryoverInterestResult extends LoanSchedulePreview {
  preview: boolean;
  base: number;
  interest_amount: number;
}

export interface LoanInterestApplication {
  id: number;
  loan_id: number;
  applied_at: string;
  // null en un interés de monto fijo.
  rate_percent_used: number | null;
  capital_before: number;
  interest_amount: number;
  capital_after: number;
  notes?: string;
  applied_by?: number;
  appliedBy?: { id: number; name: string; lastname: string };
  // Cuota fija: `deferred_balance` / `fixed_amount`; `capital_before/after` son el saldo postergado.
  base_type?: 'remaining_balance' | 'deferred_balance' | 'fixed_amount';
  status?: 'active' | 'cancelled';
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  cancelledBy?: { id: number; name: string; lastname: string };
}

export interface LoanPayment {
  id: number;
  loan_id: number;
  date: string;
  amount: number;
  exchange_rate?: number | null;
  amount_ars?: number | null;
  payroll_entry_id?: number;
  loan_installment_id?: number | null;
  payrollEntry?: { id: number; pay_period_id: number; status?: 'draft' | 'confirmed' | 'paid'; payPeriod?: PayPeriod };
  notes?: string;
  created_by?: number;
  createdAt: string;
  updatedAt: string;
}

// Todo préstamo nuevo es siempre de cuota fija. Moneda ARS por defecto; en USD, `currency` y
// `exchange_rate_at_origin` son obligatorios (ver api_conmomet/controllers/loanController.js).
export interface CreateLoanData {
  employee_id: number;
  start_date: string;
  amount: number;
  currency?: 'ARS' | 'USD';
  exchange_rate_at_origin?: number;
  num_installments: number;
  monthly_interest_percent?: number;
  installment_frequency?: 'monthly' | 'biweekly';
  payment_method?: 'efectivo' | 'transferencia';
  notes?: string;
  mark_as_paid?: boolean;
}

export interface CreateLoanPaymentData {
  loan_id: number;
  date: string;
  amount: number;
  exchange_rate?: number;
  amount_ars?: number;
  payroll_entry_id?: number;
  notes?: string;
}

export class LoanService {
  static async getAll(params?: { status?: string; employee_id?: number; q?: string; include_closed?: boolean }): Promise<Loan[]> {
    let url = `${API_BASE_URL}/loans`;
    if (params) {
      const query = new URLSearchParams();
      if (params.status) query.append('status', params.status);
      if (params.employee_id) query.append('employee_id', params.employee_id.toString());
      if (params.q) query.append('q', params.q);
      if (params.include_closed) query.append('include_closed', 'true');
      url += `?${query.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener préstamos');
    return response.json();
  }

  static async getById(id: number): Promise<Loan> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${id}`);
    if (!response.ok) throw new Error('Error al obtener préstamo');
    return response.json();
  }

  static async create(data: CreateLoanData, file?: File | null, signature?: File | null): Promise<Loan> {
    const formData = new FormData();
    formData.append('employee_id', data.employee_id.toString());
    formData.append('start_date', data.start_date);
    formData.append('amount', data.amount.toString());
    if (data.currency) formData.append('currency', data.currency);
    if (data.exchange_rate_at_origin !== undefined) formData.append('exchange_rate_at_origin', data.exchange_rate_at_origin.toString());
    formData.append('num_installments', data.num_installments.toString());
    if (data.monthly_interest_percent !== undefined) formData.append('monthly_interest_percent', data.monthly_interest_percent.toString());
    if (data.installment_frequency) formData.append('installment_frequency', data.installment_frequency);
    if (data.payment_method) formData.append('payment_method', data.payment_method);
    if (data.notes) formData.append('notes', data.notes);
    if (data.mark_as_paid !== undefined) formData.append('mark_as_paid', data.mark_as_paid.toString());
    if (file) formData.append('file', file);
    if (signature) formData.append('signature', signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/loans`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Error al crear préstamo');
    return response.json();
  }

  static async addPayment(loanId: number, data: CreateLoanPaymentData): Promise<LoanPayment> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loan-payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al registrar pago');
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Error al eliminar préstamo');
  }

  static async approve(id: number, data?: {
    amount?: number;
    currency?: 'ARS' | 'USD';
    exchange_rate_at_origin?: number;
    num_installments?: number;
    monthly_interest_percent?: number;
    installment_frequency?: 'monthly' | 'biweekly';
    payment_method?: 'efectivo' | 'transferencia';
    notes?: string;
    start_date?: string;
    mark_as_paid?: boolean;
  }, file?: File | null, signature?: File | null): Promise<Loan> {
    const formData = new FormData();
    if (data?.amount !== undefined) formData.append('amount', data.amount.toString());
    if (data?.currency) formData.append('currency', data.currency);
    if (data?.exchange_rate_at_origin !== undefined) formData.append('exchange_rate_at_origin', data.exchange_rate_at_origin.toString());
    if (data?.num_installments !== undefined) formData.append('num_installments', data.num_installments.toString());
    if (data?.monthly_interest_percent !== undefined) formData.append('monthly_interest_percent', data.monthly_interest_percent.toString());
    if (data?.installment_frequency) formData.append('installment_frequency', data.installment_frequency);
    if (data?.payment_method) formData.append('payment_method', data.payment_method);
    if (data?.notes !== undefined) formData.append('notes', data.notes);
    if (data?.start_date) formData.append('start_date', data.start_date);
    if (data?.mark_as_paid !== undefined) formData.append('mark_as_paid', data.mark_as_paid.toString());
    if (file) formData.append('file', file);
    if (signature) formData.append('signature', signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/loans/${id}/approve`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Error al aprobar préstamo');
    return response.json();
  }

  static async markAsPaid(id: number, data: { payment_method: 'efectivo' | 'transferencia' }, file?: File | null, signature?: File | null): Promise<Loan> {
    const formData = new FormData();
    formData.append('payment_method', data.payment_method);
    if (file) formData.append('file', file);
    if (signature) formData.append('signature', signature);

    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/loans/${id}/mark-paid`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Error al marcar el préstamo como pagado');
    return response.json();
  }

  static async reject(id: number, notes?: string): Promise<Loan> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${id}/reject`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    });
    if (!response.ok) throw new Error('Error al rechazar préstamo');
    return response.json();
  }

  static async applyInterest(id: number, data?: { rate_percent?: number; notes?: string }): Promise<{ loan: Loan; application: LoanInterestApplication }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${id}/apply-interest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data || {}),
    });
    if (!response.ok) throw new Error('Error al aplicar interés');
    return response.json();
  }

  // Interés por postergación en un préstamo de cuota fija. Con `preview` no guarda nada.
  static async applyCarryoverInterest(id: number, data: CarryoverInterestData): Promise<CarryoverInterestResult> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${id}/apply-interest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Error al aplicar interés');
    return response.json();
  }

  static async cancelInterest(loanId: number, applicationId: number, reason: string): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${loanId}/interest-applications/${applicationId}/cancel`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Error al anular el interés');
  }

  // Liquidación por baja (renuncia/despido) — no es cancelación anticipada por elección del
  // empleado. Cobra completa la cuota de la quincena en curso y liquida el resto solo a capital.
  static async settle(id: number, data?: { reason?: 'resignation' | 'dismissal' | 'other'; notes?: string }): Promise<{ loan: Loan; total_charged: number }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${id}/settle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data || {}),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Error al liquidar el préstamo');
    return response.json();
  }

  // Editar los términos y rearmar el plan de un préstamo sin ninguna cuota descontada — conserva
  // comprobante, firma y paid_at (no es una nueva entrega, es el mismo préstamo reprogramado).
  static async reschedule(id: number, data: {
    amount: number;
    num_installments: number;
    monthly_interest_percent?: number;
    installment_frequency: 'monthly' | 'biweekly';
    start_date: string;
    notes?: string;
    justification: string;
  }): Promise<Loan> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${id}/reschedule`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Error al reprogramar el préstamo');
    return response.json();
  }

  // Préstamo cargado por error, sin ninguna cuota descontada — no se destruye, queda `cancelled`.
  static async cancel(id: number, justification: string): Promise<Loan> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loans/${id}/cancel`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ justification }),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Error al cancelar el préstamo');
    return response.json();
  }
}

// Términos de cuota fija de un préstamo, usados como snapshot "antes"/"después" en LoanChangeAlert.
export interface LoanTermsSnapshot {
  amount: number;
  num_installments: number;
  monthly_interest_percent: number | null;
  installment_frequency: 'monthly' | 'biweekly' | null;
  start_date: string;
}

// Aviso a Socios Gerentes de una reprogramación o cancelación de préstamo (ver FLOWS.md §43).
// Mismo patrón que SalaryAdvanceDeletionAlert: registro inmutable, revision fija '1'.
export interface LoanChangeAlert {
  id: number;
  loan_id: number;
  employee_id: number;
  action: 'rescheduled' | 'cancelled';
  justification: string;
  previous_terms: LoanTermsSnapshot;
  // null en una cancelación — no hay términos nuevos.
  new_terms: LoanTermsSnapshot | null;
  created_by: number | null;
  created_at: string;
  employee?: Pick<Employee, 'id' | 'name' | 'lastname'>;
  loan?: { id: number; status: string };
  createdBy?: { id: number; name: string; lastname: string };
}

export class LoanChangeAlertService {
  static async getAll(): Promise<LoanChangeAlert[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/loan-change-alerts`);
    if (!response.ok) throw new Error('Error al obtener avisos');
    return (await response.json()).data || [];
  }
}

// --- SYSTEM SETTINGS ---
export interface SystemSetting {
  id: number;
  max_loan_amount_ars: number;
  oca_budget_notification_user_id?: number | null;
  ocaBudgetNotificationUser?: { id: number; name: string; lastname: string };
  // Alícuotas de IVA disponibles al cargar una factura. Arranca solo con 21%.
  invoice_iva_rates?: number[] | null;
  // Fuente de la cotización del dólar usada para descontar cuotas de préstamos en USD.
  usd_rate_casa: 'oficial' | 'blue' | 'mayorista' | 'bolsa';
  usd_rate_side: 'venta' | 'compra';
  // Semana laboral de la empresa: define los días hábiles de las vacaciones proporcionales.
  work_week: 'mon_fri' | 'mon_sat';
}

export class SystemSettingService {
  static async get(): Promise<SystemSetting> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/system-settings`);
    if (!response.ok) throw new Error('Error al obtener la configuración general');
    const data = await response.json();
    return data.data;
  }

  static async update(data: {
    max_loan_amount_ars?: number;
    oca_budget_notification_user_id?: number | null;
    invoice_iva_rates?: number[];
    usd_rate_casa?: 'oficial' | 'blue' | 'mayorista' | 'bolsa';
    usd_rate_side?: 'venta' | 'compra';
    work_week?: 'mon_fri' | 'mon_sat';
  }): Promise<SystemSetting> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/system-settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al actualizar la configuración');
    const result = await response.json();
    return result.data;
  }
}

// Tipos de actualización de precios (FLOWS.md §109): catálogo configurable que comparten la OC y los ajustes. Se referencian por `key`.
export interface AdjustmentTypeRecord {
  id: number;
  key: string;
  name: string;
  active: boolean;
  is_system: boolean;
  sort_order: number;
}

export class AdjustmentTypeService {
  /** `includeInactive`: también los desactivados (para mostrar el nombre de lo que ya los usa y para la pantalla de administración). */
  static async list(includeInactive = false): Promise<AdjustmentTypeRecord[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/adjustment-types${includeInactive ? '?include_inactive=1' : ''}`);
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al obtener los tipos de actualización');
    const data = await response.json();
    return data.data || [];
  }

  static async create(body: { name: string; sort_order?: number }): Promise<AdjustmentTypeRecord> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/adjustment-types`, { method: 'POST', body: JSON.stringify(body) });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al crear el tipo de actualización');
    return (await response.json()).data;
  }

  static async update(id: number, body: { name?: string; sort_order?: number; active?: boolean }): Promise<AdjustmentTypeRecord> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/adjustment-types/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al actualizar el tipo de actualización');
    return (await response.json()).data;
  }
}

// --- DATOS DE MI EMPRESA + ARCA (PLAN_ARCA.md §3.0, FLOWS.md §64) ---
export type CompanyVatCondition = 'responsable_inscripto' | 'monotributo' | 'exento';
export type FceTransferOption = 'SCA' | 'ADC';

export interface CompanyProfile {
  id: number;
  legal_name: string | null;
  display_name: string | null;
  cuit: string | null;
  address_street: string | null;
  address_number: string | null;
  address_locality: string | null;
  address_province: string | null;
  vat_condition: CompanyVatCondition;
  iibb_number: string | null;
  activity_start_date: string | null;
  email: string | null;
  phone: string | null;
  fce_transfer_option: FceTransferOption;
}

export type CompanyProfileInput = Partial<Omit<CompanyProfile, 'id'>>;

export interface CompanyPointOfSale {
  id: number;
  number: number;
  usage_description: string | null;
  type: 'web_service' | 'manual';
  address: string | null;
  is_default: boolean;
  is_active: boolean;
}

export type CompanyPointOfSaleInput = Partial<Omit<CompanyPointOfSale, 'id'>> & { number: number };

export interface CompanyBankAccount {
  id: number;
  bank_name: string;
  cbu: string;
  alias: string | null;
  currency: 'ARS' | 'USD' | null;
  is_default: boolean;
  is_active: boolean;
}

export type CompanyBankAccountInput = Partial<Omit<CompanyBankAccount, 'id'>> & { bank_name: string; cbu: string };

export interface ArcaCertificateInfo {
  ok: boolean;
  subject?: string | null;
  expires_at?: string;
  days_left?: number;
  expiring_soon?: boolean;
  error?: string;
}

// Estado de la integración, sin llamar a ARCA.
export interface ArcaStatus {
  enabled: boolean;
  env: 'homologacion' | 'produccion' | null;
  cuit: string | null;
  config_error: string | null;
  certificate: ArcaCertificateInfo | null;
  cuit_matches_profile: boolean | null;
  cuit_mismatch_blocks: boolean;
}

export interface CompanySettings {
  profile: CompanyProfile;
  points_of_sale: CompanyPointOfSale[];
  bank_accounts: CompanyBankAccount[];
  arca: ArcaStatus;
}

type ArcaStep<T> = ({ ok: true } & T) | { ok: false; error: string };

export interface ArcaTestResult extends ArcaStatus {
  dummy: ArcaStep<{ servers: { app_server?: string; db_server?: string; auth_server?: string } }>;
  login: ArcaStep<{ expires_at: string; source: 'cache' | 'login' }>;
  points_of_sale?: ArcaStep<{ items: Array<{ number: number; emission_type: string | null; blocked: boolean; deactivated_at: string | null }> }>;
  last_authorized?: {
    ok: boolean;
    items: Array<{ pos_number: number; cbte_tipo: number; label: string; ok: boolean; number?: number; error?: string }>;
  };
  usd_rate?: ArcaStep<{ currency: string; rate: number; date: string | null }>;
  // Seguimiento de FCE (wsfecred): servicio aparte, con su propia autorización en ARCA.
  fce_tracking?: ArcaStep<{ expires_at: string; source: 'cache' | 'login' }>;
}

export interface ArcaPointValidation {
  env: 'homologacion' | 'produccion';
  enforced: boolean;
  has_problems: boolean;
  results: Array<{ id: number; number: number; state: 'ok' | 'not_found' | 'blocked'; emission_type: string | null }>;
  arca_points: Array<{ number: number; emission_type: string | null; blocked: boolean; deactivated_at: string | null }>;
}

async function companyRequest<T>(path: string, method: string, body?: unknown, fallback = 'Error al comunicarse con el servidor'): Promise<T> {
  const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/company-settings${path}`, {
    method,
    ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || fallback);
  return (await response.json()).data as T;
}

export class CompanySettingsService {
  static get(): Promise<CompanySettings> {
    return companyRequest('', 'GET', undefined, 'Error al cargar los datos de la empresa');
  }
  static updateProfile(data: CompanyProfileInput): Promise<CompanyProfile> {
    return companyRequest('/profile', 'PUT', data, 'Error al guardar los datos de la empresa');
  }
  static createPointOfSale(data: CompanyPointOfSaleInput): Promise<CompanyPointOfSale> {
    return companyRequest('/points-of-sale', 'POST', data, 'Error al crear el punto de venta');
  }
  static updatePointOfSale(id: number, data: Partial<CompanyPointOfSaleInput>): Promise<CompanyPointOfSale> {
    return companyRequest(`/points-of-sale/${id}`, 'PUT', data, 'Error al guardar el punto de venta');
  }
  static deletePointOfSale(id: number): Promise<{ id: number }> {
    return companyRequest(`/points-of-sale/${id}`, 'DELETE', undefined, 'Error al eliminar el punto de venta');
  }
  static createBankAccount(data: CompanyBankAccountInput): Promise<CompanyBankAccount> {
    return companyRequest('/bank-accounts', 'POST', data, 'Error al crear la cuenta bancaria');
  }
  static updateBankAccount(id: number, data: Partial<CompanyBankAccountInput>): Promise<CompanyBankAccount> {
    return companyRequest(`/bank-accounts/${id}`, 'PUT', data, 'Error al guardar la cuenta bancaria');
  }
  static deleteBankAccount(id: number): Promise<{ id: number }> {
    return companyRequest(`/bank-accounts/${id}`, 'DELETE', undefined, 'Error al eliminar la cuenta bancaria');
  }
  static testArcaConnection(): Promise<ArcaTestResult> {
    return companyRequest('/arca/test', 'POST', {}, 'Error al probar la conexión con ARCA');
  }
  static validateArcaPointsOfSale(): Promise<ArcaPointValidation> {
    return companyRequest('/arca/validate-points-of-sale', 'POST', {}, 'Error al validar los puntos de venta con ARCA');
  }
}

// --- FACTURACIÓN ---
export type VoucherType = 'A' | 'B' | 'C' | 'E' | 'sin_factura';
export type InvoiceStatus = 'pending' | 'paid' | 'cancelled';
// Estado de la emisión por ARCA (distinto del de cobro): manual = cargada a mano, draft = borrador para emitir,
// authorizing = se mandó a ARCA y falta confirmar, authorized = emitida con CAE, rejected = ARCA la rechazó.
export type InvoiceArcaStatus = 'manual' | 'draft' | 'authorizing' | 'authorized' | 'rejected';
export type InvoiceSource = 'manual' | 'arca';
// Factura o sus notas: una nota de crédito acredita (anula total o parcialmente) una factura emitida y una de débito suma un cargo.
export type InvoiceKind = 'invoice' | 'credit_note' | 'debit_note';
export type InvoiceConcept = 'materials' | 'labor' | 'other' | 'adjustment' | 'oca';
// Clave de un tipo del catálogo AdjustmentTypes (FLOWS.md §109): 'ipc_indec', 'uocra', 'other' y los que se agreguen en Configuración General.
export type AdjustmentType = string;
// Los conceptos que se cargan en el armado de una factura (el de ajuste solo existe en las facturas de ajuste).
export type EditableInvoiceConcept = Exclude<InvoiceConcept, 'adjustment' | 'oca'>;
export type BillingStatus = 'unbilled' | 'partial' | 'billed' | 'billed_and_paid';

export interface InvoiceLine {
  id?: number;
  // Presupuesto de la línea y OC contra la que se factura (FLOWS.md §70). Una factura puede cobrar varios presupuestos.
  budget_id?: number | null;
  purchase_order_id?: number | null;
  budget?: { id: number; number: string; title: string; client_budget_number?: string | null } | null;
  // Línea que cobra una OCA entera (FLOWS.md §74).
  oca_id?: number | null;
  oca?: { id: number; number: string; type: 'man_hours' | 'crane_hours' } | null;
  // El avance real que factura la línea (opcional).
  progress_entry_id?: number | null;
  progressEntry?: { id: number; percent: number; date: string; source: ProgressSource; certificate_number: string | null; status: ProgressCertificateStatus | null } | null;
  purchaseOrder?: { id: number; number: string; allows_adjustment?: boolean; adjustment_type?: AdjustmentType; adjustment_type_name?: string | null; adjustment_notes?: string | null } | null;
  // Solo en líneas de ajuste (FLOWS.md §71): la línea de la original que ajustan, el índice, el % y la base sobre la que se calculó.
  adjusts_line_id?: number | null;
  adjustment_type?: AdjustmentType | null;
  adjustment_type_name?: string | null;
  adjustment_percent?: number | null;
  adjustment_base_amount?: number | null;
  // Solo en las líneas que salieron de "Facturar % del total" (FLOWS.md §112): ese %. `percent` sigue siendo el de su concepto.
  total_percent?: number | null;
  // Solo en una nota de crédito: la línea de la factura original que acredita.
  credits_line_id?: number | null;
  // Solo en las líneas de una factura emitida: neto ya acreditado por notas (los borradores también cuentan: reservan lo que acreditan).
  credited_net?: number;
  concept: InvoiceConcept;
  description?: string | null;
  percent?: number | null;
  net_amount: number;
  base_gross_amount?: number | null;
  base_discount_percent?: number | null;
  base_net_amount?: number | null;
}

// Comprador de una factura libre por ARCA a un cliente ocasional: se escribe a mano y queda en la factura, sin darlo de alta en Clientes (FLOWS.md §76).
export interface ManualRecipient {
  legal_name: string;
  cuit: string;
  tax_condition: 'responsable_inscripto' | 'monotributo';
  fiscal_street?: string | null;
  fiscal_locality?: string | null;
  fiscal_province?: string | null;
}

// Seguimiento de FCE con ARCA (wsfecred, FLOWS.md §77): estados tal cual los da ARCA.
export type FceCmpState = 'PendienteRecepcion' | 'Recepcionado' | 'Aceptado' | 'Rechazado' | 'InformadaAgDpto';
export type FceAccountState = 'Modificable' | 'Aceptada' | 'Rechazada' | 'CanceladaTotal' | 'InformadaAgDpto';
export type FceGroup = 'pending' | 'accepted' | 'rejected' | 'informed' | 'cancelled';
export interface FceRejectionReason { code: number | null; description: string | null; justification: string | null }

export interface FceTrackingRow {
  id: number;
  cbte_tipo: number;
  pos_number: number | null;
  number: number | null;
  issue_date: string;
  due_date: string | null;
  currency: BudgetCurrency;
  total_amount: number;
  status: InvoiceStatus;
  client: { id: number | null; razonSocial: string; cuit: string | null } | null;
  transfer_option: 'SCA' | 'ADC' | null;
  fce_acceptance: 'pending' | 'accepted' | 'rejected' | null;
  fce_acceptance_at: string | null;
  fce_cmp_state: FceCmpState | null;
  fce_account_state: FceAccountState | null;
  fce_account_code: number | null;
  fce_acceptance_type: 'Tacita' | 'Expresa' | null;
  fce_available_at: string | null;
  fce_acceptance_due: string | null;
  // Días que le quedan al cliente para aceptar (negativo si ya venció); null si no corresponde.
  acceptance_days_left: number | null;
  fce_rejection_reasons: FceRejectionReason[];
  fce_balance: number | null;
  fce_accepted_balance: number | null;
  fce_synced_at: string | null;
  group: FceGroup;
  adc_pending: boolean;
  // La nota de crédito de anulación ya emitida, si la hay (el aviso de una rechazada se va solo con ella).
  annulment_note: { id: number; number: number | null; arca_status: InvoiceArcaStatus } | null;
  notes: Array<{ id: number; kind: InvoiceKind; cbte_tipo: number; pos_number: number | null; number: number | null; total_amount: number | null; fce_cmp_state: FceCmpState | null; status: InvoiceStatus; arca_status: InvoiceArcaStatus; fce_annulment: boolean }>;
}

export interface FceTrackingSummary { pending: number; accepted: number; rejected: number; informed: number; cancelled: number; adc_pending: number; total: number }

export interface FceTrackingResponse {
  data: FceTrackingRow[];
  summary: FceTrackingSummary;
  last_sync_at: string | null;
  arca_enabled: boolean;
}

export interface FceTrackingFilters {
  q?: string;
  client_id?: number;
  state?: FceGroup;
  transfer_option?: 'SCA' | 'ADC';
  date_from?: string;
  date_to?: string;
  include_closed?: boolean;
}

export interface FceSyncResult {
  checked: number;
  updated: number;
  changes: Array<{ invoice_id: number; label: string; field: string; from: string | null; to: string | null }>;
  not_found_in_arca: Array<{ invoice_id: number; label: string }>;
  only_in_arca: Array<{ cbte_tipo: number; label: string; recipient_cuit: string | null; state: FceCmpState | null }>;
  truncated: boolean;
}

type FceHistoryPart = { ok: boolean; items: Array<{ state: string | null; at: string | null }>; error?: string };
export interface FceHistory { comprobante: FceHistoryPart; cuenta_corriente: FceHistoryPart | null }

export interface Invoice {
  id: number;
  voucher_type: VoucherType;
  pos_number: number | null;
  number: number | null;
  issue_date: string;
  due_date: string | null;
  // null en una factura con cliente ocasional (`manual_recipient`).
  client_id: number | null;
  manual_recipient?: ManualRecipient | null;
  budget_id: number | null;
  // Presupuestos que cobra la factura, sacados de sus líneas (`budget_id` de la cabecera solo está cuando es uno). FLOWS.md §70.
  budgets?: { id: number; number?: string; title?: string; client_budget_number?: string | null }[];
  // Solo en el detalle de un presupuesto: la parte de una factura compartida que le toca a ese presupuesto.
  budget_share?: { net_amount: number; total_amount: number };
  project_id: number | null;
  currency: BudgetCurrency;
  exchange_rate: number | null;
  net_amount: number;
  iva_rate: number;
  iva_amount: number;
  total_amount: number;
  status: InvoiceStatus;
  paid_at: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  file_url: string | null;
  file_name: string | null;
  // --- Emisión por ARCA (PLAN_ARCA.md, etapa 2) ---
  cbte_tipo?: number | null;
  source?: InvoiceSource;
  kind?: InvoiceKind;
  associated_invoice_id?: number | null;
  associatedInvoice?: { id: number; voucher_type: VoucherType; cbte_tipo: number | null; pos_number: number | null; number: number | null; issue_date: string } | null;
  // En una nota de FCE: si lleva la marca de anulación (el cliente la rechazó en ARCA).
  fce_annulment?: boolean | null;
  // En una factura emitida: total de las notas de crédito ya emitidas.
  credited_total?: number;
  // Ajustes de precio (etapa 8): una factura de ajuste apunta a la que ajusta, y la original trae su ajuste vigente (null si no tiene).
  // Nota por diferencia de cambio (FLOWS.md §73): en pesos, sobre una factura en dólares. Las originales traen su nota vigente (`exchange_note`).
  exchange_difference?: boolean;
  exchange_diff_base_rate?: number | null;
  exchange_diff_new_rate?: number | null;
  exchange_diff_base_usd?: number | null;
  exchange_note?: { id: number; kind: InvoiceKind; cbte_tipo: number | null; pos_number: number | null; number: number | null; total_amount: number; arca_status: InvoiceArcaStatus; status: InvoiceStatus } | null;
  adjusts_invoice_id?: number | null;
  adjustedInvoice?: { id: number; voucher_type: VoucherType; cbte_tipo: number | null; pos_number: number | null; number: number | null; issue_date: string } | null;
  adjustment?: { id: number; cbte_tipo: number | null; pos_number: number | null; number: number | null; total_amount: number; arca_status: InvoiceArcaStatus; status: InvoiceStatus; issue_date: string } | null;
  arca_status?: InvoiceArcaStatus;
  arca_env?: 'homologacion' | 'produccion' | null;
  arca_concept?: 1 | 2 | 3 | null;
  service_from?: string | null;
  service_to?: string | null;
  recipient_doc_number?: string | null;
  recipient_vat_condition_id?: number | null;
  point_of_sale_id?: number | null;
  // FCE: cuenta del emisor (CBU y alias), opción de transferencia y aceptación del cliente (se deriva de lo que dice ARCA al sincronizar, FLOWS.md §77).
  bank_account_id?: number | null;
  fce_transfer_option?: 'SCA' | 'ADC' | null;
  fce_acceptance?: 'pending' | 'accepted' | 'rejected' | null;
  fce_acceptance_at?: string | null;
  fce_cmp_state?: FceCmpState | null;
  fce_account_state?: FceAccountState | null;
  fce_account_code?: number | null;
  fce_acceptance_type?: 'Tacita' | 'Expresa' | null;
  fce_available_at?: string | null;
  fce_acceptance_due?: string | null;
  fce_rejection_reasons?: FceRejectionReason[] | null;
  fce_balance?: number | null;
  fce_accepted_balance?: number | null;
  fce_synced_at?: string | null;
  // Último comprobante de ARCA (saneado): solo en el detalle y para quien tiene invoices_emit.
  fce_arca_snapshot?: Record<string, unknown> | null;
  bankAccount?: { id: number; bank_name: string; cbu: string; alias: string | null } | null;
  issuer_snapshot?: { bank?: { bank_name: string; cbu: string; alias: string | null } } | null;
  same_currency_payment?: boolean | null;
  total_amount_ars?: number | null;
  sale_condition?: string | null;
  remito_number?: string | null;
  commercial_reference?: string | null;
  cae?: string | null;
  cae_expiration?: string | null;
  authorized_at?: string | null;
  arca_result?: { resultado?: string; reason?: string; observations?: Array<{ code: number; msg: string }>; env?: string; via?: string } | null;
  pointOfSale?: { id: number; number: number; usage_description: string | null; type: string } | null;
  // Comprobante de pago, opcional, adjuntado al marcar la factura como cobrada.
  payment_file_url?: string | null;
  payment_file_name?: string | null;
  notes: string | null;
  createdAt?: string;
  // Con cliente ocasional viene igual, con `id: null` y `manual: true`.
  client?: { id: number | null; razonSocial: string; cuit?: string | null; tax_condition?: TaxCondition | null; fce_transfer_option?: 'SCA' | 'ADC' | null; manual?: boolean };
  budget?: { id: number; number: string; title: string; status: string; client_budget_number?: string | null } | null;
  project?: { id: number; code: string; name: string; is_additional?: boolean } | null;
  createdBy?: { id: number; name: string; lastname: string };
  lines: InvoiceLine[];
}

// Bruto, % de bonificación y neto de un concepto del presupuesto (por moneda).
export interface BillingBase { gross: number; discount_percent: number; net: number }
export type BillingByCurrency<T> = Record<BudgetCurrency, { materials: T; labor: T }>;

export interface BudgetBillingSummary {
  budget_id: number;
  bases: BillingByCurrency<BillingBase>;
  billed: BillingByCurrency<number>;
  // Ajustes de precio facturados (neto, por moneda): van aparte y no descuentan saldo.
  adjustments: { ARS: number; USD: number };
  // Avance real de obra vigente (null si no hay) y si lo facturado de mano de obra lo supera. Solo informativo (FLOWS.md §72).
  real_progress: RealProgress | null;
  overbilled_vs_real: boolean;
  balances: BillingByCurrency<number>;
  // Total del presupuesto por moneda (materiales + mano de obra, netos con bonificación): lo que sale en la tarjeta "Total del presupuesto" y la base de "Facturar % del total" (FLOWS.md §112).
  totals: Record<BudgetCurrency, { base: number; billed: number; balance: number; billed_percent: number }>;
  billed_percent: BillingByCurrency<number>;
  covered_by_reserved: BillingByCurrency<boolean>;
  has_balance: boolean;
  has_materials_balance: boolean;
  billing_status: BillingStatus;
  pending_invoices_count: number;
  pending_amount: Record<BudgetCurrency, number>;
  has_pending_payment: boolean;
  // null = el presupuesto todavía no tiene proyecto. Son las horas PROPIAS del proyecto, no el
  // consolidado con sus adicionales.
  project_progress: { budgeted_hours_own: number; consumed_hours_own: number; progress_percent: number | null } | null;
  labor_billed_percent: number;
  labor_hours_billed_equivalent: number | null;
  overbilled_labor: boolean;
}

export interface BillableBudget {
  id: number;
  number: string;
  // N° con el que el cliente identifica este presupuesto (el de sus OC): nombra al presupuesto en el texto de las líneas. FLOWS.md §79.
  client_budget_number?: string | null;
  title: string;
  status: string;
  currency: BudgetCurrency;
  approved_at: string | null;
  sent_at: string | null;
  labor_discount_percent: number | null;
  material_discount_percent: number | null;
  project_id: number | null;
  client?: { id: number; razonSocial: string; cuit?: string | null; tax_condition?: TaxCondition | null; fce_transfer_option?: 'SCA' | 'ADC' | null };
  project?: { id: number; code: string; name: string; is_additional?: boolean; parent?: { id: number; code: string; name: string } | null } | null;
  quoteRequest?: { id: number; number: string; client_quote_number?: string | null; title: string } | null;
  billing: BudgetBillingSummary;
  // Solo en el listado de facturación (GET /invoices/billables).
  purchase_order?: BudgetPurchaseOrderSummary;
}

export interface IvaInfo { rates: number[]; default_rate: number }

export interface HourBucket { budget_item_type_id: number | null; item_type_name: string; budgeted_hours: number; consumed_hours: number; counts_in_total?: boolean }

// OC del cliente, cauciones y documentos extra del presupuesto (FLOWS.md §69).
export type PurchaseOrderConcept = 'materials' | 'labor' | 'all';
export type PurchaseOrderAdjustmentType = AdjustmentType;
export type PurchaseOrderStatus = 'active' | 'rejected' | 'replaced';
export type SuretyBondPurpose = 'advance_payment' | 'other';
export type SuretyBondStatus = 'released' | 'no_expiration' | 'expired' | 'expiring_soon' | 'active';

export interface BillingUploader { id: number; name: string; lastname: string }

export interface BillingStoredFile {
  id: number;
  file_url: string;
  file_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploader?: BillingUploader | null;
  createdAt?: string;
  created_at?: string;
}

// Condiciones comerciales PROPUESTAS por el presupuesto (FLOWS.md §110) y su cotejo con la OC del cliente (FLOWS.md §111). Solo informativo.
export interface BudgetCommercialTerms {
  advance_percent: number | null;
  allows_adjustment: boolean | null;
  adjustment_type: AdjustmentType | null;
  adjustment_type_name: string | null;
  adjustment_notes: string | null;
}
// match = coinciden · differs = difieren · not_in_order = se propuso pero la OC no lo dice · not_proposed = el presupuesto no lo propuso.
export type TermsStatus = 'match' | 'differs' | 'not_in_order' | 'not_proposed';
export interface TermsAdjustment { allows: boolean; type: AdjustmentType | null; type_name: string | null }
export interface TermsComparison {
  advance: { proposed: number | null; ordered: number | null; status: TermsStatus };
  adjustment: { proposed: TermsAdjustment | null; ordered: TermsAdjustment; status: TermsStatus };
}

export interface PurchaseOrderItem { id?: number; position: string | null; description: string; amount: number | null }

export interface PurchaseOrder {
  id: number;
  budget_id: number;
  number: string;
  date: string;
  concept: PurchaseOrderConcept;
  currency: BudgetCurrency;
  amount: number | null;
  payment_terms: string | null;
  // Anticipo que fija la OC (% del total). null = la OC no lo dice, 0 = sin anticipo (FLOWS.md §111).
  advance_percent?: number | null;
  allows_adjustment: boolean;
  adjustment_type: PurchaseOrderAdjustmentType;
  // Nombre del tipo según el catálogo (FLOWS.md §109).
  adjustment_type_name?: string | null;
  adjustment_notes: string | null;
  status: PurchaseOrderStatus;
  // Lo facturado contra la OC y su saldo (null si no tiene monto).
  billed?: number;
  balance?: number | null;
  rejection_reason: string | null;
  replaces_id: number | null;
  replaces?: { id: number; number: string } | null;
  // Solo en las OC vigentes del detalle de facturación: lo propuesto por el presupuesto contra lo que fija esta OC.
  terms_comparison?: TermsComparison;
  items: PurchaseOrderItem[];
  files: BillingStoredFile[];
  createdBy?: BillingUploader | null;
}

export interface PurchaseOrderInput {
  budget_id?: number;
  number: string;
  date: string;
  concept: PurchaseOrderConcept;
  currency: BudgetCurrency;
  amount?: number | null;
  payment_terms?: string;
  advance_percent?: number | null;
  allows_adjustment: boolean;
  adjustment_type: PurchaseOrderAdjustmentType;
  adjustment_notes?: string;
  items: PurchaseOrderItem[];
  // Motivo: obligatorio al reemplazar una OC.
  reason?: string;
  files?: File[];
}

export interface SuretyBond {
  id: number;
  budget_id: number;
  purchase_order_id: number | null;
  purchaseOrder?: { id: number; number: string } | null;
  insurer: string;
  policy_number: string;
  amount: number;
  currency: BudgetCurrency;
  issue_date: string | null;
  purpose: SuretyBondPurpose;
  expiration_date: string | null;
  notify_days_before: number;
  released_at: string | null;
  notes: string | null;
  file_url: string | null;
  file_name: string | null;
  status: SuretyBondStatus;
  days_left: number | null;
}

export interface SuretyBondInput {
  budget_id?: number;
  purchase_order_id?: number | null;
  insurer: string;
  policy_number: string;
  amount: number;
  currency: BudgetCurrency;
  issue_date?: string | null;
  purpose: SuretyBondPurpose;
  expiration_date?: string | null;
  notify_days_before: number;
  notes?: string;
  file?: File | null;
}

export interface SuretyBondAlert extends Omit<SuretyBond, 'purchaseOrder'> {
  budget: { id: number; number: string; title: string; client?: { id: number; razonSocial: string } | null };
}

// Avance real de obra (FLOWS.md §72): medición paralela a la de horas. `percent` es acumulado.
export type ProgressSource = 'certificate' | 'manual';
export type ProgressCertificateStatus = 'presented' | 'approved' | 'rejected';

export interface BudgetProgressEntry {
  id: number;
  budget_id: number;
  date: string;
  percent: number;
  source: ProgressSource;
  certificate_number: string | null;
  status: ProgressCertificateStatus | null;
  notes: string | null;
  // Si cuenta como avance real: manual, o certificado aprobado.
  counts: boolean;
  files: BillingStoredFile[];
  createdBy?: BillingUploader | null;
}

export interface ProgressEntryInput {
  budget_id?: number;
  date: string;
  percent: number;
  source: ProgressSource;
  certificate_number?: string;
  status?: ProgressCertificateStatus;
  notes?: string;
  files?: File[];
}

export interface RealProgress {
  entry_id: number;
  percent: number;
  date: string;
  source: ProgressSource;
  certificate_number: string | null;
}

export interface BudgetBillingFile extends BillingStoredFile { budget_id: number; description: string | null }

export interface MissingPurchaseOrderBudget {
  id: number;
  number: string;
  // El N° con el que el cliente identifica el presupuesto es el que cita su OC: acá sirve para reconocerla (FLOWS.md §79).
  client_budget_number?: string | null;
  title: string;
  currency: BudgetCurrency;
  approved_at: string | null;
  client?: { id: number; razonSocial: string } | null;
}

export interface BillablePurchaseOrder {
  id: number;
  number: string;
  concept: PurchaseOrderConcept;
  currency: BudgetCurrency;
  amount: number | null;
  billed: number;
  // Null si la OC no tiene monto (solo de referencia): no limita.
  balance: number | null;
}

// terms_differ: alguna OC vigente difiere de lo propuesto en el anticipo o en la actualización (chip "Condiciones distintas a la OC", FLOWS.md §111).
export interface BudgetPurchaseOrderSummary { active_count: number; numbers: string[]; orders: BillablePurchaseOrder[]; not_required: boolean; terms_differ?: boolean }

export interface BudgetBillingDetail {
  budget: Omit<BillableBudget, 'billing'>;
  // Archivos del presupuesto (FLOWS.md §97), solo con budget_prices_read.
  budget_attachments?: BudgetAttachment[];
  // Documentos firmados por el cliente (FLOWS.md §114).
  approval_files?: BudgetApprovalFile[];
  billing: BudgetBillingSummary;
  hour_buckets: HourBucket[];
  invoices: Invoice[];
  has_reserved_records: boolean;
  iva: IvaInfo;
  purchase_order_not_required: boolean;
  // Lo que propuso el presupuesto (anticipo y actualización), para cargar la OC mirando las dos cosas.
  commercial_terms?: BudgetCommercialTerms;
  purchase_orders: PurchaseOrder[];
  surety_bonds: SuretyBond[];
  billing_files: BudgetBillingFile[];
  progress_entries: BudgetProgressEntry[];
}

export interface InvoiceLineInput {
  // Línea que cobra una OCA entera: el importe sale de las horas, no se manda.
  oca_id?: number;
  progress_entry_id?: number | null;
  // Línea de ajuste: la línea de la factura original que se ajusta y el índice.
  adjusts_line_id?: number;
  adjustment_type?: AdjustmentType;
  // "Facturar % del total" (FLOWS.md §112): el servidor verifica que las líneas del presupuesto sumen ese % de su total.
  total_percent?: number | null;
  budget_id?: number;
  purchase_order_id?: number | null;
  // Nota de crédito: la línea de la factura original que se acredita (el monto o el porcentaje es sobre esa línea).
  credits_line_id?: number;
  concept?: InvoiceConcept;
  description?: string;
  // El usuario carga el porcentaje O el monto; el servidor recalcula el otro contra la base real.
  percent?: number;
  net_amount?: number;
}

export interface InvoiceInput {
  // Cliente ocasional de una factura libre por ARCA (sin cliente cargado).
  manual_recipient?: ManualRecipient | null;
  // Nota de crédito o de débito (siempre por ARCA, source 'arca'): sobre qué factura y, en una nota de FCE, si es una anulación.
  kind?: InvoiceKind;
  associated_invoice_id?: number;
  fce_annulment?: boolean;
  // Factura de ajuste (etapa 8): la factura emitida que ajusta y, opcional, el período que aparece en la descripción.
  adjusts_invoice_id?: number;
  adjustment_period?: string | null;
  // Nota por diferencia de cambio: la cotización nueva y, opcional, el neto en dólares sobre el que se calcula.
  exchange_difference?: boolean;
  new_exchange_rate?: number;
  base_usd?: number;
  voucher_type: VoucherType;
  // Código de ARCA del comprobante (1 Factura A, 201 FCE A, 3 NC A…). La clave única es (cbte_tipo, punto de venta, número).
  cbte_tipo?: number | null;
  // 'arca' = borrador para emitir por ARCA (el número lo asigna ARCA); omitido = factura ya hecha que se carga a mano.
  source?: InvoiceSource;
  point_of_sale_id?: number | null;
  bank_account_id?: number | null;
  fce_transfer_option?: 'SCA' | 'ADC' | null;
  arca_concept?: 1 | 2 | 3 | null;
  service_from?: string | null;
  service_to?: string | null;
  recipient_vat_condition_id?: number | null;
  same_currency_payment?: boolean | null;
  sale_condition?: string | null;
  remito_number?: string | null;
  commercial_reference?: string | null;
  pos_number?: number | null;
  number?: number | null;
  issue_date: string;
  due_date?: string | null;
  currency: BudgetCurrency;
  exchange_rate?: number | null;
  iva_rate?: number;
  budget_id?: number | null;
  client_id?: number | null;
  project_id?: number | null;
  notes?: string | null;
  paid_at?: string | null;
  lines: InvoiceLineInput[];
  file?: File | null;
}

// Lo que el diálogo necesita para ofrecer "Emitir por ARCA" (GET /invoices/arca/options).
export interface InvoiceArcaOptions {
  enabled: boolean;
  env: 'homologacion' | 'produccion' | null;
  config_error: string | null;
  cuit_mismatch_blocks: boolean;
  issuer_missing: string[];
  points_of_sale: Array<{ id: number; number: number; usage_description: string | null; is_default: boolean }>;
  receiver_vat_conditions: Array<{ id: number; label: string }>;
  client_tax_condition_map: Partial<Record<TaxCondition, number>>;
  // Cuentas del emisor para elegir en una FCE y la opción de transferencia por defecto de la empresa.
  bank_accounts: Array<{ id: number; bank_name: string; cbu: string; alias: string | null; currency: 'ARS' | 'USD' | null; is_default: boolean }>;
  company_fce_transfer_option: 'SCA' | 'ADC';
}

export interface InvoiceFilters {
  kind?: InvoiceKind;
  arca_status?: InvoiceArcaStatus;
  status?: InvoiceStatus;
  client_id?: number;
  voucher_type?: VoucherType;
  date_from?: string;
  date_to?: string;
  budget_id?: number;
  project_id?: number;
  include_closed?: boolean;
  // Texto libre: comprobante, cliente, CUIT, referencia, remito y, por línea, presupuesto (el nuestro y el del cliente), OC u OCA.
  q?: string;
}

export interface BillableFilters {
  client_id?: number;
  billing_status?: BillingStatus;
  has_pending_payment?: boolean;
  q?: string;
}

export interface InvoiceProjectOption { id: number; code: string; name: string; is_additional?: boolean; parent?: { id: number; code: string; name: string } | null }

// Una OCA aprobada de un cliente, con su importe y si se puede facturar (FLOWS.md §74).
export interface BillableOca {
  id: number;
  number: string;
  type: 'man_hours' | 'crane_hours';
  date: string;
  client_id: number;
  client?: { id: number; razonSocial: string } | null;
  project: { id: number; code: string; name: string } | null;
  requires_budget: boolean;
  budget_status: string | null;
  hourly_rate: number | null;
  hours: { regular: number; ot50: number; ot100: number; total: number };
  // Total de los materiales con margen (FLOWS.md §99); ya está incluido en net_amount.
  materials_total?: number;
  net_amount: number;
  // Motivos por los que todavía no se puede facturar (vacío = se puede).
  problems: string[];
  // La factura vigente que ya la cobra, si la hay.
  invoice: { id: number; voucher_type: VoucherType; cbte_tipo: number | null; pos_number: number | null; number: number | null; arca_status?: InvoiceArcaStatus } | null;
  billable: boolean;
}

export interface InvoiceClientOption { id: number; razonSocial: string; cuit?: string | null; tax_condition?: TaxCondition | null; is_active: boolean }

// OC del cliente, cauciones y documentos extra: cuelgan de /invoices (permisos invoices_*). FLOWS.md §69.
export class BillingDocsService {
  private static async parse<T>(response: Response, fallback: string): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallback);
    }
    return (await response.json()).data;
  }

  // Devuelve además los avisos de archivos que no se pudieron subir (la entidad ya quedó guardada).
  private static async parseWithWarnings<T>(response: Response, fallback: string): Promise<{ data: T; warnings: string[] }> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallback);
    }
    const body = await response.json();
    return { data: body.data, warnings: body.warnings || [] };
  }

  private static orderForm(input: PurchaseOrderInput): FormData {
    const formData = new FormData();
    if (input.budget_id !== undefined) formData.append('budget_id', String(input.budget_id));
    formData.append('number', input.number);
    formData.append('date', input.date);
    formData.append('concept', input.concept);
    formData.append('currency', input.currency);
    if (input.amount !== undefined && input.amount !== null) formData.append('amount', String(input.amount));
    if (input.payment_terms) formData.append('payment_terms', input.payment_terms);
    if (input.advance_percent !== undefined && input.advance_percent !== null) formData.append('advance_percent', String(input.advance_percent));
    formData.append('allows_adjustment', String(input.allows_adjustment));
    formData.append('adjustment_type', input.adjustment_type);
    if (input.adjustment_notes) formData.append('adjustment_notes', input.adjustment_notes);
    if (input.reason) formData.append('reason', input.reason);
    formData.append('items', JSON.stringify(input.items));
    (input.files || []).forEach((file) => formData.append('files', file));
    return formData;
  }

  private static bondForm(input: SuretyBondInput): FormData {
    const formData = new FormData();
    if (input.budget_id !== undefined) formData.append('budget_id', String(input.budget_id));
    if (input.purchase_order_id) formData.append('purchase_order_id', String(input.purchase_order_id));
    formData.append('insurer', input.insurer);
    formData.append('policy_number', input.policy_number);
    formData.append('amount', String(input.amount));
    formData.append('currency', input.currency);
    if (input.issue_date) formData.append('issue_date', input.issue_date);
    formData.append('purpose', input.purpose);
    if (input.expiration_date) formData.append('expiration_date', input.expiration_date);
    formData.append('notify_days_before', String(input.notify_days_before));
    if (input.notes) formData.append('notes', input.notes);
    if (input.file) formData.append('files', input.file);
    return formData;
  }

  private static multipart(method: string, body: FormData): RequestInit {
    return { method, headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' }, body };
  }

  static async createOrder(input: PurchaseOrderInput) {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/purchase-orders`, this.multipart('POST', this.orderForm(input)));
    return this.parseWithWarnings<PurchaseOrder>(response, 'Error al cargar la OC');
  }

  static async updateOrder(id: number, input: PurchaseOrderInput): Promise<PurchaseOrder> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/purchase-orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input, (key, value) => (key === 'files' ? undefined : value)),
    });
    return this.parse(response, 'Error al guardar la OC');
  }

  static async rejectOrder(id: number, reason: string): Promise<PurchaseOrder> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/purchase-orders/${id}/reject`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    return this.parse(response, 'Error al rechazar la OC');
  }

  static async replaceOrder(id: number, input: PurchaseOrderInput) {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/purchase-orders/${id}/replace`, this.multipart('POST', this.orderForm(input)));
    return this.parseWithWarnings<PurchaseOrder>(response, 'Error al reemplazar la OC');
  }

  static async deleteOrder(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/purchase-orders/${id}`, { method: 'DELETE' });
    await this.parse(response, 'Error al eliminar la OC');
  }

  static async addOrderFiles(id: number, files: File[]) {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/purchase-orders/${id}/files`, this.multipart('POST', formData));
    return this.parseWithWarnings<PurchaseOrder>(response, 'Error al adjuntar los archivos');
  }

  static async removeOrderFile(orderId: number, fileId: number): Promise<PurchaseOrder> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/purchase-orders/${orderId}/files/${fileId}`, { method: 'DELETE' });
    return this.parse(response, 'Error al quitar el archivo');
  }

  static async setNotRequired(budgetId: number, value: boolean): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/budgets/${budgetId}/purchase-order-not-required`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    });
    await this.parse(response, 'Error al actualizar el presupuesto');
  }

  static async getMissingOrders(): Promise<MissingPurchaseOrderBudget[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/purchase-orders/missing`);
    return this.parse(response, 'Error al obtener los presupuestos sin OC');
  }

  static async createBond(input: SuretyBondInput) {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/surety-bonds`, this.multipart('POST', this.bondForm(input)));
    return this.parseWithWarnings<SuretyBond>(response, 'Error al cargar la caución');
  }

  static async updateBond(id: number, input: SuretyBondInput) {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/surety-bonds/${id}`, this.multipart('PUT', this.bondForm(input)));
    return this.parseWithWarnings<SuretyBond>(response, 'Error al guardar la caución');
  }

  static async releaseBond(id: number, released: boolean): Promise<SuretyBond> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/surety-bonds/${id}/release`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ released }),
    });
    return this.parse(response, 'Error al actualizar la caución');
  }

  static async deleteBond(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/surety-bonds/${id}`, { method: 'DELETE' });
    await this.parse(response, 'Error al eliminar la caución');
  }

  static async getBondAlerts(): Promise<SuretyBondAlert[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/surety-bonds/alerts`);
    return this.parse(response, 'Error al obtener las cauciones');
  }

  static async addBillingFiles(budgetId: number, files: File[], description?: string) {
    const formData = new FormData();
    formData.append('budget_id', String(budgetId));
    if (description) formData.append('description', description);
    files.forEach((file) => formData.append('files', file));
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/billing-files`, this.multipart('POST', formData));
    return this.parseWithWarnings<BudgetBillingFile[]>(response, 'Error al adjuntar los documentos');
  }

  private static progressForm(input: ProgressEntryInput): FormData {
    const formData = new FormData();
    if (input.budget_id !== undefined) formData.append('budget_id', String(input.budget_id));
    formData.append('date', input.date);
    formData.append('percent', String(input.percent));
    formData.append('source', input.source);
    if (input.certificate_number) formData.append('certificate_number', input.certificate_number);
    if (input.status) formData.append('status', input.status);
    if (input.notes) formData.append('notes', input.notes);
    (input.files || []).forEach((file) => formData.append('files', file));
    return formData;
  }

  static async createProgress(input: ProgressEntryInput) {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/progress-entries`, this.multipart('POST', this.progressForm(input)));
    return this.parseWithWarnings<BudgetProgressEntry>(response, 'Error al cargar el avance');
  }

  static async updateProgress(id: number, input: ProgressEntryInput): Promise<BudgetProgressEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/progress-entries/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input, (key, value) => (key === 'files' ? undefined : value)),
    });
    return this.parse(response, 'Error al guardar el avance');
  }

  static async deleteProgress(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/progress-entries/${id}`, { method: 'DELETE' });
    await this.parse(response, 'Error al eliminar el avance');
  }

  static async addProgressFiles(id: number, files: File[]) {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/progress-entries/${id}/files`, this.multipart('POST', formData));
    return this.parseWithWarnings<BudgetProgressEntry>(response, 'Error al adjuntar los archivos');
  }

  static async removeProgressFile(entryId: number, fileId: number): Promise<BudgetProgressEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/progress-entries/${entryId}/files/${fileId}`, { method: 'DELETE' });
    return this.parse(response, 'Error al quitar el archivo');
  }

  static async deleteBillingFile(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/billing-files/${id}`, { method: 'DELETE' });
    await this.parse(response, 'Error al quitar el documento');
  }
}

export class InvoiceService {
  private static buildFormData(input: InvoiceInput): FormData {
    const formData = new FormData();
    const append = (key: string, value: unknown) => {
      if (value !== undefined && value !== null && value !== '') formData.append(key, String(value));
    };
    append('voucher_type', input.voucher_type);
    append('kind', input.kind);
    append('associated_invoice_id', input.associated_invoice_id);
    // Factura de ajuste y nota por diferencia de cambio: sin estos campos el servidor las toma por una factura común y pide el cliente.
    append('adjusts_invoice_id', input.adjusts_invoice_id);
    append('adjustment_period', input.adjustment_period);
    if (input.exchange_difference !== undefined) formData.append('exchange_difference', String(input.exchange_difference));
    append('new_exchange_rate', input.new_exchange_rate);
    append('base_usd', input.base_usd);
    // FCE: cuenta bancaria del emisor y opción de transferencia elegidas.
    append('bank_account_id', input.bank_account_id);
    append('fce_transfer_option', input.fce_transfer_option);
    if (input.fce_annulment !== undefined) formData.append('fce_annulment', String(input.fce_annulment));
    append('cbte_tipo', input.cbte_tipo);
    append('source', input.source);
    append('point_of_sale_id', input.point_of_sale_id);
    append('arca_concept', input.arca_concept);
    append('service_from', input.service_from);
    append('service_to', input.service_to);
    append('recipient_vat_condition_id', input.recipient_vat_condition_id);
    // false también se manda (en USD "no se cobra en la misma moneda" es un valor, no un campo vacío).
    if (input.same_currency_payment !== undefined && input.same_currency_payment !== null) formData.append('same_currency_payment', String(input.same_currency_payment));
    append('sale_condition', input.sale_condition);
    append('remito_number', input.remito_number);
    append('commercial_reference', input.commercial_reference);
    append('pos_number', input.pos_number);
    append('number', input.number);
    append('issue_date', input.issue_date);
    append('due_date', input.due_date);
    append('currency', input.currency);
    append('exchange_rate', input.exchange_rate);
    append('iva_rate', input.iva_rate);
    append('budget_id', input.budget_id);
    append('client_id', input.client_id);
    if (input.manual_recipient) formData.append('manual_recipient', JSON.stringify(input.manual_recipient));
    append('project_id', input.project_id);
    append('notes', input.notes);
    append('paid_at', input.paid_at);
    formData.append('lines', JSON.stringify(input.lines));
    if (input.file) formData.append('file', input.file);
    return formData;
  }

  private static async parse<T>(response: Response, fallback: string): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallback);
    }
    const data = await response.json();
    return data.data;
  }

  private static query(params?: object): string {
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') search.append(key, String(value));
    });
    const text = search.toString();
    return text ? `?${text}` : '';
  }

  static async getBillables(filters?: BillableFilters): Promise<{ data: BillableBudget[]; iva: IvaInfo }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/billables${this.query(filters)}`);
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al obtener los presupuestos a facturar');
    return response.json();
  }

  // Variación del IPC del INDEC entre dos meses (AAAA-MM), para sugerir el % de un ajuste. Sin `to`, hasta el último mes publicado. FLOWS.md §73.
  static async getIpcVariation(from: string, to?: string): Promise<{ from: string; to: string; from_index: number; to_index: number; percent: number }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/adjustments/ipc${this.query({ from, to })}`);
    return this.parse(response, 'No se pudo consultar el IPC del INDEC');
  }

  static async getBillable(budgetId: number): Promise<BudgetBillingDetail> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/billables/${budgetId}`);
    return this.parse(response, 'Error al obtener el detalle de facturación');
  }

  static async getAll(filters?: InvoiceFilters): Promise<Invoice[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices${this.query(filters)}`);
    return this.parse(response, 'Error al obtener las facturas');
  }

  static async get(id: number): Promise<Invoice> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}`);
    return this.parse(response, 'Error al obtener la factura');
  }

  // Clientes para el filtro y la factura libre: cuelga de /invoices, no requiere clients_read.
  // OCA aprobadas de un cliente con su importe y si se pueden facturar. Cuelga de /invoices: no requiere ocas_read.
  static async getBillableOcas(clientId: number): Promise<BillableOca[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/billable-ocas?client_id=${clientId}`);
    return this.parse(response, 'Error al obtener las OCA para facturar');
  }

  // Pestaña "OCAs por facturar" (FLOWS.md §99): las OCA aprobadas de todos los clientes que todavía no tienen factura vigente, con filtros en el servidor.
  static async getPendingOcas(filters: { client_id?: number; type?: 'man_hours' | 'crane_hours'; only_billable?: boolean; q?: string } = {}): Promise<BillableOca[]> {
    const params = new URLSearchParams({ include_billed: 'false' });
    if (filters.client_id) params.set('client_id', String(filters.client_id));
    if (filters.type) params.set('type', filters.type);
    if (filters.only_billable) params.set('only_billable', 'true');
    if (filters.q) params.set('q', filters.q);
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/billable-ocas?${params.toString()}`);
    return this.parse(response, 'Error al obtener las OCA por facturar');
  }

  static async getClientOptions(): Promise<InvoiceClientOption[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/client-options`);
    return this.parse(response, 'Error al obtener los clientes');
  }

  static async getProjectOptions(clientId: number): Promise<InvoiceProjectOption[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/project-options?client_id=${clientId}`);
    return this.parse(response, 'Error al obtener los proyectos del cliente');
  }

  static async create(input: InvoiceInput): Promise<Invoice> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: this.buildFormData(input),
    });
    return this.parse(response, 'Error al registrar la factura');
  }

  // Corrección de una factura mal cargada (requiere invoices_correct).
  static async update(id: number, input: InvoiceInput): Promise<Invoice> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: this.buildFormData(input),
    });
    return this.parse(response, 'Error al corregir la factura');
  }

  // `receipt`: comprobante de pago, opcional.
  static async pay(id: number, paidAt: string, receipt?: File | null): Promise<Invoice> {
    const formData = new FormData();
    formData.append('paid_at', paidAt);
    if (receipt) formData.append('file', receipt);
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/pay`, {
      method: 'PUT',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: formData,
    });
    return this.parse(response, 'Error al marcar la factura como cobrada');
  }

  static async cancel(id: number, reason: string): Promise<Invoice> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/cancel`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    return this.parse(response, 'Error al anular la factura');
  }

  // --- Emisión por ARCA ---
  // Cuelga de /invoices (no de /company-settings): quien factura no necesariamente tiene company_settings_update.
  static async getArcaOptions(): Promise<InvoiceArcaOptions> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/arca/options`);
    return this.parse(response, 'Error al consultar la configuración de ARCA');
  }

  // Cotización del dólar según ARCA (la misma que usa la web de ARCA), para precargar el borrador.
  static async getArcaExchangeRate(): Promise<{ rate: number; date: string | null }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/arca/exchange-rate`);
    return this.parse(response, 'No se pudo traer la cotización de ARCA');
  }

  // Emite el borrador en ARCA. Es irreversible: el backend exige invoices_emit.
  static async emit(id: number): Promise<Invoice> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/emit`, { method: 'POST' });
    return this.parse(response, 'Error al emitir la factura en ARCA');
  }

  // Vista previa del borrador con el formato de la factura final (sin número, CAE ni QR). Devuelve el PDF como Blob.
  static async previewPdf(id: number): Promise<Blob> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/preview-pdf`);
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al generar la vista previa');
    return response.blob();
  }

  // Resuelve una factura que quedó "autorizando" consultando el comprobante en ARCA.
  static async verify(id: number): Promise<{ invoice: Invoice; outcome: 'authorized' | 'back_to_draft' }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/verify`, { method: 'POST' });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al verificar la factura en ARCA');
    const body = await response.json();
    return { invoice: body.data, outcome: body.outcome };
  }

  // Seguimiento de FCE con ARCA (FLOWS.md §77). Ver = invoices_read; sincronizar = invoices_write.
  static async getFceTracking(filters?: FceTrackingFilters): Promise<FceTrackingResponse> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/fce${this.query(filters)}`);
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Error al obtener el seguimiento de las FCE');
    return response.json();
  }

  static async syncFce(): Promise<FceSyncResult> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/fce/sync`, { method: 'POST' });
    return this.parse(response, 'Error al sincronizar las FCE con ARCA');
  }

  static async syncFceInvoice(id: number): Promise<FceSyncResult> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/fce/sync`, { method: 'POST' });
    return this.parse(response, 'Error al sincronizar la FCE con ARCA');
  }

  static async getFceHistory(id: number): Promise<FceHistory> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/fce/history`);
    return this.parse(response, 'Error al obtener el historial de la FCE');
  }

  // Genera (o regenera) el PDF de una factura ya emitida por ARCA. Se arma solo al emitir; esto es por si no se pudo en el momento.
  static async generatePdf(id: number): Promise<Invoice> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/pdf`, { method: 'POST' });
    return this.parse(response, 'Error al generar el PDF de la factura');
  }

  // Descarta un borrador o una factura rechazada por ARCA (nunca tuvieron CAE) y libera el saldo.
  static async discard(id: number): Promise<Invoice> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/invoices/${id}/discard`, { method: 'PUT' });
    return this.parse(response, 'Error al descartar la factura');
  }
}

// --- PAYROLL ADJUSTMENTS ---
export interface PayrollAdjustment {
  id: number;
  payroll_entry_id: number;
  type: 'bonus' | 'deduction' | 'deposit';
  label: string;
  amount: number;
  is_auto: boolean;
  /** Solo para type = 'bonus': false = no integra la base del aguinaldo. */
  is_remunerative: boolean;
  created_by?: number;
  updated_by?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePayrollAdjustmentData {
  payroll_entry_id: number;
  type: 'bonus' | 'deduction' | 'deposit';
  label: string;
  amount: number;
  is_remunerative?: boolean;
}

export class PayrollAdjustmentService {
  static async getByPayrollEntry(payrollEntryId: number): Promise<PayrollAdjustment[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-adjustments?payroll_entry_id=${payrollEntryId}`);
    if (!response.ok) throw new Error('Error al obtener ajustes');
    return response.json();
  }

  static async create(data: CreatePayrollAdjustmentData): Promise<PayrollAdjustment> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-adjustments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al crear ajuste');
    return response.json();
  }

  static async update(id: number, data: Partial<CreatePayrollAdjustmentData>): Promise<PayrollAdjustment> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-adjustments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al actualizar ajuste');
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-adjustments/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Error al eliminar ajuste');
  }

  /**
   * Carga masiva de "Recibo / Depósito" (FLOWS.md §89, Etapa 3): agrega un depósito nuevo por
   * liquidación (no edita los existentes). Todo o nada: si una liquidación ya no está en borrador
   * o no es de la quincena, el backend responde 400 y no crea ninguno.
   */
  static async bulkDeposits(data: {
    pay_period_id: number;
    label: string;
    items: { payroll_entry_id: number; amount: number }[];
  }): Promise<{ created: number; total: number }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-adjustments/bulk-deposits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.message || 'Error al cargar los depósitos');
    }
    return response.json();
  }

  /**
   * Cuánto se descuenta de un préstamo de cuota fija en una liquidación: la cuota completa (deshace
   * un cambio), una parte o nada. Con `preview` devuelve cómo quedaría sin guardar.
   */
  static async loanDeduction(data: {
    payroll_entry_id: number;
    loan_id: number;
    amount: number;
    reason?: string;
    preview?: boolean;
  }): Promise<LoanDeductionResult> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/payroll-adjustments/loan-deduction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.message || 'Error al cambiar la cuota del préstamo');
    return body.data;
  }
}

// --- RATE CHANGES (RETROACTIVES) ---
export interface RateChange {
  id: number;
  guild_id: number;
  concept_id?: number | null;
  percentage: number;
  applies_from_period: number;
  applied_in_period: number;
  status: 'pending' | 'applied' | 'cancelled' | 'confirmed';
  notes?: string;
  createdAt: string;
  updatedAt: string;
  guild?: Guild;
  concept?: PayrollConcept;
  appliesFromPeriod?: PayPeriod;
  appliedInPeriod?: PayPeriod;
}

export interface CreateRateChangeData {
  guild_id: number;
  concept_id?: number | null;
  percentage: number;
  applies_from_period: number;
  applied_in_period: number;
  notes?: string;
}

export class RateChangeService {
  static async getByAppliedPeriod(periodId: number): Promise<RateChange[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/rate-changes?applied_in_period=${periodId}`);
    if (!response.ok) throw new Error('Error al obtener retroactivos');
    return response.json();
  }

  static async create(data: CreateRateChangeData): Promise<RateChange> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/rate-changes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Error al crear retroactivo');
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/rate-changes/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Error al eliminar retroactivo');
  }
}

// --- EXPENSE SUMMARY ---
export interface ExpenseSummaryMonthly {
  year: number;
  month: number;
  expenses: {
    payroll_gross: {
      label: string;
      total: number;
      detail: {
        first_half: number;
        second_half: number;
        sac: number;
        final: number;
        entry_count: number;
      };
    };
    employer_costs: {
      label: string;
      total: number;
      breakdown: { category: string; amount: number }[];
    };
    // Cuotas de acuerdos de egreso, en el mes en que se pagan (ver PLAN_EGRESOS.md §7).
    termination_agreements: {
      label: string;
      total: number;
      count: number;
    };
  };
  grand_total: number;
  info: {
    advances: {
      label: string;
      total: number;
      count: number;
      note: string;
    };
  };
}

export interface ExpenseSummaryAnnual {
  year: number;
  months: {
    month: number;
    payroll_gross: number;
    employer_costs: number;
    termination_agreements: number;
    total: number;
  }[];
  annual_totals: {
    payroll_gross: number;
    employer_costs: number;
    termination_agreements: number;
    total: number;
  };
}

export class ExpenseSummaryService {
  static async getMonthly(year: number, month: number): Promise<ExpenseSummaryMonthly> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/expense-summary/monthly?year=${year}&month=${month}`);
    if (!response.ok) throw new Error('Error al obtener el resumen mensual');
    return response.json();
  }

  static async getAnnual(year: number): Promise<ExpenseSummaryAnnual> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/expense-summary/annual?year=${year}`);
    if (!response.ok) throw new Error('Error al obtener el resumen anual');
    return response.json();
  }
}

// ==================== VEHICLES, SUPERVISORS & OCAS MODULES ====================

export type ClientSupervisorType = 'obra' | 'administracion';

export interface ClientSupervisor {
  id: number;
  client_id: number;
  name: string;
  lastname: string;
  email?: string;
  phone?: string;
  is_active: boolean;
  type: ClientSupervisorType;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateClientSupervisorData {
  client_id: number;
  name: string;
  lastname: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
  type?: ClientSupervisorType;
}

// Independiente de is_active a propósito — is_active sigue gateando los selects de carga de
// horas/OCAs, status es el ciclo de vida de asignación del pañol. Sin "lost": no aplica a un
// vehículo patentado (a diferencia de Tool.status).
export type VehicleStatus = 'available' | 'reserved' | 'delivered' | 'in_repair' | 'retired';

export interface Vehicle {
  id: number;
  brand?: string;
  model?: string;
  plate: string;
  type: 'crane' | 'truck' | 'other';
  is_active: boolean;
  status: VehicleStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateVehicleData {
  brand?: string;
  model?: string;
  plate: string;
  type: 'crane' | 'truck' | 'other';
  is_active?: boolean;
  status?: VehicleStatus;
}

export interface VehicleStatusLogEntry {
  id: number;
  vehicle_id: number;
  from_status?: string;
  to_status: string;
  changed_by: number;
  changed_at: string;
  notes?: string;
  changedByUser?: { id: number; name: string; lastname: string };
}

export interface OcaLine {
  id: number;
  oca_id: number;
  time_entry_id?: number;
  employee_id?: number;
  project_id: number;
  vehicle_id?: number;
  date: string;
  check_in?: string;
  check_out?: string;
  regular_hours: number;
  overtime_50_hours: number;
  overtime_100_hours: number;
  type: 'man_hours' | 'crane_hours';
  task?: string;
  notes?: string;
  hourly_rate?: number | null;
  employee?: { id: number; name: string; lastname: string };
  vehicle?: { id: number; brand: string; model: string; plate: string; type: string };
  project?: { id: number; name: string; code: string; plant?: { id: number; name: string } };
}

// Material cargado a una OCA de horas hombre — sin precio por ítem, es un registro tipo remito
// (material + cantidad) que se imprime como sección aparte al final de "Imprimir Remito". El
// precio de los materiales es uno general y vive en la OCA (materials_cost + margen).
export interface OcaMaterialItem {
  id: number;
  oca_id: number;
  material_id?: number | null;
  description: string;
  quantity: number;
  material_unit_id: number;
  notes?: string | null;
  material?: { id: number; description: string };
  materialUnit?: { id: number; label: string };
}

export interface OcaStatusLog {
  id: number;
  oca_id: number;
  from_status?: string;
  to_status: string;
  changed_by: number;
  changed_at: string;
  notes?: string;
  changedByUser?: { id: number; name: string; lastname: string };
}

export interface Oca {
  id: number;
  number: string;
  type: 'man_hours' | 'crane_hours';
  date: string;
  client_id: number;
  supervisor_id?: number;
  project_id?: number;
  status: 'pendiente' | 'presentado' | 'aprobado' | 'rechazado' | 'anulado';
  source_oca_id?: number;
  sourceOca?: { id: number; number: string };
  approved_img_url?: string;
  approved_at?: string;
  approved_by?: number;
  rejected_at?: string;
  rejected_by?: number;
  rejection_reason?: string;
  notes?: string;
  hourly_rate?: number | null;
  // Precio general de los materiales (FLOWS.md §99). Solo llegan con budget_prices_read; materials_margin y
  // materials_total vienen calculados por el servidor (solo en el listado y al guardar el precio).
  materials_cost?: number | string | null;
  materials_margin_type?: 'percent' | 'amount' | null;
  materials_margin_value?: number | string | null;
  materials_margin?: number;
  materials_total?: number;
  requires_budget: boolean;
  budget_status?: 'pendiente' | 'presentado' | 'aprobado' | null;
  // La factura vigente que cobra esta OCA (FLOWS.md §74): mientras exista, la OCA no se modifica ni se vuelve a facturar.
  billed_invoice?: { id: number; cbte_tipo: number | null; pos_number: number | null; number: number | null; arca_status?: string } | null;
  budget_approved_at?: string | null;
  budget_approved_by?: number | null;
  budget_approved_by_supervisor_id?: number | null;
  budgetApprovedBySupervisor?: { id: number; name: string; lastname: string };
  client?: { id: number; razonSocial: string };
  supervisor?: { id: number; name: string; lastname: string; email?: string; phone?: string };
  project?: { id: number; name: string; code: string; plant_id?: number; plant?: { id: number; name: string; address?: string } };
  lines?: OcaLine[];
  logs?: OcaStatusLog[];
  materialItems?: OcaMaterialItem[];
}

// Valor de referencia de la hora por cliente para presupuestos de OCA (man_hours y crane_hours,
// discriminado por oca_type) — deliberadamente separado de ClientItemRate (tarifas de
// Presupuestos de obra): es un concepto de precio distinto, no debe mezclarse ni aparecer como
// rubro seleccionable en Presupuestos.
export interface OcaClientRate {
  id: number;
  client_id: number;
  oca_type: Oca['type'];
  vehicle_id?: number | null;
  hourly_rate: number;
  updated_by: number;
  updatedAt: string;
}

export interface OcaClientRateHistoryEntry {
  id: number;
  client_id: number;
  oca_type: Oca['type'];
  vehicle_id?: number | null;
  hourly_rate: number;
  changed_by: number;
  changedBy?: { id: number; name: string; lastname: string };
  createdAt: string;
}

export class OcaClientRateService {
  static async getByClient(clientId: number, ocaType: Oca['type'], vehicleId?: number): Promise<OcaClientRate | null> {
    const qs = vehicleId ? `&vehicle_id=${vehicleId}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/client-rate/${clientId}?oca_type=${ocaType}${qs}`);
    if (!response.ok) throw new Error('Error al obtener el valor de referencia del cliente');
    const data = await response.json();
    return data.data || null;
  }

  static async getHistory(clientId: number, ocaType: Oca['type'], vehicleId?: number): Promise<OcaClientRateHistoryEntry[]> {
    const qs = vehicleId ? `&vehicle_id=${vehicleId}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/client-rate/${clientId}/history?oca_type=${ocaType}${qs}`);
    if (!response.ok) throw new Error('Error al obtener el historial del valor de referencia');
    const data = await response.json();
    return data.data || [];
  }
}

export class ClientSupervisorService {
  static async getAll(clientId?: number, type?: ClientSupervisorType): Promise<ClientSupervisor[]> {
    let url = `${API_BASE_URL}/client-supervisors`;
    const qs = new URLSearchParams();
    if (clientId) qs.append('client_id', String(clientId));
    if (type) qs.append('type', type);
    if (qs.toString()) url += `?${qs.toString()}`;
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener los supervisores del cliente');
    const data = await response.json();
    return data.data || [];
  }

  static async getById(id: number): Promise<ClientSupervisor> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/client-supervisors/${id}`);
    if (!response.ok) throw new Error('Error al obtener el supervisor');
    const data = await response.json();
    return data.data || data;
  }

  static async create(supervisorData: CreateClientSupervisorData): Promise<ClientSupervisor> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/client-supervisors`, {
      method: 'POST',
      body: JSON.stringify(supervisorData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear el supervisor');
    }
    const data = await response.json();
    return data.supervisor || data.data || data;
  }

  static async update(id: number, supervisorData: Partial<CreateClientSupervisorData>): Promise<ClientSupervisor> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/client-supervisors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(supervisorData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar el supervisor');
    }
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/client-supervisors/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar el supervisor');
    }
  }
}

export class VehicleService {
  static async getAll(params?: { type?: string; is_active?: boolean; status?: VehicleStatus; include_closed?: boolean }): Promise<Vehicle[]> {
    let url = `${API_BASE_URL}/vehicles`;
    const qs = new URLSearchParams();
    if (params) {
      if (params.type) qs.append('type', params.type);
      if (params.is_active !== undefined) qs.append('is_active', params.is_active.toString());
      if (params.status) qs.append('status', params.status);
      if (params.include_closed) qs.append('include_closed', 'true');
      if (qs.toString()) url += `?${qs.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener la flota de vehículos');
    const data = await response.json();
    return data.data || [];
  }

  static async getById(id: number): Promise<Vehicle> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/vehicles/${id}`);
    if (!response.ok) throw new Error('Error al obtener el vehículo');
    const data = await response.json();
    return data.data || data;
  }

  static async create(vehicleData: CreateVehicleData): Promise<Vehicle> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/vehicles`, {
      method: 'POST',
      body: JSON.stringify(vehicleData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear el vehículo');
    }
    const data = await response.json();
    return data.vehicle || data.data || data;
  }

  static async update(id: number, vehicleData: Partial<CreateVehicleData>): Promise<Vehicle> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(vehicleData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar el vehículo');
    }
    return response.json();
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/vehicles/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar el vehículo');
    }
  }

  static async changeStatus(id: number, status: VehicleStatus, notes?: string): Promise<Vehicle> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/vehicles/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al cambiar el estado');
    }
    const data = await response.json();
    return data.data;
  }

  static async getStatusHistory(id: number): Promise<VehicleStatusLogEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/vehicles/${id}/status-history`);
    if (!response.ok) throw new Error('Error al obtener el historial de estados');
    const data = await response.json();
    return data.data || [];
  }
}

// Pañol — Asignaciones de herramientas/grúas a proyecto + responsable. Tabla compartida entre
// Tool y Vehicle (exactamente uno de tool_id/vehicle_id viene seteado).
export type AssetAssignmentStatus = 'reserved' | 'delivered' | 'returned';
export type AssetCondition = 'bueno' | 'regular' | 'malo';
export type AssetCompleteness = 'completo' | 'faltante';

export interface AssetAssignment {
  id: number;
  tool_id?: number | null;
  vehicle_id?: number | null;
  project_id?: number | null;
  employee_id?: number | null;
  status: AssetAssignmentStatus;
  delivered_date?: string | null;
  returned_date?: string | null;
  delivery_condition?: AssetCondition | null;
  delivery_completeness?: AssetCompleteness | null;
  delivery_notes?: string | null;
  return_condition?: AssetCondition | null;
  return_completeness?: AssetCompleteness | null;
  return_notes?: string | null;
  tool?: Tool;
  vehicle?: Vehicle;
  project?: { id: number; name: string; code: string };
  employee?: { id: number; name: string; lastname: string };
  deliveredBy?: { id: number; name: string; lastname: string };
  receivedBy?: { id: number; name: string; lastname: string };
}

export interface CreateAssetAssignmentData {
  tool_id?: number;
  vehicle_id?: number;
  project_id?: number;
  employee_id?: number;
  delivered_date?: string;
  delivery_condition?: AssetCondition;
  delivery_completeness?: AssetCompleteness;
  delivery_notes?: string;
}

export interface DeliverAssignmentData {
  delivered_date?: string;
  delivery_condition: AssetCondition;
  delivery_completeness: AssetCompleteness;
  delivery_notes?: string;
}

export interface ReturnAssignmentData {
  returned_date?: string;
  return_condition: AssetCondition;
  return_completeness: AssetCompleteness;
  return_notes?: string;
  resulting_status?: 'available' | 'in_repair';
  responsible_employee_id?: number;
}

export class AssetAssignmentService {
  static async getAll(params?: {
    tool_id?: number; vehicle_id?: number; employee_id?: number; project_id?: number;
    status?: AssetAssignmentStatus; active?: boolean;
  }): Promise<AssetAssignment[]> {
    let url = `${API_BASE_URL}/asset-assignments`;
    if (params) {
      const qs = new URLSearchParams();
      if (params.tool_id) qs.append('tool_id', params.tool_id.toString());
      if (params.vehicle_id) qs.append('vehicle_id', params.vehicle_id.toString());
      if (params.employee_id) qs.append('employee_id', params.employee_id.toString());
      if (params.project_id) qs.append('project_id', params.project_id.toString());
      if (params.status) qs.append('status', params.status);
      if (params.active) qs.append('active', 'true');
      if (qs.toString()) url += `?${qs.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener las asignaciones');
    const data = await response.json();
    return data.data || [];
  }

  static async create(body: CreateAssetAssignmentData): Promise<AssetAssignment> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/asset-assignments`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear la asignación');
    }
    const data = await response.json();
    return data.data;
  }

  static async deliver(id: number, body: DeliverAssignmentData): Promise<AssetAssignment> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/asset-assignments/${id}/deliver`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al confirmar la entrega');
    }
    const data = await response.json();
    return data.data;
  }

  static async returnAssignment(id: number, body: ReturnAssignmentData): Promise<AssetAssignment> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/asset-assignments/${id}/return`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al registrar la devolución');
    }
    const data = await response.json();
    return data.data;
  }

  static async cancel(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/asset-assignments/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al cancelar la reserva');
    }
  }
}

export class OcaService {
  static async getAll(params?: { client_id?: number; supervisor_id?: number; project_id?: number; status?: string; type?: string; include_anuladas?: boolean }): Promise<Oca[]> {
    let url = `${API_BASE_URL}/ocas`;
    if (params) {
      const qs = new URLSearchParams();
      if (params.client_id) qs.append('client_id', params.client_id.toString());
      if (params.supervisor_id) qs.append('supervisor_id', params.supervisor_id.toString());
      if (params.project_id) qs.append('project_id', params.project_id.toString());
      if (params.status) qs.append('status', params.status);
      if (params.type) qs.append('type', params.type);
      if (params.include_anuladas) qs.append('include_anuladas', 'true');
      if (qs.toString()) url += `?${qs.toString()}`;
    }
    const response = await TokenManager.authenticatedFetch(url);
    if (!response.ok) throw new Error('Error al obtener los remitos / OCAs');
    const data = await response.json();
    return data.data || [];
  }

  static async getPendingEntries(clientId: number, type: 'man_hours' | 'crane_hours'): Promise<TimeEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/pending-entries?client_id=${clientId}&type=${type}`);
    if (!response.ok) throw new Error('Error al obtener registros de horas pendientes de remito');
    const data = await response.json();
    return data.data || [];
  }

  static async create(ocaData: { type: 'man_hours' | 'crane_hours'; client_id: number; time_entry_ids: number[]; notes?: string; project_id?: number; supervisor_id?: number }): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas`, {
      method: 'POST',
      body: JSON.stringify(ocaData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al generar la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async present(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/present`, {
      method: 'PUT',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al presentar la OCA');
    }
  }

  static async approve(id: number, file?: File, requiresBudget?: boolean): Promise<void> {
    const formData = new FormData();
    if (file) {
      formData.append('file', file);
    }
    if (requiresBudget !== undefined) {
      formData.append('requires_budget', String(requiresBudget));
    }
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/approve`, {
      method: 'PUT',
      headers: {
        // Dejar que fetch ponga el header Content-Type correcto para FormData
        'Content-Type': 'SKIP_MULTIPART_HEADER',
      },
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al aprobar la OCA');
    }
  }

  static async setRequiresBudget(id: number, requires_budget: boolean): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/requires-budget`, {
      method: 'PUT',
      body: JSON.stringify({ requires_budget }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar si requiere presupuesto');
    }
    const data = await response.json();
    return data.data;
  }

  static async presentBudget(id: number): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/budget/present`, {
      method: 'PUT',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al presentar el presupuesto');
    }
    const data = await response.json();
    return data.data;
  }

  static async approveBudget(id: number, approvedBySupervisorId?: number): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/budget/approve`, {
      method: 'PUT',
      body: JSON.stringify({ approved_by_supervisor_id: approvedBySupervisorId }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al aprobar el presupuesto');
    }
    const data = await response.json();
    return data.data;
  }

  static async reject(id: number, reason: string): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ rejection_reason: reason }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al rechazar la OCA');
    }
  }

  static async correct(id: number): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/correct`, {
      method: 'POST',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al corregir la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async setHourlyRate(id: number, hourly_rate: number): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/hourly-rate`, {
      method: 'PUT',
      body: JSON.stringify({ hourly_rate }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al guardar el valor de referencia');
    }
    const data = await response.json();
    return data.data || data;
  }

  // Precio general de los materiales de la OCA, con margen en porcentaje o en monto (FLOWS.md §99).
  static async setMaterialsPrice(id: number, payload: { materials_cost: number; margin_type: 'percent' | 'amount'; margin_value: number }): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/materials-price`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al guardar el precio de los materiales');
    }
    const data = await response.json();
    return data.data || data;
  }

  // OCAs de grúa: un valor de referencia por vehículo, no uno solo para toda la OCA.
  static async setVehicleRates(id: number, rates: { vehicle_id: number; hourly_rate: number }[]): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/hourly-rate`, {
      method: 'PUT',
      body: JSON.stringify({ rates }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al guardar el valor de referencia');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async annul(id: number, reason?: string): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/annul`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al anular la OCA');
    }
  }

  static async updateLines(id: number, lines: Partial<OcaLine>[]): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/lines`, {
      method: 'PUT',
      body: JSON.stringify({ lines }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al actualizar las líneas de la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async addEntries(id: number, timeEntryIds: number[]): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/add-entries`, {
      method: 'PUT',
      body: JSON.stringify({ time_entry_ids: timeEntryIds }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al agregar registros a la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async removeEntries(id: number, timeEntryIds: number[]): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/remove-entries`, {
      method: 'PUT',
      body: JSON.stringify({ time_entry_ids: timeEntryIds }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al remover registros de la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async addLine(id: number, lineData: Partial<OcaLine>): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/lines`, {
      method: 'POST',
      body: JSON.stringify(lineData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al agregar línea manual a la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async removeLine(id: number, lineId: number): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/lines/${lineId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar la línea de la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async replaceLine(id: number, lineId: number, lineData: Partial<OcaLine>): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/lines/${lineId}/replace`, {
      method: 'PUT',
      body: JSON.stringify(lineData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al editar la línea de la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async addMaterialItem(id: number, itemData: Partial<OcaMaterialItem>): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/materials`, {
      method: 'POST',
      body: JSON.stringify(itemData),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al agregar el material a la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }

  static async removeMaterialItem(id: number, itemId: number): Promise<Oca> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/ocas/${id}/materials/${itemId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al eliminar el material de la OCA');
    }
    const data = await response.json();
    return data.data || data;
  }
}


// Web Push — suscripciones de dispositivo. `getVapidPublicKey` es pública (fetch crudo, mismo
// patrón que PublicInvitationService); subscribe/unsubscribe van por el token porque identifican
// AL USUARIO dueño del dispositivo (ver FLOWS.md flujo 28).
export interface PushSubscriptionPayload {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export class PushSubscriptionService {
  // El service worker vive en un scope sin DOM (no puede leer window.__ENV__) y corre en un
  // origen distinto al de la API — necesita este valor para la reconciliación best-effort de
  // `pushsubscriptionchange` (capa 2, ver FLOWS.md flujo 28). Se guarda en IndexedDB al
  // suscribirse, no se hardcodea en el SW.
  static getApiBaseUrl(): string {
    return API_BASE_URL;
  }

  static async getVapidPublicKey(): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/public/push/vapid-public-key`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al obtener la clave de notificaciones push');
    }
    const data = await response.json();
    return data.publicKey;
  }

  static async subscribe(subscription: PushSubscriptionPayload): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/push-subscriptions`, {
      method: 'POST',
      body: JSON.stringify(subscription),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al activar las notificaciones');
    }
  }

  static async unsubscribe(endpoint: string): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/push-subscriptions/unsubscribe`, {
      method: 'POST',
      body: JSON.stringify({ endpoint }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al desactivar las notificaciones');
    }
  }

  // Estado segun el SERVIDOR. El diálogo lo cruza con el estado del browser: tener una
  // suscripción local viva no significa que el servidor la tenga registrada, y esa diferencia
  // es justamente el caso en el que "dice activado y no llega nada".
  static async status(endpoint?: string): Promise<PushServerStatus> {
    const qs = endpoint ? `?endpoint=${encodeURIComponent(endpoint)}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/push-subscriptions${qs}`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al consultar el estado de las notificaciones');
    }
    const data = await response.json();
    return data.data;
  }

  static async sendTest(): Promise<{ sent: number; devices: number }> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/me/push-subscriptions/test`, {
      method: 'POST',
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al enviar la notificación de prueba');
    }
    const data = await response.json();
    return data.data;
  }
}

export interface PushServerStatus {
  devices: number;
  thisDeviceRegistered: boolean | null;
  vapidConfigured: boolean;
}

// ============== Adicionales ==============
// Un adicional es un proyecto urgente (Project.is_additional) que nace con su presupuesto en
// borrador, con o sin proyecto padre. Los materiales se cargan acá pero viven en el presupuesto
// vigente; el margen y el precio al cliente nunca se ven ni se editan desde este módulo.

// Etapa de un adicional para las pestañas del listado (FLOWS.md §96): la calcula el backend.
export type AdditionalStage = 'active' | 'to_budget' | 'sent' | 'approved' | 'cancelled';

export interface AdditionalBudgetSummary {
  id: number;
  number: string;
  status: Budget['status'];
  currency?: BudgetCurrency;
  rejection_reason?: string | null;
  rejected_at?: string | null;
  sent_at?: string | null;
  approved_at?: string | null;
  // Control de concurrencia (ver FLOWS.md §35) — AdditionalService.updateMaterials la exige.
  revision: number;
  // Solo en budget_history
  created_at?: string;
}

// Línea de material de un adicional: sin margen ni precio. El costo solo viene con material_costs_read.
export interface AdditionalMaterialItem {
  id?: number;
  material_id: number | null;
  provider_id?: number | null;
  provider?: MaterialProvider | null;
  description: string;
  quantity: number;
  material_unit_id: number;
  materialUnit?: MaterialUnit;
  material?: { id: number; description: string } | null;
  material_cost_snapshot?: number | null;
  material_cost_currency?: BudgetCurrency | null;
}

export interface Additional extends Project {
  stage?: AdditionalStage;
  // Presupuesto vigente: el último no rechazado o, si todos están rechazados, el último rechazado.
  current_budget: AdditionalBudgetSummary | null;
  current_budget_items?: AdditionalMaterialItem[];
  budget_history?: AdditionalBudgetSummary[];
  consumed_hours_own: number;
  // La parte manual de consumed_hours_own (horas manuales, FLOWS.md §56). hour_buckets viene de Project.
  consumed_hours_manual_own?: number;
  // Responsables actuales del adicional (FLOWS.md §88): quien se lo asignaron, o gerencia a la que se
  // le pidió cerrar el presupuesto al notificar la finalización (§50).
  budgetAssignees?: { id: number; name: string; lastname: string }[];
  finish_notified_at?: string | null;
  // Solo en el listado: último evento assigned/reassigned (revisión de la tarjeta del tablero).
  last_assignment?: AdditionalLastAssignment | null;
}

export interface AdditionalLastAssignment {
  id: number;
  at: string;
  event: 'assigned' | 'reassigned';
  comment: string | null;
  from: { id: number; name: string; lastname: string } | null;
}

// Bitácora del adicional (GET /additionals/:id/history, FLOWS.md §88): mismo formato que la de la PC.
export interface AdditionalHistoryEntry {
  id: string;
  source: 'additional' | 'budget';
  event: 'assigned' | 'reassigned' | 'finished' | 'budget_sent' | 'budget_approved' | 'budget_rejected';
  at: string;
  actor: { id: number; name: string; lastname: string } | null;
  recipients: { id: number; name: string; lastname: string }[];
  comment?: string | null;
  budget: { id: number; number: string } | null;
}

export interface CreateAdditionalData {
  name: string;
  client_id?: number;
  plant_id?: number | null;
  parent_id?: number | null;
  description?: string;
  start_date?: string;
  currency?: BudgetCurrency;
  // Asignación opcional en el alta (FLOWS.md §88).
  assignee_ids?: number[];
  assignment_comment?: string;
}

export interface UpdateAdditionalData {
  name?: string;
  description?: string | null;
  plant_id?: number | null;
  // null quita el padre
  parent_id?: number | null;
  status?: Project['status'];
  start_date?: string | null;
  end_date?: string | null;
}

export interface AdditionalParentOption {
  id: number;
  code: string;
  name: string;
  client_id: number;
  plant_id?: number | null;
  plant?: { id: number; name: string } | null;
}

export interface AdditionalClientOption { id: number; razonSocial: string }
export interface AdditionalPlantOption { id: number; name: string; client_id: number }

export class AdditionalService {
  private static async parse<T>(response: Response, fallback: string): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallback);
    }
    const data = await response.json();
    return data.data;
  }

  static async getAll(params?: { client_id?: number; status?: string; has_parent?: boolean; q?: string; pending_budget_for_me?: boolean; assigned_to_me?: boolean; include_closed?: boolean }): Promise<Additional[]> {
    const qs = new URLSearchParams();
    if (params?.client_id) qs.append('client_id', String(params.client_id));
    if (params?.status) qs.append('status', params.status);
    if (params?.has_parent !== undefined) qs.append('has_parent', String(params.has_parent));
    if (params?.q) qs.append('q', params.q);
    if (params?.pending_budget_for_me) qs.append('pending_budget_for_me', 'true');
    if (params?.assigned_to_me) qs.append('assigned_to_me', 'true');
    if (params?.include_closed) qs.append('include_closed', 'true');
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals${qs.toString() ? `?${qs}` : ''}`);
    return (await this.parse<Additional[]>(response, 'Error al obtener adicionales')) || [];
  }

  // Una pestaña del listado + cuántos hay en cada una (los contadores respetan los filtros).
  static async getByTab(
    tab: AdditionalStage,
    params?: { client_id?: number; has_parent?: boolean; q?: string; assigned_to_me?: boolean },
  ): Promise<{ data: Additional[]; counts: Record<AdditionalStage, number> }> {
    const qs = new URLSearchParams({ tab });
    if (params?.client_id) qs.append('client_id', String(params.client_id));
    if (params?.has_parent !== undefined) qs.append('has_parent', String(params.has_parent));
    if (params?.q) qs.append('q', params.q);
    if (params?.assigned_to_me) qs.append('assigned_to_me', 'true');
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals?${qs}`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al obtener adicionales');
    }
    return response.json();
  }

  static async get(id: number): Promise<Additional> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/${id}`);
    return this.parse<Additional>(response, 'Error al obtener el adicional');
  }

  static async create(body: CreateAdditionalData): Promise<Additional> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals`, { method: 'POST', body: JSON.stringify(body) });
    return this.parse<Additional>(response, 'Error al crear el adicional');
  }

  static async update(id: number, body: UpdateAdditionalData): Promise<Additional> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    return this.parse<Additional>(response, 'Error al actualizar el adicional');
  }

  // "Notificar finalización": pasa el adicional a Completado y avisa a gerencia (assignee_ids, al
  // menos uno con budgets_send). Reemplaza el set de responsables si ya había (FLOWS.md §50).
  static async finish(id: number, assignee_ids: number[], comment?: string): Promise<Additional> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/${id}/finish`, { method: 'PUT', body: JSON.stringify({ assignee_ids, comment }) });
    return this.parse<Additional>(response, 'Error al notificar la finalización');
  }

  // Asignar / reasignar responsables (reemplaza el set, FLOWS.md §88). No en completado ni cancelado.
  static async assign(id: number, assignee_ids: number[], comment?: string): Promise<Additional> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/${id}/assign`, { method: 'PUT', body: JSON.stringify({ assignee_ids, comment }) });
    return this.parse<Additional>(response, 'Error al asignar el adicional');
  }

  static async getHistory(id: number): Promise<AdditionalHistoryEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/${id}/history`);
    return (await this.parse<AdditionalHistoryEntry[]>(response, 'Error al obtener el historial del adicional')) || [];
  }

  // Materiales del presupuesto vigente (solo en borrador; 409 si ya se envió). `revision` es
  // obligatoria (control de concurrencia, ver FLOWS.md §35) — viene del último GET/PUT del
  // presupuesto del adicional.
  static async updateMaterials(id: number, items: AdditionalMaterialItem[], revision: number): Promise<AdditionalMaterialItem[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/${id}/materials`, { method: 'PUT', body: JSON.stringify({ items, revision }) });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (response.status === 409 && error.error === 'budget_stale') {
        throw new ConflictError(error.message || 'Otro usuario guardó cambios en este presupuesto.', {
          reason: 'budget_stale',
          current_revision: error.current_revision,
          last_edited_by: error.last_edited_by || null,
          last_edited_at: error.last_edited_at || null,
        });
      }
      if (response.status === 409 && error.error === 'budget_locked') {
        throw new ConflictError(error.message || 'Otro usuario tiene este presupuesto en edición.', {
          reason: 'budget_locked',
          locked_by: error.locked_by || null,
        });
      }
      throw new Error(error.error || 'Error al guardar los materiales');
    }
    const data = await response.json();
    return data.data;
  }

  // "Nuevo presupuesto" a partir del rechazado, vinculado al mismo adicional.
  static async newBudget(id: number): Promise<Additional> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/${id}/budgets`, { method: 'POST' });
    return this.parse<Additional>(response, 'Error al crear el presupuesto nuevo');
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al eliminar el adicional');
    }
  }

  static async getParentOptions(clientId: number): Promise<AdditionalParentOption[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/parent-options?client_id=${clientId}`);
    return (await this.parse<AdditionalParentOption[]>(response, 'Error al obtener los proyectos padre')) || [];
  }

  // Listas mínimas (id + nombre) de clientes y plantas, para que alcance con additionals_*.
  static async getCatalogClients(): Promise<AdditionalClientOption[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/catalog/clients`);
    return (await this.parse<AdditionalClientOption[]>(response, 'Error al obtener clientes')) || [];
  }

  static async getCatalogPlants(): Promise<AdditionalPlantOption[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/catalog/plants`);
    return (await this.parse<AdditionalPlantOption[]>(response, 'Error al obtener plantas')) || [];
  }

  // Catálogo para cargar materiales: mismos handlers que Materiales, pero bajo /additionals para
  // que alcance con los permisos additionals_* (el costo sigue gateado por material_costs_read).
  static async getCatalogMaterials(): Promise<Material[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/catalog/materials?is_active=true`);
    return (await this.parse<Material[]>(response, 'Error al obtener materiales')) || [];
  }

  static async getCatalogUnits(): Promise<MaterialUnit[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/catalog/units?is_active=true`);
    return (await this.parse<MaterialUnit[]>(response, 'Error al obtener unidades')) || [];
  }

  static async getCatalogProviders(): Promise<MaterialProvider[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/catalog/providers`);
    return (await this.parse<MaterialProvider[]>(response, 'Error al obtener proveedores')) || [];
  }

  static async createCatalogMaterial(body: CreateMaterialData): Promise<Material> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/catalog/materials`, { method: 'POST', body: JSON.stringify(body) });
    return this.parse<Material>(response, 'Error al crear el material');
  }

  static async createCatalogUnit(label: string): Promise<MaterialUnit> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/catalog/units`, { method: 'POST', body: JSON.stringify({ label }) });
    return this.parse<MaterialUnit>(response, 'Error al crear la unidad');
  }

  static async createCatalogProvider(razonSocial: string): Promise<MaterialProvider> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/additionals/catalog/providers`, { method: 'POST', body: JSON.stringify({ razonSocial }) });
    return this.parse<MaterialProvider>(response, 'Error al crear el proveedor');
  }
}

// ============== Seguimiento de proyectos/adicionales ==============
// Notas de seguimiento con fecha, autor y fotos opcionales. Registro de solo agregar: no hay
// edición ni borrado — una nota equivocada se corrige con otra nueva. La fecha la pone el servidor.

export interface ProjectLogFile {
  id: number;
  file_url: string;
  file_name?: string | null;
  mime_type?: string | null;
  size_bytes?: number | null;
}

export interface ProjectLogEntry {
  id: number;
  project_id: number;
  user_id: number;
  note: string | null;
  createdAt: string;
  author?: { id: number; name: string; lastname: string };
  files: ProjectLogFile[];
}

export class ProjectLogService {
  // Más nuevas primero. beforeId trae las anteriores a esa entrada ("cargar más").
  static async list(projectId: number, beforeId?: number): Promise<{ data: ProjectLogEntry[]; has_more: boolean }> {
    const qs = beforeId ? `?before_id=${beforeId}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/project-logs/${projectId}${qs}`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al obtener el seguimiento');
    }
    return response.json();
  }

  static async create(projectId: number, note: string, photos: File[]): Promise<ProjectLogEntry> {
    const formData = new FormData();
    if (note.trim()) formData.append('note', note.trim());
    photos.forEach((photo) => formData.append('files', photo));
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/project-logs/${projectId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al agregar la nota');
    }
    const data = await response.json();
    return data.data;
  }
}

// --- HORAS MANUALES (FLOWS.md §56) ---
// Horas registradas a mano en un proyecto o adicional, con un detalle: descuentan de la bolsa del
// rubro pero nunca tocan presupuesto, liquidación, OCAs ni costo de mano de obra. No se editan ni se
// borran: se anulan con motivo.
export interface ManualHourEntry {
  id: number;
  project_id: number;
  budget_item_type_id: number | null;
  hours: number;
  date: string;
  description: string;
  status: 'active' | 'voided';
  created_by: number;
  voided_by?: number | null;
  voided_at?: string | null;
  void_reason?: string | null;
  created_at: string;
  itemType?: { id: number; name: string } | null;
  author?: { id: number; name: string; lastname: string } | null;
  voider?: { id: number; name: string; lastname: string } | null;
}

export class ManualHoursService {
  private static async parse<T>(response: Response, fallback: string): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallback);
    }
    const data = await response.json();
    return data.data;
  }

  static async list(projectId: number): Promise<ManualHourEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/time-entries/manual?project_id=${projectId}`);
    return (await this.parse<ManualHourEntry[]>(response, 'Error al obtener las horas manuales')) || [];
  }

  static async create(body: { project_id: number; budget_item_type_id: number | null; hours: number; date?: string; description: string }): Promise<ManualHourEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/time-entries/manual`, { method: 'POST', body: JSON.stringify(body) });
    return this.parse<ManualHourEntry>(response, 'Error al registrar las horas manuales');
  }

  static async void(id: number, voidReason: string): Promise<ManualHourEntry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/time-entries/manual/${id}/void`, {
      method: 'PUT',
      body: JSON.stringify({ void_reason: voidReason }),
    });
    return this.parse<ManualHourEntry>(response, 'Error al anular las horas manuales');
  }
}

// Consultas que entran por el formulario de contacto de la web institucional (FLOWS.md §58).
// Se crean solo desde el endpoint público; en el dashboard se listan, se toman, se cierran y se
// borran. Lo que escribió el visitante no se edita.
export type ContactInquiryReason = 'budget_request' | 'general' | 'supplier' | 'other';
export type ContactInquiryStatus = 'new' | 'in_progress' | 'closed';

export interface ContactInquiry {
  id: number;
  reason: ContactInquiryReason;
  name: string;
  company?: string | null;
  phone?: string | null;
  email?: string | null;
  message: string;
  status: ContactInquiryStatus;
  internal_notes?: string | null;
  handled_by?: number | null;
  handled_at?: string | null;
  closed_by?: number | null;
  closed_at?: string | null;
  // Sequelize `underscored` deja los timestamps en camelCase en el JSON.
  createdAt: string;
  updatedAt: string;
  handledByUser?: { id: number; name: string; lastname: string } | null;
  closedByUser?: { id: number; name: string; lastname: string } | null;
}

export class ContactInquiryService {
  static async getAll(params?: { reason?: ContactInquiryReason; status?: ContactInquiryStatus; q?: string; include_closed?: boolean }): Promise<ContactInquiry[]> {
    const qs = new URLSearchParams();
    if (params?.reason) qs.append('reason', params.reason);
    if (params?.status) qs.append('status', params.status);
    if (params?.q) qs.append('q', params.q);
    if (params?.include_closed) qs.append('include_closed', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/contact-inquiries${suffix}`);
    if (!response.ok) throw new Error('Error al obtener las consultas web');
    const data = await response.json();
    return data.data || [];
  }

  static async getById(id: number): Promise<ContactInquiry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/contact-inquiries/${id}`);
    if (!response.ok) throw new Error('Error al obtener la consulta');
    return (await response.json()).data;
  }

  static async update(id: number, body: { status?: ContactInquiryStatus; internal_notes?: string }): Promise<ContactInquiry> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/contact-inquiries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al actualizar la consulta');
    }
    return (await response.json()).data;
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/contact-inquiries/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al eliminar la consulta');
    }
  }
}

// Postulantes (FLOWS.md §59): la PERSONA que se presenta a trabajar (Candidate) y sus postulaciones
// (CandidateApplication). Carga interna desde el dashboard; el formulario público y la conversión en
// empleado son etapas siguientes.
export type CandidateStage = 'new' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected' | 'withdrawn';
export type CandidateSource = 'web' | 'in_person' | 'referral' | 'other';
export type CandidateFileKind = 'cv' | 'cover_letter' | 'certificate' | 'other';
export type CandidateRejectionReason =
  | 'profile_mismatch' | 'no_vacancies' | 'no_response' | 'failed_interview' | 'salary_expectations' | 'other';

export interface CandidateApplication {
  id: number;
  candidate_id: number;
  stage: CandidateStage;
  position_of_interest?: string | null;
  cover_letter?: string | null;
  rejection_reason?: CandidateRejectionReason | null;
  rejection_notes?: string | null;
  source: CandidateSource;
  applied_at: string;
}

export interface CandidateFile {
  id: number;
  candidate_id: number;
  application_id?: number | null;
  kind: CandidateFileKind;
  file_url: string;
  file_name?: string | null;
  mime_type?: string | null;
  size_bytes?: number | null;
  uploader?: { id: number; name: string; lastname: string } | null;
}

// Empleado (actual o ex) que comparte DNI/CUIL con un postulante — se calcula al leer en el backend.
export interface CandidateEmployeeMatch {
  id: number;
  name: string;
  lastname: string;
  status: string;
  termination_date?: string | null;
  deleted: boolean;
}

export interface Candidate {
  id: number;
  name: string;
  lastname: string;
  dni?: string | null;
  cuil?: string | null;
  email?: string | null;
  phone?: string | null;
  birth_date?: string | null;
  address?: string | null;
  locality?: string | null;
  trade?: string | null;
  category_id?: number | null;
  years_experience?: number | null;
  has_driver_license: boolean;
  notes?: string | null;
  source: CandidateSource;
  referred_by_employee_id?: number | null;
  employee_id?: number | null;
  // Consentimiento de tratamiento de datos: cuándo aceptó y qué versión del texto (la carga interna no lo tiene).
  consent_accepted_at?: string | null;
  consent_version?: string | null;
  // Sequelize `underscored` deja los timestamps automáticos en camelCase en el JSON.
  createdAt: string;
  // Solo en el listado:
  files_count?: number | string;
  // Listado (versión resumida) y detalle:
  applications?: CandidateApplication[];
  category?: { id: number; name: string } | null;
  // Solo en el detalle:
  files?: CandidateFile[];
  employee?: { id: number; name: string; lastname: string } | null;
  referredBy?: { id: number; name: string; lastname: string } | null;
  createdByUser?: { id: number; name: string; lastname: string } | null;
  former_employee?: CandidateEmployeeMatch | null;
  current_employee?: CandidateEmployeeMatch | null;
  interviews?: CandidateInterview[];
}

export interface CandidateDuplicates {
  candidates: (Pick<Candidate, 'id' | 'name' | 'lastname' | 'dni' | 'cuil' | 'email' | 'phone'> & { matched_on: ('dni' | 'cuil' | 'email' | 'phone')[] })[];
  current_employees: CandidateEmployeeMatch[];
  former_employees: CandidateEmployeeMatch[];
}

export interface CandidateHistoryEntry {
  id: number;
  application_id: number;
  position_of_interest?: string | null;
  event: 'created' | 'stage_changed' | 'reopened' | 'resubmitted' | 'converted'
    | 'interview_scheduled' | 'interview_rescheduled' | 'interview_cancelled' | 'interview_result';
  from_stage?: CandidateStage | null;
  to_stage?: CandidateStage | null;
  comment?: string | null;
  at: string;
  actor: { id: number; name: string; lastname: string } | null;
}

// Los datos de la persona tal cual se tipean en el formulario (strings; el backend normaliza).
export interface CandidateFormValues {
  name: string;
  lastname: string;
  dni: string;
  cuil: string;
  email: string;
  phone: string;
  birth_date: string;
  address: string;
  locality: string;
  trade: string;
  category_id: string;
  years_experience: string;
  has_driver_license: boolean;
  notes: string;
  source: Exclude<CandidateSource, 'web'>;
}

export interface CandidateCreateValues extends CandidateFormValues {
  position_of_interest: string;
  cover_letter: string;
}

export interface CandidateUploadFile {
  file: File;
  kind: CandidateFileKind;
}

export type InterviewModality = 'in_person' | 'phone' | 'video';
export type InterviewStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';
export type InterviewRecommendation = 'advance' | 'hold' | 'reject';

export interface CandidateInterview {
  id: number;
  application_id: number;
  scheduled_at: string;
  duration_minutes: number;
  modality: InterviewModality;
  location?: string | null;
  status: InterviewStatus;
  rating?: number | null;
  recommendation?: InterviewRecommendation | null;
  feedback?: string | null;
  interviewers?: { id: number; name: string; lastname: string }[];
}

// Entrevista de hoy o mañana del usuario, con el postulante (aviso del tablero).
export interface UpcomingInterview extends CandidateInterview {
  application: {
    id: number;
    position_of_interest?: string | null;
    candidate: { id: number; name: string; lastname: string; phone?: string | null };
  };
}

export interface InterviewScheduleValues {
  application_id?: number;
  scheduled_at: string; // ISO
  duration_minutes: number;
  modality: InterviewModality;
  location: string;
  interviewer_ids: number[];
}

export class CandidateService {
  private static async parse<T>(response: Response, fallback: string): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallback);
    }
    return (await response.json()).data;
  }

  private static appendFields(formData: FormData, values: Record<string, string | boolean | undefined>) {
    Object.entries(values).forEach(([key, value]) => {
      if (value === undefined) return;
      formData.append(key, typeof value === 'boolean' ? String(value) : value);
    });
  }

  private static appendFiles(formData: FormData, files: CandidateUploadFile[]) {
    files.forEach((f) => formData.append('files', f.file));
    // Mismo orden que `files`: el backend asocia cada tipo con el archivo de su posición.
    formData.append('file_kinds', JSON.stringify(files.map((f) => f.kind)));
  }

  static async getAll(params?: { q?: string; stage?: CandidateStage; source?: CandidateSource; include_closed?: boolean }): Promise<Candidate[]> {
    const qs = new URLSearchParams();
    if (params?.q) qs.append('q', params.q);
    if (params?.stage) qs.append('stage', params.stage);
    if (params?.source) qs.append('source', params.source);
    if (params?.include_closed) qs.append('include_closed', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates${suffix}`);
    return (await this.parse<Candidate[]>(response, 'Error al obtener los postulantes')) || [];
  }

  static async getById(id: number): Promise<Candidate> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${id}`);
    return this.parse<Candidate>(response, 'Error al obtener el postulante');
  }

  static async checkDuplicates(params: { dni?: string; cuil?: string; email?: string; phone?: string; exclude_id?: number }): Promise<CandidateDuplicates> {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') qs.append(key, String(value));
    });
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/check-duplicates?${qs.toString()}`);
    return this.parse<CandidateDuplicates>(response, 'Error al buscar duplicados');
  }

  static async create(values: CandidateCreateValues, files: CandidateUploadFile[]): Promise<Candidate> {
    const formData = new FormData();
    this.appendFields(formData, { ...values });
    this.appendFiles(formData, files);
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: formData,
    });
    return this.parse<Candidate>(response, 'Error al crear el postulante');
  }

  static async update(id: number, values: Partial<CandidateFormValues>): Promise<Candidate> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(values),
    });
    return this.parse<Candidate>(response, 'Error al actualizar el postulante');
  }

  static async delete(id: number): Promise<void> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al eliminar el postulante');
    }
  }

  static async addFiles(id: number, files: CandidateUploadFile[], applicationId?: number): Promise<Candidate> {
    const formData = new FormData();
    if (applicationId) formData.append('application_id', String(applicationId));
    this.appendFiles(formData, files);
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${id}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'SKIP_MULTIPART_HEADER' },
      body: formData,
    });
    return this.parse<Candidate>(response, 'Error al subir los archivos');
  }

  static async removeFile(id: number, fileId: number): Promise<Candidate> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${id}/files/${fileId}`, { method: 'DELETE' });
    return this.parse<Candidate>(response, 'Error al eliminar el archivo');
  }

  static async createApplication(id: number, body: { position_of_interest?: string; cover_letter?: string }): Promise<Candidate> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${id}/applications`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return this.parse<Candidate>(response, 'Error al crear la postulación');
  }

  static async changeStage(
    id: number,
    applicationId: number,
    body: { stage: CandidateStage; comment?: string; rejection_reason?: CandidateRejectionReason; rejection_notes?: string }
  ): Promise<Candidate> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${id}/applications/${applicationId}/stage`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    return this.parse<Candidate>(response, 'Error al cambiar la etapa');
  }

  static async getHistory(id: number): Promise<CandidateHistoryEntry[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${id}/history`);
    return (await this.parse<CandidateHistoryEntry[]>(response, 'Error al obtener el historial')) || [];
  }
}

// "Trabajá con nosotros" (FLOWS.md §60): formulario público, SIN sesión, así que no pasa por
// TokenManager.authenticatedFetch. Multipart: los datos van como campos y el CV (y la carta, si hay)
// como `files`, con `file_kinds` en el mismo orden.
export interface JobApplicationValues {
  name: string;
  lastname: string;
  dni: string;
  email: string;
  phone: string;
  birth_date: string;
  locality: string;
  trade: string;
  years_experience: string;
  has_driver_license: boolean;
  cover_letter: string;
  // Campo trampa: oculto para las personas; si viene completo el servidor descarta el envío.
  website: string;
}

export class PublicJobApplicationService {
  // `consentVersion`: la versión del texto de privacidad que la persona VIO al aceptar (la que trajo getPublicCurrent).
  static async submit(values: JobApplicationValues, cv: File, coverLetterFile: File | null | undefined, consentVersion: number): Promise<string> {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.append(key, typeof value === 'boolean' ? String(value) : value));
    formData.append('consent', 'true');
    formData.append('consent_version', String(consentVersion));
    const files: { file: File; kind: 'cv' | 'cover_letter' }[] = [{ file: cv, kind: 'cv' }];
    if (coverLetterFile) files.push({ file: coverLetterFile, kind: 'cover_letter' });
    files.forEach((f) => formData.append('files', f.file));
    formData.append('file_kinds', JSON.stringify(files.map((f) => f.kind)));

    // Sin header Content-Type: el navegador lo arma con el boundary del multipart.
    const response = await fetch(`${API_BASE_URL}/public/job-applications`, { method: 'POST', body: formData });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || 'No pudimos enviar tu postulación. Probá de nuevo en unos minutos.');
    return body.message || 'Recibimos tu postulación.';
  }
}

export class CandidateInterviewService {
  private static async parse<T>(response: Response, fallback: string): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallback);
    }
    return (await response.json()).data;
  }

  static async create(candidateId: number, values: InterviewScheduleValues): Promise<CandidateInterview> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${candidateId}/interviews`, {
      method: 'POST',
      body: JSON.stringify(values),
    });
    return this.parse(response, 'Error al agendar la entrevista');
  }

  static async update(
    candidateId: number,
    interviewId: number,
    values: Partial<Omit<InterviewScheduleValues, 'application_id'>> & { status?: 'cancelled' | 'no_show' }
  ): Promise<CandidateInterview> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${candidateId}/interviews/${interviewId}`, {
      method: 'PUT',
      body: JSON.stringify(values),
    });
    return this.parse(response, 'Error al actualizar la entrevista');
  }

  static async saveResult(
    candidateId: number,
    interviewId: number,
    values: { rating: number; recommendation: InterviewRecommendation; feedback: string }
  ): Promise<CandidateInterview> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/${candidateId}/interviews/${interviewId}/result`, {
      method: 'PUT',
      body: JSON.stringify(values),
    });
    return this.parse(response, 'Error al guardar el resultado');
  }

  static async getUpcoming(): Promise<UpcomingInterview[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/candidates/interviews/upcoming`);
    return (await this.parse<UpcomingInterview[]>(response, 'Error al obtener las entrevistas')) || [];
  }

  // Usuarios que pueden ver postulantes, para el combo de entrevistadores (sin exigir users_read).
  static async getInterviewers(): Promise<{ id: number; name: string; lastname: string }[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/lookup/interviewers`);
    return (await this.parse<{ id: number; name: string; lastname: string }[]>(response, 'Error al obtener los entrevistadores')) || [];
  }
}

// Texto de privacidad de "Trabajá con nosotros" (FLOWS.md §63): versionado y de solo agregar. El público
// lee solo la versión vigente; el historial y la publicación son de Configuración General.
export interface ConsentText {
  id: number;
  version: number;
  content: string;
  created_at: string;
  created_by: { id: number; name: string; lastname: string } | null;
}

export class ConsentTextService {
  // Sin sesión: lo usa la página pública. Devuelve la versión que después se manda al enviar el formulario.
  static async getPublicCurrent(): Promise<{ version: number; content: string }> {
    const response = await fetch(`${API_BASE_URL}/public/job-applications/privacy`);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || 'No se pudo cargar el texto de privacidad.');
    return body.data;
  }

  static async list(): Promise<ConsentText[]> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/system-settings/privacy-texts`);
    if (!response.ok) throw new Error('Error al obtener el historial del texto de privacidad');
    return (await response.json()).data || [];
  }

  static async publish(content: string): Promise<ConsentText> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/system-settings/privacy-texts`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Error al publicar el texto de privacidad');
    }
    return (await response.json()).data;
  }
}

// Sitio web público (FLOWS.md §86): contenido editable de la landing. La estructura (bloques, orden, paleta) vive
// en el landing.json de la marca; esto es lo que el cliente pisa desde Configuración General.
export type SiteLinkKind = 'whatsapp' | 'phone' | 'email' | 'address' | 'url' | 'internal';
export type SiteLinkGroup = 'contact' | 'quick';
export type SiteResource = 'services' | 'links';

export interface SiteBlockRow {
  block_type: string;
  content: Record<string, unknown>;
  is_visible: boolean;
}
export interface SiteServiceRow {
  id: number;
  title: string;
  text: string;
  bullets: string[];
  icon: string;
  /** Imagen de fondo de la tarjeta, ya lista para mostrar (FLOWS.md §90 Etapa 5). Se cambia con uploadServiceImage. */
  image: string | null;
  display_order: number;
  is_active: boolean;
}
/**
 * Un cliente REAL del módulo Clientes con su ficha web (FLOWS.md §90 Etapa 6). `id` es el del cliente. Solo los
 * campos que usa la pestaña Clientes del sitio, como un tipo de /lookup: no es el `Client` completo.
 */
export interface SiteWebClient {
  id: number;
  razonSocial: string;
  /** Activo en el módulo Clientes (solo informativo: no decide si sale en la web). */
  is_active: boolean;
  /** Nombre para la web; vacío = la razón social. */
  display_name: string;
  /** URL lista para mostrar, o null (la web muestra las iniciales). */
  logo: string | null;
  is_visible: boolean;
  display_order: number | null;
  initials: string;
}
export interface SiteLinkRow {
  id: number;
  group: SiteLinkGroup;
  kind: SiteLinkKind;
  label: string;
  value: string;
  icon: string;
  display_order: number;
  is_active: boolean;
}
export interface SiteAdminData {
  blocks: SiteBlockRow[];
  services: SiteServiceRow[];
  links: SiteLinkRow[];
  touched: { services: boolean; contact_links: boolean; quick_links: boolean };
}

export type CreateSiteServiceData = Pick<SiteServiceRow, 'title' | 'icon'> & Partial<Pick<SiteServiceRow, 'text' | 'bullets' | 'is_active'>>;
export type CreateSiteLinkData = Pick<SiteLinkRow, 'group' | 'kind' | 'label' | 'value' | 'icon'> & Partial<Pick<SiteLinkRow, 'is_active'>>;

// Lo que dice el manifiesto de la marca hoy (GET /site-defaults del propio frontend), para poder cargarlo en la
// base y editarlo en vez de tipearlo de cero.
export interface SiteDefaults {
  blocks: { type: string; navLabel: string | null; content: Record<string, unknown> }[];
  footer: { contact: Omit<SiteLinkRow, 'id' | 'group' | 'display_order' | 'is_active'>[]; links: Omit<SiteLinkRow, 'id' | 'group' | 'display_order' | 'is_active'>[] };
}

export class SiteContentService {
  private static async request<T>(path: string, method: string, body: unknown, fallbackError: string): Promise<T> {
    const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/system-settings/site${path}`, {
      method,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallbackError);
    }
    if (method !== 'GET') requestSiteRevalidation();
    return (await response.json()).data as T;
  }

  static getAll(): Promise<SiteAdminData> {
    return this.request('', 'GET', undefined, 'Error al obtener el contenido del sitio web');
  }

  // `content` reemplaza al anterior entero; los campos que no se manden vuelven al texto original del manifiesto.
  static updateBlock(type: string, body: { content?: Record<string, unknown>; is_visible?: boolean }): Promise<SiteBlockRow> {
    return this.request(`/blocks/${type}`, 'PUT', body, 'Error al guardar la sección');
  }

  static create<T>(resource: SiteResource, body: unknown): Promise<T> {
    return this.request(`/${resource}`, 'POST', body, 'Error al guardar');
  }

  static update<T>(resource: SiteResource, id: number, body: unknown): Promise<T> {
    return this.request(`/${resource}/${id}`, 'PUT', body, 'Error al guardar');
  }

  static async remove(resource: SiteResource, id: number): Promise<void> {
    await this.request(`/${resource}/${id}`, 'DELETE', undefined, 'Error al eliminar');
  }

  static async reorder(resource: SiteResource, orderedIds: number[]): Promise<void> {
    await this.request(`/${resource}/reorder`, 'PUT', { orderedIds }, 'Error al guardar el orden');
  }

  /** Multipart con el token, mismo patrón que MediaService.upload (authenticatedFetch manda JSON). */
  private static async upload<T>(path: string, file: File, fallbackError: string): Promise<T> {
    const formData = new FormData();
    formData.append('file', file);
    const token = TokenManager.getToken();
    const response = await fetch(`${API_BASE_URL}/system-settings/site${path}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || fallbackError);
    }
    requestSiteRevalidation();
    return (await response.json()).data as T;
  }

  // Imagen de fondo de un servicio: actúa en el momento, independiente del Guardar del diálogo.
  static uploadServiceImage(id: number, file: File): Promise<SiteServiceRow> {
    return this.upload(`/services/${id}/image`, file, 'Error al subir la imagen');
  }

  static removeServiceImage(id: number): Promise<SiteServiceRow> {
    return this.request(`/services/${id}/image`, 'DELETE', undefined, 'Error al quitar la imagen');
  }

  // Clientes de la web: el listado real con su ficha. No se crean ni se borran clientes desde el sitio.
  static getClients(filters: { search?: string; onlyVisible?: boolean } = {}): Promise<SiteWebClient[]> {
    const params = new URLSearchParams();
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    if (filters.onlyVisible) params.set('only_visible', 'true');
    const query = params.toString();
    return this.request(`/clients${query ? `?${query}` : ''}`, 'GET', undefined, 'Error al obtener los clientes');
  }

  static updateClient(clientId: number, body: { display_name?: string; is_visible?: boolean }): Promise<SiteWebClient> {
    return this.request(`/clients/${clientId}`, 'PUT', body, 'Error al guardar el cliente');
  }

  static uploadClientLogo(clientId: number, file: File): Promise<SiteWebClient> {
    return this.upload(`/clients/${clientId}/logo`, file, 'Error al subir el logo');
  }

  static removeClientLogo(clientId: number): Promise<SiteWebClient> {
    return this.request(`/clients/${clientId}/logo`, 'DELETE', undefined, 'Error al quitar el logo');
  }

  /** Solo los visibles, con ids de cliente. */
  static async reorderClients(orderedIds: number[]): Promise<void> {
    await this.request('/clients/reorder', 'PUT', { orderedIds }, 'Error al guardar el orden');
  }

  static async getDefaults(): Promise<SiteDefaults> {
    const response = await fetch('/site-defaults', { cache: 'no-store' });
    if (!response.ok) throw new Error('Este ambiente no tiene sitio web público configurado.');
    return (await response.json()).data;
  }
}
