import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-portail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './portail.html',
  styleUrls: ['./portail.css'],
})
export class Portail implements OnInit {
  constructor() {}
  ngOnInit(): void {}
}
