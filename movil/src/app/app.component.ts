import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';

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
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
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
