import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-candidats',
  imports: [],
  templateUrl: './candidats.html',
  styleUrl: './candidats.css',
})
export class Candidats implements OnInit {
  ngOnInit() {
    console.log('Candidats component initialized');
  }
}
