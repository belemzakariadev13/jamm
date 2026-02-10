import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-portal',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './portal.html',
  styleUrls: ['./portal.css'],
})
export class Portal implements OnInit {
  constructor() {}
  ngOnInit(): void {}
}
