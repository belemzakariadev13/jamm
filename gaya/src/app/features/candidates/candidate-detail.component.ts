import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ScoreCircleComponent } from '../../shared/ui/score-circle/score-circle.component';
import { ButtonComponent } from '../../shared/ui/button/button.component';

@Component({
  selector: 'app-candidate-detail',
  standalone: true,
  imports: [CommonModule, ScoreCircleComponent, ButtonComponent],
  templateUrl: './candidate-detail.component.html',
  styleUrls: ['./candidate-detail.component.css']
})
export class CandidateDetailComponent {
  id = '';
  candidate: any = {
    name: 'Alice Martin',
    score: 92,
    matches: ['React', 'Product', 'Leadership'],
    gaps: ['French CV format']
  };

  constructor(private route: ActivatedRoute) {
    this.id = this.route.snapshot.params['id'];
  }
}
