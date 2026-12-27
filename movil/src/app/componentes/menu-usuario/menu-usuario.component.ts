import {
  Component,
  ElementRef,
  ViewChild
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';

import { AuthService } from '../../servicios/auth';

@Component({
  selector: 'app-menu-usuario',
  templateUrl: './menu-usuario.component.html',
  styleUrls: ['./menu-usuario.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonicModule
  ]
})
export class MenuUsuarioComponent {

  @ViewChild('dialogoUsuario')
  dialogoUsuario?: ElementRef<HTMLDialogElement>;

  constructor(
    public authService: AuthService,
    private router: Router
  ) {}

  abrirMenu(): void {

    const dialogo =
      this.dialogoUsuario?.nativeElement;

    if (dialogo && !dialogo.open) {
      dialogo.showModal();
    }
  }

  cerrarMenu(): void {

    const dialogo =
      this.dialogoUsuario?.nativeElement;

    if (dialogo?.open) {
      dialogo.close();
    }
  }

  cerrarAlTocarFondo(
    evento: MouseEvent
  ): void {

    const dialogo =
      this.dialogoUsuario?.nativeElement;

    if (evento.target === dialogo) {
      this.cerrarMenu();
    }
  }

  irLogin(): void {
    this.router.navigateByUrl('/login');
  }

  cerrarSesion(): void {

    this.cerrarMenu();

    this.authService.cerrarSesion();

    this.router.navigateByUrl(
      '/tabs/inicio',
      { replaceUrl: true }
    );
  }
}