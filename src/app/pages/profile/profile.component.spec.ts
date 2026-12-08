import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { ProfileComponent } from './profile.component';

describe('ProfileComponent', () => {
  let store: ForumStoreService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
    store.login('ana@foro.test', 'Demo1234!');
  });

  it('debe cargar datos del perfil, validar cambios y actualizar perfil y contraseña', () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.currentUser?.email).toBe('ana@foro.test');
    expect(component.getCategoryName(1)).toBe('Tecnologia');
    expect(component.getCategoryName(999)).toBe('General');

    // Validación de error en perfil
    component.profileForm.patchValue({ displayName: 'A' });
    component.onSaveProfile();
    expect(component.isProfileInvalid('displayName')).toBeTrue();

    // Error por correo duplicado
    component.profileForm.patchValue({
      displayName: 'Ana Torres',
      email: 'admin@foro.test',
      bio: 'Biografía de prueba suficientemente larga'
    });
    component.onSaveProfile();
    expect(component.profileError).toContain('utilizado');

    // Guardado exitoso
    component.profileForm.patchValue({
      displayName: 'Ana Torres Pro',
      email: 'ana@foro.test',
      favoriteCategoryId: 3,
      bio: 'Desarrolladora Full Stack y fan de la ciencia'
    });
    component.onSaveProfile();
    expect(component.profileSuccess).toContain('exitosamente');
    expect(store.getCurrentUser()?.displayName).toBe('Ana Torres Pro');

    // Cambio de contraseña inválido
    component.passwordForm.patchValue({ password: '123', confirmPassword: '456' });
    component.onChangePassword();
    expect(component.isPwdInvalid('password')).toBeTrue();
    expect(component.pwdStatus.allValid).toBeFalse();

    // Cambio de contraseña válido
    component.passwordForm.setValue({
      password: 'AnaSegura2026!',
      confirmPassword: 'AnaSegura2026!'
    });
    expect(component.pwdStatus.allValid).toBeTrue();
    component.onChangePassword();
    expect(component.pwdSuccess).toContain('actualizada');
  });
});
