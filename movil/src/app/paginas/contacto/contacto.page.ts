import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { MenuUsuarioComponent } from "src/app/componentes/menu-usuario/menu-usuario.component";

@Component({
  selector: 'app-contacto',
  templateUrl: './contacto.page.html',
  styleUrls: ['./contacto.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonicModule,
    MenuUsuarioComponent
]
})
export class ContactoPage {

  constructor() {}

  llamar() {
    window.open('tel:+593999999999', '_system');
  }

  abrirWhatsApp() {
    window.open(
      'https://wa.me/593993747044?text=Hola%20Clínica%20Salud360',
      '_blank'
    );
  }

  abrirMapa() {
    window.open(
      'https://www.google.com/maps/search/?api=1&query=Machala+Ecuador',
      '_blank'
    );
  }
}