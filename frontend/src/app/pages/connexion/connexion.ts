import { Component } from '@angular/core';

@Component({
  selector: 'app-connexion',
  imports: [],
  templateUrl: './connexion.html',
  styleUrl: './connexion.css',
})
export class Connexion {
  toggleDarkMode() {
    document.documentElement.classList.toggle('dark');
  }
}

