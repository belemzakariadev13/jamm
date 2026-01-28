import { NgModule } from '@angular/core';
import { ButtonComponent } from './button/button.component';
import { ScoreCircleComponent } from './score-circle/score-circle.component';

@NgModule({
  imports: [ButtonComponent, ScoreCircleComponent],
  exports: [ButtonComponent, ScoreCircleComponent],
})
export class SharedUiModule {}
