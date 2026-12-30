import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';

export interface Aviso {
  id: number;
  tipo: 'Agendada' | 'Reprogramada' | 'Cancelada';
  fecha: string;
  hora: string;
  leida: boolean;
  paciente: string;
  medico: string;
}

interface Respuesta {
  no_leidas: number;
  citas_hoy: number;
  citas_manana: number;
  notificaciones: Aviso[];
}

const CADA_MINUTO = 60000;

/** Avisos de citas del médico y de la recepción. */
@Component({
  selector: 'app-notificaciones',
  standalone: true,
  templateUrl: './notificaciones.html',
  styleUrl: './notificaciones.css'
})
export class Notificaciones implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private elemento = inject(ElementRef<HTMLElement>);
  private url = `${environment.apiUrl}/notificaciones`;
  private reloj?: ReturnType<typeof setInterval>;

  datos: Respuesta = { no_leidas: 0, citas_hoy: 0, citas_manana: 0, notificaciones: [] };
  abierto = false;

  ngOnInit() {
    this.cargar();
    this.reloj = setInterval(() => {
      if (!document.hidden && !this.abierto) this.cargar();
    }, CADA_MINUTO);
  }

  ngOnDestroy() {
    clearInterval(this.reloj);
  }

  cargar() {
    this.http.get<Respuesta>(this.url).subscribe({
      next: (r) => {
        this.datos = r;
        this.cdr.detectChanges();
      },
      // Sin avisos la agenda sigue funcionando: se vuelve a intentar en un minuto.
      error: () => {}
    });
  }

  alternar() {
    this.abierto = !this.abierto;
    if (!this.abierto || this.datos.no_leidas === 0) return;
    this.http.patch(`${this.url}/leidas`, { hasta: this.datos.notificaciones[0].id }).subscribe({
      next: () => {
        this.datos.no_leidas = 0;
        this.cdr.detectChanges();
      },
      error: () => {}
    });
  }

  @HostListener('document:keydown.escape')
  cerrar() {
    this.abierto = false;
  }

  @HostListener('document:click', ['$event'])
  clicFuera(evento: Event) {
    if (!this.elemento.nativeElement.contains(evento.target as Node)) this.cerrar();
  }

  dia(fecha: string): string {
    return fecha.split('-').reverse().join('/');
  }
}
