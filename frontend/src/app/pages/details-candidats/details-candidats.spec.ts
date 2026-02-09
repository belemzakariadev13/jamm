import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetailsCandidats } from './details-candidats';

describe('DetailsCandidats', () => {
  let component: DetailsCandidats;
  let fixture: ComponentFixture<DetailsCandidats>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailsCandidats]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DetailsCandidats);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
