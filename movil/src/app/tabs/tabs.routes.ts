import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

import {
  authGuard
} from '../guards/auth-guard';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'inicio',
        loadComponent: () =>
          import('../paginas/inicio/inicio.page')
            .then(m => m.InicioPage)
      },
      {
        path: 'especialidades',
        loadComponent: () =>
          import(
            '../paginas/especialidades/especialidades.page'
          ).then(m => m.EspecialidadesPage)
      },
      {
        path: 'medicos',
        loadComponent: () =>
          import('../paginas/medicos/medicos.page')
            .then(m => m.MedicosPage)
      },
      {
        path: 'citas',
        canActivate: [authGuard],
        loadComponent: () =>
          import('../paginas/citas/citas.page')
            .then(m => m.CitasPage)
      },
      {
        path: 'contacto',
        loadComponent: () =>
          import('../paginas/contacto/contacto.page')
            .then(m => m.ContactoPage)
      },
      {
        path: '',
        redirectTo: '/tabs/inicio',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: '',
    redirectTo: '/tabs/inicio',
    pathMatch: 'full'
  }
];