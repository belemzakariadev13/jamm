import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OffresEmplois } from './offres-emplois';

describe('OffresEmplois', () => {
  let component: OffresEmplois;
  let fixture: ComponentFixture<OffresEmplois>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OffresEmplois]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OffresEmplois);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
