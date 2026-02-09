import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-offre-details',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './offre-details.html',
  styleUrls: ['./offre-details.css'],
})
export class OffreDetails implements OnInit {
  job: any = null;

  constructor(private route: ActivatedRoute) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || this.route.snapshot.queryParamMap.get('id');
    this.job = {
      id,
      title: 'Senior React Developer',
      location: 'Paris, France (Remote Friendly)',
      experience: '5+ years',
      salary: '€75k - €95k • Annual',
      posted: '12 days ago',
      description: 'As a Senior React Developer at GAYA, you will be responsible for architecting and building highly scalable frontend systems.'
    };
  }
}
