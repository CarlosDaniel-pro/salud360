import { AsyncPipe, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';

import { VerificacionMfaComponent } from './componentes/verificacion-mfa/verificacion-mfa.component';
import { MfaService } from './servicios/mfa';

import {
  homeOutline,
  medicalOutline,
  peopleOutline,
  calendarOutline,
  callOutline,
  locationOutline,
  menuOutline,
  personCircleOutline,
  logInOutline,
  logOutOutline,
  personOutline,
  medkitOutline,
  refreshOutline,
  searchOutline,
  ribbonOutline,
  timeOutline,
  mapOutline,
  navigateOutline,
  mailOutline,
  logoWhatsapp,
  eyeOutline,
  eyeOffOutline,
  lockClosedOutline,
  arrowBackOutline,
  documentTextOutline,
  chatboxOutline,
  calendarClearOutline,
  nutritionOutline,
  heartOutline,
  bodyOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [AsyncPipe, IonApp, IonRouterOutlet, NgIf, VerificacionMfaComponent],
})
export class AppComponent {
  readonly mfa = inject(MfaService);

constructor() {

  addIcons({
    homeOutline,
    medicalOutline,
    peopleOutline,
    calendarOutline,
    callOutline,
    locationOutline,
    menuOutline,
    personCircleOutline,
    logInOutline,
    logOutOutline,
    personOutline,
    medkitOutline,
    refreshOutline,
    searchOutline,
    ribbonOutline,
    timeOutline,
    mapOutline,
    navigateOutline,
    mailOutline,
    logoWhatsapp,
    eyeOutline,
    eyeOffOutline,
    lockClosedOutline,
    arrowBackOutline,
    documentTextOutline,
    chatboxOutline,
    calendarClearOutline,
    nutritionOutline,
    heartOutline,
    bodyOutline
  });
}}
