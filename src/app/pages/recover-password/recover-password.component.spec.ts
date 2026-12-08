import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { RecoverPasswordComponent } from './recover-password.component';

describe('RecoverPasswordComponent', () => {
  let store: ForumStoreService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [RecoverPasswordComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
  });

  it('debe generar código de 6 dígitos, validar el formulario y restablecer contraseña', () => {
    const fixture = TestBed.createComponent(RecoverPasswordComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.onSubmit();
    expect(component.isInvalid('email')).toBeTrue();

    component.generateDemoCode();
    expect(component.recoverForm.get('verificationCode')?.value).toMatch(/^\d{6}$/);

    // Correo inexistente
    component.recoverForm.patchValue({
      email: 'inexistente@foro.test',
      password: 'NuevaClave2026!',
      confirmPassword: 'NuevaClave2026!'
    });
    expect(component.pwdStatus.allValid).toBeTrue();
    expect(component.isValid('email')).toBeTrue();

    component.onSubmit();
    expect(component.errorMessage).toContain('No encontramos');

    // Correo existente
    component.recoverForm.patchValue({ email: 'luis@foro.test' });
    component.onSubmit();
    expect(component.errorMessage).toBe('');
    expect(component.successMessage).toContain('actualizada');
    expect(store.login('luis@foro.test', 'NuevaClave2026!').ok).toBeTrue();
  });
});
