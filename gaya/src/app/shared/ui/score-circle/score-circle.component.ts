import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-score-circle',
  standalone: true,
  templateUrl: './score-circle.component.html',
  styleUrls: ['./score-circle.component.css']
})
export class ScoreCircleComponent {
  @Input() value: number = 0;
}
