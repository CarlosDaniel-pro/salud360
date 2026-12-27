import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';

import {
  AuthService
} from '../servicios/auth';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonicModule
  ]
})
export class TabsPage {

  constructor(
    public authService: AuthService,
    private router: Router
  ) {}

  navegar(ruta: string): void {
    this.router.navigateByUrl(ruta);
  }
}