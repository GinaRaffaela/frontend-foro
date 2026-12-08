import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
  });

  it('debe crear el componente Footer y mostrar la marca y accesos rápidos', () => {
    const fixture = TestBed.createComponent(FooterComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(fixture.componentInstance).toBeTruthy();
    expect(el.textContent).toContain('ForoDuoc');
    expect(el.textContent).toContain('Accesos Rápidos');
    expect(el.querySelectorAll('a').length).toBeGreaterThanOrEqual(5);
  });
});
