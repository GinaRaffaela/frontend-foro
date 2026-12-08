import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let store: ForumStoreService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
    router = TestBed.inject(Router);
  });

  it('debe validar campos obligatorios y marcar válidos cuando se ingresan credenciales', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    // Formulario vacío inválido
    await component.onSubmit();
    expect(component.submitted).toBeTrue();
    expect(component.isFieldInvalid('email')).toBeTrue();
    expect(component.isFieldValid('email')).toBeFalse();

    component.fillDemo('admin@foro.test', 'Demo1234!');
    component.loginForm.patchValue({ email: 'admin@foro.test', password: 'Demo1234!' });
    component.loginForm.markAllAsTouched();

    expect(component.isFieldValid('email')).toBeTrue();
    expect(component.isFieldValid('password')).toBeTrue();
  });

  it('debe mostrar error si loginWithApi falla y navegar a /foro si es exitoso', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    const navSpy = spyOn(router, 'navigate');

    component.loginForm.patchValue({ email: 'admin@foro.test', password: 'Demo1234!' });
    spyOn(store, 'loginWithApi').and.returnValues(
      Promise.resolve({ ok: false, message: 'Credenciales inválidas' }),
      Promise.resolve({ ok: true, message: 'OK' })
    );

    await component.onSubmit();
    expect(component.errorMessage).toBe('Credenciales inválidas');
    expect(navSpy).not.toHaveBeenCalled();

    await component.onSubmit();
    expect(component.errorMessage).toBe('');
    expect(navSpy).toHaveBeenCalledWith(['/foro']);
  });
});
