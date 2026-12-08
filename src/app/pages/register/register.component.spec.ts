import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  let store: ForumStoreService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
    router = TestBed.inject(Router);
  });

  it('debe rechazar formulario inválido y evaluar las 6 reglas de contraseña', async () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    await component.onSubmit();
    expect(component.isInvalid('displayName')).toBeTrue();
    expect(component.pwdStatus.allValid).toBeFalse();

    component.registerForm.patchValue({
      displayName: 'Carolina Vega',
      email: 'carolina@duoc.cl',
      favoriteCategoryId: 1,
      bio: 'Estudiante de Full Stack III en Duoc UC.',
      password: 'Password2026!',
      confirmPassword: 'Password2026!',
      acceptTerms: true
    });
    component.registerForm.markAllAsTouched();

    expect(component.pwdStatus.allValid).toBeTrue();
    expect(component.isValid('email')).toBeTrue();
  });

  it('debe mostrar error si registerUserWithApi falla y redirigir a /foro si triunfa', async () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    const component = fixture.componentInstance;
    const navSpy = spyOn(router, 'navigate');

    component.registerForm.setValue({
      displayName: 'Carolina Vega',
      email: 'carolina@duoc.cl',
      favoriteCategoryId: 1,
      bio: 'Estudiante de Full Stack III en Duoc UC.',
      password: 'Password2026!',
      confirmPassword: 'Password2026!',
      acceptTerms: true
    });

    spyOn(store, 'registerUserWithApi').and.returnValues(
      Promise.resolve({ ok: false, message: 'Correo duplicado' }),
      Promise.resolve({ ok: true, message: 'OK' })
    );

    await component.onSubmit();
    expect(component.errorMessage).toBe('Correo duplicado');

    await component.onSubmit();
    expect(navSpy).toHaveBeenCalledWith(['/foro']);
  });
});
