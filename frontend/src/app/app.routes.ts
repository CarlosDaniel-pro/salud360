import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login'; 
import { rolGuard } from './core/guards/rol.guard';
import { Layout } from './shared/layout/layout'; 

export const routes: Routes = [
  // Pantalla pública
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },

  // Pantallas Privadas (Dentro del Layout)
  { 
    path: '', 
    component: Layout, 
    children: [
      // --- RUTAS DEL ADMINISTRADOR ---
      { 
        path: 'admin/inicio',
        canActivate: [rolGuard],
        data: { roles: ['Admin'] },
        loadComponent: () => import('./features/admin/dashboard/dashboard').then(m => m.Dashboard) 
      },
      { 
        path: 'admin/especialidades',
        canActivate: [rolGuard],
        data: { roles: ['Admin'] },
        loadComponent: () => import('./features/admin/especialidades/especialidades').then(m => m.Especialidades) 
      },
      { 
        path: 'admin/medicos',
        canActivate: [rolGuard],
        data: { roles: ['Admin'] },
        loadComponent: () => import('./features/admin/medicos/medicos').then(m => m.MedicosComponent) 
      },
      { 
        path: 'admin/recepcionistas',
        canActivate: [rolGuard],
        data: { roles: ['Admin'] },
        loadComponent: () => import('./features/admin/recepcionistas/recepcionistas').then(m => m.RecepcionistasComponent) 
      },

      {
        path: 'admin/reportes',
        canActivate: [rolGuard],
        data: { roles: ['Admin'] },
        loadComponent: () => import('./features/admin/reportes/reportes').then(m => m.ReportesComponent)
      },

      // --- RUTAS DE LA AGENDA, PACIENTES E HISTORIAL MÉDICO ---
      { 
        path: 'recepcionista/agenda',
        canActivate: [rolGuard],
        data: { roles: ['Recepcionista'] },
        loadComponent: () => import('./features/medico/agenda/agenda').then(m => m.AgendaComponent) 
      },
      { 
        path: 'medico/agenda',
        canActivate: [rolGuard],
        data: { roles: ['Medico'] },
        loadComponent: () => import('./features/medico/agenda/agenda').then(m => m.AgendaComponent) 
      },
      { 
        path: 'recepcionista/pacientes',
        canActivate: [rolGuard],
        data: { roles: ['Recepcionista'] },
        loadComponent: () => import('./features/medico/pacientes/lista-pacientes/lista-pacientes').then(m => m.ListaPacientesComponent) 
      },
      { 
        path: 'medico/pacientes',
        canActivate: [rolGuard],
        data: { roles: ['Medico'] },
        loadComponent: () => import('./features/medico/pacientes/lista-pacientes/lista-pacientes').then(m => m.ListaPacientesComponent) 
      },
      { 
        path: 'medico/historial',
        canActivate: [rolGuard],
        data: { roles: ['Medico'] },
        loadComponent: () => import('./features/medico/historial/historial').then(m => m.HistorialMedicoComponent) 
      }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
